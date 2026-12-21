/**
 * Bounded exhaustive state exploration of the REAL TextInput guard chain.
 *
 * This is explicit-state model checking where the transition relation is not a
 * hand-written model but the actual component: every transition is produced by
 * mounting `src/Input/TextInput.tsx` and firing a real DOM event at it. The
 * explorer enumerates every reachable state within the stated bound, so a
 * property that holds here holds for every event sequence inside that bound —
 * not only the sequences someone thought to write a test for.
 *
 * WHY (value, composing) IS THE WHOLE STATE
 * -----------------------------------------
 * `TextInput` holds exactly one piece of internal state, `isComposing`
 * (TextInput.tsx:132), set only by the composition handlers
 * (TextInput.tsx:147-155). `innerRef` is a DOM ref, not state. The debounce and
 * throttle hooks hold timers, but they are inert unless `debounceMs` /
 * `throttleMs` are passed, and this exploration never passes them. The
 * committed value lives in the controlled parent. So a state is reconstructed
 * faithfully by mounting with that value and, when the state is composing,
 * firing one `compositionstart` first.
 */
import { cleanup, fireEvent, render } from '@testing-library/react';
import { useState } from 'react';
import { TextInput } from '../../src/Input/TextInput';

/** Props handed to the component under exploration. No debounce/throttle/trim. */
export type GuardProps = {
  maxLength?: number;
  pattern?: string;
  disallowPattern?: RegExp;
};

export type Config = {
  /** Human-readable name used in reports. */
  name: string;
  props: GuardProps;
  /** Characters the modelled user can type. */
  alphabet: string[];
  /** Hard bound on value length. Typing stops here; states longer than this are never explored. */
  maxModelLength: number;
};

export type State = { value: string; composing: boolean };

/** One user action. `type:x` inserts x at the end; `backspace` deletes the last character. */
export type Event = string;

export const stateKey = (s: State): string => `${s.composing ? 'composing' : 'idle'}|${s.value}`;

/** Plain-words rendering of one action, for counterexamples a reader can follow. */
export function describeEvent(ev: Event): string {
  if (ev === 'backspace') return 'press backspace';
  if (ev === 'compositionStart') return 'start an IME composition (e.g. switch to Korean and begin a syllable)';
  if (ev === 'compositionEnd') return 'finish the IME composition';
  return `type "${ev.slice('type:'.length)}"`;
}

/** The constraints the configuration claims to enforce, evaluated on a value. */
export function violations(props: GuardProps, value: string): string[] {
  const out: string[] = [];
  if (props.maxLength !== undefined && value.length > props.maxLength) {
    out.push(`length ${value.length} exceeds maxLength ${props.maxLength}`);
  }
  if (props.pattern !== undefined && !new RegExp(props.pattern).test(value)) {
    out.push(`does not match pattern ${props.pattern}`);
  }
  if (props.disallowPattern !== undefined && !props.disallowPattern.test(value)) {
    out.push(`not allowed by disallowPattern ${props.disallowPattern}`);
  }
  return out;
}

function Harness({ initial, props }: { initial: string; props: GuardProps }) {
  const [v, setV] = useState(initial);
  return (
    <TextInput
      data-testid='subject'
      value={v}
      onChange={(e) => setV(e.target.value)}
      {...props}
    />
  );
}

/**
 * Execute one transition against the real component.
 * Returns the resulting state, or null when the action is outside the bound.
 */
export function step(cfg: Config, from: State, ev: Event): State | null {
  if (ev.startsWith('type:') && from.value.length >= cfg.maxModelLength) return null;

  const { getByTestId } = render(<Harness initial={from.value} props={cfg.props} />);
  const input = getByTestId('subject') as HTMLInputElement;

  // Rebuild the internal isComposing flag the only way a user can set it.
  if (from.composing) fireEvent.compositionStart(input);

  let composing = from.composing;
  if (ev === 'compositionStart') {
    fireEvent.compositionStart(input);
    composing = true;
  } else if (ev === 'compositionEnd') {
    fireEvent.compositionEnd(input);
    composing = false;
  } else if (ev === 'backspace') {
    // Backspace on an empty field is a no-op in a browser; fire nothing.
    if (from.value.length > 0) {
      fireEvent.change(input, { target: { value: from.value.slice(0, -1) } });
    }
  } else {
    fireEvent.change(input, { target: { value: from.value + ev.slice('type:'.length) } });
  }

  // React restores the DOM value of a controlled input when the guard rejected
  // the change, so input.value is the committed value, not the attempted one.
  const after: State = { value: input.value, composing };
  cleanup();
  return after;
}

export type Graph = {
  states: Map<string, State>;
  /** state key -> event -> destination state key */
  edges: Map<string, Record<Event, string>>;
  /** state key -> shortest action sequence from the start state */
  path: Map<string, Event[]>;
  start: State;
  transitions: number;
};

/** Breadth-first exploration of every state reachable from `start` using `events`. */
export function explore(cfg: Config, start: State, events: Event[]): Graph {
  const states = new Map<string, State>([[stateKey(start), start]]);
  const edges = new Map<string, Record<Event, string>>();
  const path = new Map<string, Event[]>([[stateKey(start), []]]);
  const queue: State[] = [start];
  let transitions = 0;

  while (queue.length > 0) {
    const s = queue.shift() as State;
    const sk = stateKey(s);
    const out: Record<Event, string> = {};

    for (const ev of events) {
      const t = step(cfg, s, ev);
      if (t === null) continue;
      transitions += 1;
      const tk = stateKey(t);
      out[ev] = tk;
      if (!states.has(tk)) {
        states.set(tk, t);
        path.set(tk, [...(path.get(sk) as Event[]), ev]);
        queue.push(t);
      }
    }
    edges.set(sk, out);
  }

  return { states, edges, path, start, transitions };
}

/**
 * States from which plain keyboard editing can never empty the field.
 *
 * Escape moves are deliberately limited to typing and backspace while NOT
 * composing — what a user does with ordinary keystrokes. Deleting mid-IME-
 * composition is excluded: in a browser that edits the composition buffer, not
 * the committed text, and jsdom cannot reproduce that faithfully.
 */
export function trappedStates(graph: Graph, editEvents: Event[]): State[] {
  const idle = [...graph.states.values()].filter((s) => !s.composing);

  // Reverse reachability from the empty field over edit events only.
  const clearable = new Set<string>(
    idle.filter((s) => s.value === '').map(stateKey),
  );
  let grew = true;
  while (grew) {
    grew = false;
    for (const s of idle) {
      const sk = stateKey(s);
      if (clearable.has(sk)) continue;
      const out = graph.edges.get(sk) ?? {};
      for (const ev of editEvents) {
        const dest = out[ev];
        if (dest !== undefined && clearable.has(dest)) {
          clearable.add(sk);
          grew = true;
          break;
        }
      }
    }
  }

  return idle
    .filter((s) => !clearable.has(stateKey(s)))
    .sort((a, b) => (graph.path.get(stateKey(a)) as Event[]).length - (graph.path.get(stateKey(b)) as Event[]).length);
}

/** A counterexample a reviewer can read without knowing this harness. */
export function counterexample(graph: Graph, s: State): string {
  const steps = (graph.path.get(stateKey(s)) as Event[]).map(
    (ev, i) => `  ${i + 1}. ${describeEvent(ev)}`,
  );
  return [
    `starting from ${graph.start.value === '' ? 'an empty field' : `a field holding "${graph.start.value}"`}:`,
    ...steps,
    `  => the field now holds "${s.value}", and no amount of typing or backspacing can empty it again.`,
  ].join('\n');
}
