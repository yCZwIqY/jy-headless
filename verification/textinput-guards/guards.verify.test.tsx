/**
 * Formal verification of the TextInput guard chain.
 *
 * Covers: src/Input/TextInput.tsx handleChange (lines 157-179) — the maxLength,
 * pattern and disallowPattern guards and their interaction with IME composition
 * state (lines 132, 147-155).
 *
 * Method: bounded exhaustive explicit-state exploration. Every reachable state
 * inside the bound is enumerated, with the real component producing each
 * transition. See explore.tsx for why (value, composing) is the complete state.
 *
 * Run: pnpm exec jest verification/textinput-guards
 */
import {
  Config,
  counterexample,
  Event,
  explore,
  stateKey,
  State,
  trappedStates,
  violations,
} from './explore';
import { F1_MAXLENGTH_TRAPS, F2_PATTERN_TRAPS } from './known-findings';

const EDIT_EVENTS: Event[] = ['type:a', 'type:1', 'backspace'];
const ALL_EVENTS: Event[] = [...EDIT_EVENTS, 'compositionStart', 'compositionEnd'];

const EMPTY: State = { value: '', composing: false };

/** maxLength guard. Bound: 2 symbols, values up to 4 characters. */
const MAXLENGTH_CONFIG: Config = {
  name: 'maxLength=2',
  props: { maxLength: 2 },
  alphabet: ['a', '1'],
  maxModelLength: 4,
};

/** pattern guard, starting from a value a controlled parent seeded. */
const PATTERN_CONFIG: Config = {
  name: 'pattern=^[0-9]*$',
  props: { pattern: '^[0-9]*$' },
  alphabet: ['a', '1'],
  maxModelLength: 3,
};

function report(graph: ReturnType<typeof explore>, trapped: State[]): string {
  if (trapped.length === 0) return '';
  return [
    `${trapped.length} state(s) the user cannot edit their way out of.`,
    'Shortest one:',
    counterexample(graph, trapped[0]),
  ].join('\n');
}

function compareToBaseline(graph: ReturnType<typeof explore>, trapped: State[], baseline: string[]): void {
  const found = trapped.map(stateKey).sort();
  const known = [...baseline].sort();
  const regressions = found.filter((k) => !known.includes(k));
  const fixed = known.filter((k) => !found.includes(k));

  if (regressions.length > 0) {
    throw new Error(
      [
        'NEW trapped states that the recorded findings do not cover:',
        ...regressions.map((k) => `  ${k}`),
        '',
        report(graph, trapped.filter((s) => regressions.includes(stateKey(s)))),
      ].join('\n'),
    );
  }
  if (fixed.length > 0) {
    throw new Error(
      [
        'These recorded findings no longer reproduce:',
        ...fixed.map((k) => `  ${k}`),
        '',
        'If that was the intent, delete them from known-findings.ts and move the',
        'sync commit in the skill forward.',
      ].join('\n'),
    );
  }
}

describe('P1 — a user can always empty the field with ordinary keystrokes', () => {
  // Harm if broken: the field freezes. Typing is refused and backspace is
  // refused, so the user cannot correct or clear what is in it.

  test('maxLength=2, every sequence of typing, backspace and IME composition', () => {
    const graph = explore(MAXLENGTH_CONFIG, EMPTY, ALL_EVENTS);
    const trapped = trappedStates(graph, EDIT_EVENTS);
    expect(graph.states.size).toBeGreaterThan(1);
    compareToBaseline(graph, trapped, F1_MAXLENGTH_TRAPS);
  }, 120_000);

  test('pattern=^[0-9]*$, starting from a value the parent seeded', () => {
    const seeded: State = { value: 'aa', composing: false };
    const graph = explore(PATTERN_CONFIG, seeded, EDIT_EVENTS);
    const trapped = trappedStates(graph, EDIT_EVENTS);
    compareToBaseline(graph, trapped, F2_PATTERN_TRAPS);
  }, 120_000);
});

describe('P2 — without IME composition, no guard can be bypassed', () => {
  // Harm if broken: a value the component promised to reject reaches the
  // consumer's onChange, so the app stores data it rejected at the UI.

  test('maxLength=2 holds for every typing/backspace sequence', () => {
    const graph = explore(MAXLENGTH_CONFIG, EMPTY, EDIT_EVENTS);
    const bad = [...graph.states.values()].filter(
      (s) => violations(MAXLENGTH_CONFIG.props, s.value).length > 0,
    );
    expect(
      bad.map((s) => `"${s.value}" — ${violations(MAXLENGTH_CONFIG.props, s.value).join('; ')}`),
    ).toEqual([]);
  }, 120_000);

  test('pattern=^[0-9]*$ holds for every typing/backspace sequence from empty', () => {
    const graph = explore(PATTERN_CONFIG, EMPTY, EDIT_EVENTS);
    const bad = [...graph.states.values()].filter(
      (s) => violations(PATTERN_CONFIG.props, s.value).length > 0,
    );
    expect(
      bad.map((s) => `"${s.value}" — ${violations(PATTERN_CONFIG.props, s.value).join('; ')}`),
    ).toEqual([]);
  }, 120_000);
});
