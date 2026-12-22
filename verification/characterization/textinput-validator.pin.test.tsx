/**
 * Characterization pin for TextInput's `validator` / `onValidate` contract.
 *
 * `validator` can return three things and they drive TWO independent effects.
 * Every earlier bug in this area came from treating them as one thing, so each
 * test below nails one return value against both effects at once:
 *
 *   | validator returns | onValidate receives   | is the edit kept? |
 *   | ----------------- | --------------------- | ----------------- |
 *   | `true`            | `(true, undefined)`   | yes               |
 *   | `false`           | `(false, undefined)`  | NO, onChange skipped |
 *   | `"message"`       | `(false, "message")`  | yes               |
 *
 * The string row is the whole point. A message means "not valid, and here is
 * why" — it must report invalid, and it must still let the keystroke through.
 * Blocking the edit on a message would freeze the field the instant a message
 * appears: the user could neither fix nor clear the value. This repo already
 * shipped c862eba for that exact class of defect, and `freezes` below is the
 * guard that stops it coming back through the validator door.
 */
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TextInput } from '../../src/Input/TextInput';
import { TextInputProps } from '../../src/Input/TextInput.type';

type Recorder = {
  validated: Array<[boolean, string | undefined]>;
  changed: string[];
};

/**
 * Controlled, like every story that uses a validator. Controlled matters: when
 * the guard skips `onChange` the parent state never moves, so React restores
 * the DOM value and `input.value` is the committed value.
 */
function Harness({ rec, ...props }: { rec: Recorder } & TextInputProps) {
  const [value, setValue] = useState('');
  return (
    <TextInput
      value={value}
      onValidate={(isValid, error) => rec.validated.push([isValid, error])}
      onChange={(e) => {
        rec.changed.push(e.target.value);
        setValue(e.target.value);
      }}
      {...props}
    />
  );
}

const field = () => screen.getByRole('textbox') as HTMLInputElement;

let rec: Recorder;
beforeEach(() => {
  rec = { validated: [], changed: [] };
});

describe('TextInput validator: the three returns', () => {
  it('true -> reports valid with no message, and keeps the edit', async () => {
    render(<Harness rec={rec} validator={() => true} />);

    await userEvent.type(field(), 'a');

    expect(rec.validated).toEqual([[true, undefined]]);
    expect(rec.changed).toEqual(['a']);
    expect(field().value).toBe('a');
  });

  it('false -> reports invalid with no message, and REJECTS the edit', async () => {
    render(<Harness rec={rec} validator={() => false} />);

    await userEvent.type(field(), 'a');

    expect(rec.validated).toEqual([[false, undefined]]);
    // The documented hard guard: a bare `false` means "do not accept this".
    expect(rec.changed).toEqual([]);
    expect(field().value).toBe('');
  });

  it('a string -> reports invalid WITH the message, and still keeps the edit', async () => {
    render(<Harness rec={rec} validator={() => '최소 8자 이상이어야 합니다'} />);

    await userEvent.type(field(), 'a');

    // Not `(true, message)`. A consumer that renders its error state from
    // `!isValid && error` can only ever reach it if isValid is false here.
    expect(rec.validated).toEqual([[false, '최소 8자 이상이어야 합니다']]);
    // And the keystroke survives, so the user can keep typing towards valid.
    expect(rec.changed).toEqual(['a']);
    expect(field().value).toBe('a');
  });
});

describe('TextInput validator: a message must not freeze the field', () => {
  it('lets the user type past a message and then clear the field', async () => {
    // Invalid until 4 characters, which is the normal shape of a length rule:
    // every keystroke on the way there carries a message.
    render(<Harness rec={rec} validator={(v) => v.length >= 4 || '너무 짧습니다'} />);

    await userEvent.type(field(), 'abc');
    expect(field().value).toBe('abc');
    expect(rec.validated).toEqual([
      [false, '너무 짧습니다'],
      [false, '너무 짧습니다'],
      [false, '너무 짧습니다'],
    ]);

    await userEvent.type(field(), 'd');
    expect(field().value).toBe('abcd');
    expect(rec.validated.at(-1)).toEqual([true, undefined]);

    // Deleting walks back through the invalid range. Every one of those edits
    // must land, or the value is stuck at 'abcd' forever.
    await userEvent.clear(field());
    expect(field().value).toBe('');
    expect(rec.changed.at(-1)).toBe('');
  });
});

describe('TextInput validator: where it sits in the guard chain', () => {
  it('does not run at all when an earlier guard rejects the edit', async () => {
    const validator = jest.fn(() => true);
    render(<Harness rec={rec} maxLength={2} validator={validator} />);

    await userEvent.type(field(), 'abc');

    // 'abc' never reaches the validator, so the rejection is silent: no
    // onValidate call claims the value is fine. Three keystrokes, two edits.
    expect(field().value).toBe('ab');
    expect(validator.mock.calls.flat()).toEqual(['a', 'ab']);
    expect(rec.validated).toHaveLength(2);
  });
});
