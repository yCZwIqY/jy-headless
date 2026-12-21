/**
 * OPEN BUGS, not accepted behaviour.
 *
 * Each entry is a state the verification proved a user can reach and then not
 * edit their way out of. They are recorded so the checker can tell a NEW
 * regression from an already-reported one. Fixing the code will make the
 * checker fail here too — that failure means "delete this entry", and it is the
 * outcome we want.
 *
 * Both lists are now empty: the guards accept any edit that shortens the value,
 * so no reachable state traps the user. P1 holds inside the stated bound.
 *
 * Last confirmed against the code at commit 896aa5a (2026-12-21).
 */

/** F1: maxLength trap. Fixed — the guard no longer rejects shrinking edits. */
export const F1_MAXLENGTH_TRAPS: string[] = [];

/** F2: pattern trap on a parent-seeded value. Fixed by the same rule. */
export const F2_PATTERN_TRAPS: string[] = [];
