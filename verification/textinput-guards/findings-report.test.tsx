/**
 * Prints what the verification currently finds, in plain words. Always passes —
 * it is a reading aid, not a gate. The gate is guards.verify.test.tsx.
 *
 * Run: pnpm exec jest verification/textinput-guards/findings-report
 */
import { Config, counterexample, Event, explore, State, trappedStates } from './explore';

const EDIT_EVENTS: Event[] = ['type:a', 'type:1', 'backspace'];
const ALL_EVENTS: Event[] = [...EDIT_EVENTS, 'compositionStart', 'compositionEnd'];

const CASES: { config: Config; start: State; events: Event[] }[] = [
  {
    config: { name: 'maxLength=2', props: { maxLength: 2 }, alphabet: ['a', '1'], maxModelLength: 4 },
    start: { value: '', composing: false },
    events: ALL_EVENTS,
  },
  {
    config: { name: 'pattern=^[0-9]*$', props: { pattern: '^[0-9]*$' }, alphabet: ['a', '1'], maxModelLength: 3 },
    start: { value: 'aa', composing: false },
    events: EDIT_EVENTS,
  },
];

test('report: states a user cannot edit their way out of', () => {
  const lines: string[] = [];
  for (const c of CASES) {
    const graph = explore(c.config, c.start, c.events);
    const trapped = trappedStates(graph, EDIT_EVENTS);
    lines.push('');
    lines.push(`=== ${c.config.name} ===`);
    lines.push(
      `explored ${graph.states.size} states / ${graph.transitions} transitions, ` +
        `values up to ${c.config.maxModelLength} characters over {${c.config.alphabet.join(', ')}}`,
    );
    if (trapped.length === 0) {
      lines.push('no trapped states: from every reachable state the field can be emptied.');
    } else {
      lines.push(`${trapped.length} trapped state(s). Shortest path into the trap:`);
      lines.push(counterexample(graph, trapped[0]));
    }
  }
  console.log(lines.join('\n'));
  expect(true).toBe(true);
}, 120_000);
