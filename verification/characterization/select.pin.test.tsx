/**
 * Characterization pin for Select.
 *
 * This records what Select does TODAY, bugs included, so a structural refactor
 * can prove it changed nothing. A test marked PINNED BUG is not an endorsement:
 * it is the current contract, and changing it is a behaviour change that ships
 * separately from the refactor.
 *
 * REPINNED: the keyboard contract moved. It used to be a `document` keydown
 * listener that ran while the list was open, so the page at large lost its
 * arrow keys and the trigger itself was unreachable by Tab. It is now a handler
 * on the trigger, which is in the tab order and owns DOM focus for as long as
 * the list is open. Every pin that drove `document` now drives the trigger, and
 * one new pin records that a key event from outside the Select moves nothing.
 *
 * REPINNED: the trigger's role moved from `button` to `combobox`. ARIA 1.2 only
 * allows `aria-activedescendant` on composite roles, `application`, `group` and
 * `textbox`, so `button` plus an active descendant was an invalid pair. The
 * trigger is found by `getByRole('combobox')` now; nothing else moved.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Select } from '../../src/Select';

function SingleHarness() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Select value={value} onChange={setValue}>
      <Select.Trigger>{value ?? 'pick one'}</Select.Trigger>
      <Select.Options>
        <Select.Option value="apple">Apple</Select.Option>
        <Select.Option value="banana">Banana</Select.Option>
        <Select.Option value="orange">Orange</Select.Option>
      </Select.Options>
    </Select>
  );
}

function MultipleHarness() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <Select value={value} onChange={setValue} multiple>
      <Select.Trigger>{value.length ? value.join(',') : 'pick many'}</Select.Trigger>
      <Select.Options>
        <Select.Option value="apple">Apple</Select.Option>
        <Select.Option value="banana">Banana</Select.Option>
      </Select.Options>
    </Select>
  );
}

const trigger = () => screen.getByRole('combobox');
const options = () => screen.queryAllByRole('option');
const focusMap = () => options().map((o) => o.getAttribute('data-focused'));

describe('Select — open and close', () => {
  test('trigger click opens the list and sets aria-expanded', () => {
    render(<SingleHarness />);
    expect(options()).toHaveLength(0);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger());

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toHaveLength(3);
  });

  test('options render outside the trigger subtree, into document.body', () => {
    const { container } = render(<SingleHarness />);
    fireEvent.click(trigger());

    for (const option of options()) {
      expect(container.contains(option)).toBe(false);
    }
  });

  test('outside mousedown closes the list', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.mouseDown(document.body);

    expect(options()).toHaveLength(0);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  test('mousedown inside the list does not close it', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.mouseDown(screen.getByText('Apple'));

    expect(options()).toHaveLength(3);
  });

  test('Escape on the trigger closes the list', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.keyDown(trigger(), { key: 'Escape' });

    expect(options()).toHaveLength(0);
  });

  test('Escape leaves focus on the trigger', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.keyDown(trigger(), { key: 'Escape' });

    expect(document.activeElement).toBe(trigger());
  });

  test('opening moves real DOM focus to the trigger', () => {
    render(<SingleHarness />);
    expect(document.activeElement).toBe(document.body);

    fireEvent.click(trigger());

    expect(document.activeElement).toBe(trigger());
  });

  test('Tab closes the list without cancelling the key', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    const notCancelled = fireEvent.keyDown(trigger(), { key: 'Tab' });

    expect(notCancelled).toBe(true);
    expect(options()).toHaveLength(0);
  });
});

describe('Select — the trigger is reachable and described', () => {
  test('the trigger is in the tab order', () => {
    render(<SingleHarness />);

    expect(trigger()).toHaveAttribute('tabindex', '0');
  });

  test('a caller tabIndex wins over the default', () => {
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger tabIndex={-1}>pick one</Select.Trigger>
          <Select.Options>
            <Select.Option value="apple">Apple</Select.Option>
          </Select.Options>
        </Select>
      );
    }
    render(<Harness />);

    expect(trigger()).toHaveAttribute('tabindex', '-1');
  });

  test('the options container is the listbox the trigger controls', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    const listbox = screen.getByRole('listbox');
    expect(trigger()).toHaveAttribute('aria-controls', listbox.id);
    expect(trigger()).toHaveAttribute('aria-haspopup', 'listbox');
    for (const option of options()) {
      expect(listbox.contains(option)).toBe(true);
    }
  });

  test('aria-activedescendant names the option that carries data-focused', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());
    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });

    const active = trigger().getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    expect(document.getElementById(active as string)).toHaveAttribute('data-focused', 'true');
    expect(document.getElementById(active as string)).toHaveTextContent('Banana');
  });

  test('a closed Select points at nothing', () => {
    render(<SingleHarness />);

    expect(trigger()).not.toHaveAttribute('aria-activedescendant');
    expect(trigger()).not.toHaveAttribute('aria-controls');
  });

  test('multiple mode says so on the listbox', () => {
    render(<MultipleHarness />);
    fireEvent.click(trigger());

    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
  });
});

describe('Select — choosing a value', () => {
  test('single mode replaces the value and closes', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.click(screen.getByText('Banana'));

    expect(trigger()).toHaveTextContent('banana');
    expect(options()).toHaveLength(0);
  });

  test('single mode shows the value, not the option label', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());
    fireEvent.click(screen.getByText('Banana'));

    expect(trigger()).toHaveTextContent('banana');
    expect(trigger()).not.toHaveTextContent('Banana');
  });

  test('multiple mode accumulates and stays open', () => {
    render(<MultipleHarness />);
    fireEvent.click(trigger());

    fireEvent.click(screen.getByText('Apple'));
    expect(options()).toHaveLength(2);
    expect(trigger()).toHaveTextContent('apple');

    fireEvent.click(screen.getByText('Banana'));
    expect(trigger()).toHaveTextContent('apple,banana');
  });

  test('multiple mode toggles a chosen value back off', () => {
    render(<MultipleHarness />);
    fireEvent.click(trigger());
    fireEvent.click(screen.getByText('Apple'));
    fireEvent.click(screen.getByText('Banana'));

    fireEvent.click(screen.getByText('Apple'));

    expect(trigger()).toHaveTextContent('banana');
  });

  test('aria-selected marks the chosen option', () => {
    render(<MultipleHarness />);
    fireEvent.click(trigger());
    fireEvent.click(screen.getByText('Apple'));

    expect(screen.getByText('Apple')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Banana')).toHaveAttribute('aria-selected', 'false');
  });

  test('a disabled option ignores clicks', () => {
    function DisabledHarness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger>{value ?? 'pick one'}</Select.Trigger>
          <Select.Options>
            <Select.Option value="apple" disabled>
              Apple
            </Select.Option>
          </Select.Options>
        </Select>
      );
    }
    render(<DisabledHarness />);
    fireEvent.click(trigger());

    fireEvent.click(screen.getByText('Apple'));

    expect(trigger()).toHaveTextContent('pick one');
  });
});

describe('Select — keyboard', () => {
  test('ArrowDown moves data-focused down the list', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });

    expect(focusMap()).toEqual(['false', 'true', 'false']);
  });

  test('ArrowUp wraps to the last option', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.keyDown(trigger(), { key: 'ArrowUp' });

    expect(focusMap()).toEqual(['false', 'false', 'true']);
  });

  test('Home jumps to the first option and End to the last', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.keyDown(trigger(), { key: 'End' });
    expect(focusMap()).toEqual(['false', 'false', 'true']);

    fireEvent.keyDown(trigger(), { key: 'Home' });
    expect(focusMap()).toEqual(['true', 'false', 'false']);
  });

  test('Home and End do nothing while the list is closed', () => {
    render(<SingleHarness />);

    expect(fireEvent.keyDown(trigger(), { key: 'End' })).toBe(true);

    expect(options()).toHaveLength(0);
  });

  test('Enter chooses the focused option and closes', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());
    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });

    fireEvent.keyDown(trigger(), { key: 'Enter' });

    expect(trigger()).toHaveTextContent('banana');
    expect(options()).toHaveLength(0);
  });

  test('Enter on a disabled option chooses nothing', () => {
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger>{value ?? 'pick one'}</Select.Trigger>
          <Select.Options>
            <Select.Option value="apple" disabled>
              Apple
            </Select.Option>
          </Select.Options>
        </Select>
      );
    }
    render(<Harness />);
    fireEvent.click(trigger());

    fireEvent.keyDown(trigger(), { key: 'Enter' });

    expect(trigger()).toHaveTextContent('pick one');
  });

  test('a key Select does not handle is left alone while open', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    // Typing anywhere on the page must keep working while a Select is open.
    const notCancelled = fireEvent.keyDown(trigger(), { key: 'a' });

    expect(notCancelled).toBe(true);
  });

  test('keys Select does handle are still preventDefault-ed', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    expect(fireEvent.keyDown(trigger(), { key: 'ArrowDown' })).toBe(false);
    expect(fireEvent.keyDown(trigger(), { key: 'Enter' })).toBe(false);
  });

  test('a key event from outside the Select moves nothing', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());
    const outside = document.body.appendChild(document.createElement('input'));

    const notCancelled = fireEvent.keyDown(outside, { key: 'ArrowDown' });

    expect(notCancelled).toBe(true);
    expect(focusMap()).toEqual(['true', 'false', 'false']);
    expect(options()).toHaveLength(3);
  });
});

describe('Select — opening from the keyboard', () => {
  test('Enter opens the list at the first option', () => {
    render(<SingleHarness />);

    fireEvent.keyDown(trigger(), { key: 'Enter' });

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(focusMap()).toEqual(['true', 'false', 'false']);
  });

  test('Space opens the list at the first option', () => {
    render(<SingleHarness />);

    fireEvent.keyDown(trigger(), { key: ' ' });

    expect(focusMap()).toEqual(['true', 'false', 'false']);
  });

  test('ArrowDown opens the list at the first option', () => {
    render(<SingleHarness />);

    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });

    expect(focusMap()).toEqual(['true', 'false', 'false']);
  });

  test('ArrowUp opens the list at the LAST option', () => {
    render(<SingleHarness />);

    fireEvent.keyDown(trigger(), { key: 'ArrowUp' });

    expect(focusMap()).toEqual(['false', 'false', 'true']);
  });

  test('Enter then ArrowDown then Enter picks a value with no mouse at all', () => {
    render(<SingleHarness />);

    fireEvent.keyDown(trigger(), { key: 'Enter' });
    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });
    fireEvent.keyDown(trigger(), { key: 'Enter' });

    expect(trigger()).toHaveTextContent('banana');
    expect(options()).toHaveLength(0);
  });
});

describe('Select — mouse and keyboard share one focus owner', () => {
  test('mousedown in the list is cancelled so the trigger keeps focus', () => {
    render(<MultipleHarness />);
    fireEvent.click(trigger());

    const cancelled = fireEvent.mouseDown(screen.getByText('Apple'));

    expect(cancelled).toBe(false);
    expect(document.activeElement).toBe(trigger());
  });

  test('multiple mode keeps taking keys after a mouse pick', () => {
    render(<MultipleHarness />);
    fireEvent.click(trigger());

    fireEvent.click(screen.getByText('Apple'));
    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });
    fireEvent.keyDown(trigger(), { key: 'Enter' });

    expect(trigger()).toHaveTextContent('apple,banana');
  });
});

describe('Select — caller props compose with internal behaviour', () => {
  test('a caller onClick on Trigger runs AND the list still opens', () => {
    const seen: string[] = [];
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger onClick={() => seen.push('caller')}>open me</Select.Trigger>
          <Select.Options>
            <Select.Option value="apple">Apple</Select.Option>
          </Select.Options>
        </Select>
      );
    }
    render(<Harness />);

    fireEvent.click(trigger());

    expect(seen).toEqual(['caller']);
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toHaveLength(1);
  });

  test('a caller onClick on Option runs AND the value is still chosen', () => {
    const seen: string[] = [];
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger>{value ?? 'pick one'}</Select.Trigger>
          <Select.Options>
            <Select.Option value="apple" onClick={() => seen.push('caller')}>
              Apple
            </Select.Option>
          </Select.Options>
        </Select>
      );
    }
    render(<Harness />);
    fireEvent.click(trigger());

    fireEvent.click(screen.getByText('Apple'));

    expect(seen).toEqual(['caller']);
    expect(trigger()).toHaveTextContent('apple');
  });

  test('a caller style on Options keeps the trigger-matched width', () => {
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger>pick one</Select.Trigger>
          <Select.Options style={{ background: 'rgb(1, 2, 3)' }}>
            <Select.Option value="apple">Apple</Select.Option>
          </Select.Options>
        </Select>
      );
    }
    render(<Harness />);
    fireEvent.click(trigger());

    const popover = screen.getByText('Apple').parentElement as HTMLElement;
    expect(popover.style.background).toBe('rgb(1, 2, 3)');
    expect(popover.style.width).not.toBe('');
  });

  test('a caller who sets width explicitly wins', () => {
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger>pick one</Select.Trigger>
          <Select.Options style={{ width: 321 }}>
            <Select.Option value="apple">Apple</Select.Option>
          </Select.Options>
        </Select>
      );
    }
    render(<Harness />);
    fireEvent.click(trigger());

    const popover = screen.getByText('Apple').parentElement as HTMLElement;
    expect(popover.style.width).toBe('321px');
  });
});
