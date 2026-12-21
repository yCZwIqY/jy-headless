/**
 * OPEN BUGS, not accepted behaviour.
 *
 * Each entry is a state the verification proved a user can reach and then not
 * edit their way out of. They are recorded so the checker can tell a NEW
 * regression from an already-reported one. Fixing the code will make the
 * checker fail here too — that failure means "delete this entry", and it is the
 * outcome we want.
 *
 * Last confirmed against the code at commit 1415af8 (2026-12-21).
 */

/**
 * F1: maxLength=2, reachable from an EMPTY field through an IME composition.
 *
 * Every trapped state has length 4, i.e. maxLength + 2. At maxLength + 1 a
 * backspace still lands on a value of length maxLength, which the guard lets
 * through; at maxLength + 2 it lands on maxLength + 1, which the guard rejects,
 * and the user has no smaller step to take.
 */
export const F1_MAXLENGTH_TRAPS: string[] = [
  'idle|aaaa',
  'idle|aaa1',
  'idle|aa1a',
  'idle|aa11',
  'idle|a1aa',
  'idle|a1a1',
  'idle|a11a',
  'idle|a111',
  'idle|1aaa',
  'idle|1aa1',
  'idle|1a1a',
  'idle|1a11',
  'idle|11aa',
  'idle|11a1',
  'idle|111a',
  'idle|1111',
];

/** F2: pattern="^[0-9]*$" with a value the parent seeded, e.g. a form prefilled from a server. */
export const F2_PATTERN_TRAPS: string[] = ['idle|aa'];
