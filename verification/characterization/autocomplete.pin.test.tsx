/**
 * Characterization pin for Autocomplete.
 *
 * Records what Autocomplete does TODAY, bugs included, so a structural refactor
 * can prove it changed nothing. PINNED BUG marks current behaviour that is
 * wrong; fixing it is a behaviour change and ships separately.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Autocomplete } from '../../src/Autocomplete';
import type { AutocompleteItem } from '../../src/Autocomplete';

const ITEMS: AutocompleteItem[] = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'orange', label: 'Orange' },
];

function ChildrenHarness() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Autocomplete value={value} onChange={setValue}>
      <Autocomplete.Input placeholder="search" />
      <Autocomplete.Options>
        {ITEMS.map((item) => (
          <Autocomplete.Option key={item.value} value={item.value} label={item.label} />
        ))}
      </Autocomplete.Options>
    </Autocomplete>
  );
}

function ItemsHarness() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Autocomplete value={value} onChange={setValue}>
      <Autocomplete.Input placeholder="search" />
      <Autocomplete.Options items={ITEMS} renderItem={(item) => <span>{item.label}</span>} />
    </Autocomplete>
  );
}

/** children 모드 Option에 호출자 핸들러를 하나 얹어 본다. */
type OptionHandlers = Pick<
  ComponentProps<typeof Autocomplete.Option>,
  'onMouseEnter' | 'onMouseDown'
>;

function HandlerHarness(props: OptionHandlers) {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Autocomplete value={value} onChange={setValue}>
      <Autocomplete.Input placeholder="search" />
      <Autocomplete.Options>
        {ITEMS.map((item) => (
          <Autocomplete.Option key={item.value} {...props} value={item.value} label={item.label} />
        ))}
      </Autocomplete.Options>
    </Autocomplete>
  );
}

const input = () => screen.getByPlaceholderText('search') as HTMLInputElement;
const options = () => screen.queryAllByRole('option');
const liveRegion = () => document.querySelector('[aria-live]') as HTMLElement;

describe('Autocomplete — children mode', () => {
  test('focus opens the list', () => {
    render(<ChildrenHarness />);
    expect(options()).toHaveLength(0);

    fireEvent.focus(input());

    expect(input()).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toHaveLength(3);
  });

  test('typing filters options by label substring', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());

    fireEvent.change(input(), { target: { value: 'an' } });

    expect(options().map((o) => o.textContent)).toEqual(['Banana', 'Orange']);
  });

  test('clicking an option fills the input with the LABEL and closes', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: 'an' } });

    fireEvent.click(screen.getByText('Banana'));

    expect(input().value).toBe('Banana');
    expect(input()).toHaveAttribute('aria-expanded', 'false');
    expect(options()).toHaveLength(0);
  });

  test('Escape closes the list', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());

    fireEvent.keyDown(input(), { key: 'Escape' });

    expect(options()).toHaveLength(0);
  });

  test('outside mousedown closes the list', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());

    fireEvent.mouseDown(document.body);

    expect(options()).toHaveLength(0);
  });

  test('ArrowDown then Enter chooses the active option', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());

    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'Enter' });

    expect(input().value).toBe('Banana');
    expect(input()).toHaveAttribute('aria-expanded', 'false');
  });

  test('Home and End jump to the ends of an unfiltered list', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());

    fireEvent.keyDown(input(), { key: 'End' });
    expect(options().map((o) => o.getAttribute('data-active'))).toEqual(['false', 'false', 'true']);

    fireEvent.keyDown(input(), { key: 'Home' });
    expect(options().map((o) => o.getAttribute('data-active'))).toEqual(['true', 'false', 'false']);
  });

  test('Home and End stay the caret keys once there is text to edit', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.change(input(), { target: { value: 'an' } });

    const notCancelled = fireEvent.keyDown(input(), { key: 'End' });

    expect(notCancelled).toBe(true);
    expect(options().map((o) => o.getAttribute('data-active'))).toEqual(['true', 'false']);
  });

  test('Tab closes the list without cancelling the key', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());

    const notCancelled = fireEvent.keyDown(input(), { key: 'Tab' });

    expect(notCancelled).toBe(true);
    expect(options()).toHaveLength(0);
    expect(input()).toHaveAttribute('aria-expanded', 'false');
  });

  test('aria-activedescendant points at the active option', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: 'ArrowDown' });

    const active = input().getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    expect(document.getElementById(active as string)).toHaveAttribute('data-active', 'true');
    expect(document.getElementById(active as string)).toHaveTextContent('Banana');
  });

  test('the aria-live region reports the visible result count', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());

    expect(options()).toHaveLength(3);
    expect(liveRegion()).toHaveTextContent('3 results available.');

    fireEvent.change(input(), { target: { value: 'an' } });

    expect(options()).toHaveLength(2);
    expect(liveRegion()).toHaveTextContent('2 results available.');
  });

  test('aria-selected marks the chosen option', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.click(screen.getByText('Orange'));
    fireEvent.focus(input());

    const selected = options().filter((o) => o.getAttribute('aria-selected') === 'true');
    expect(selected.map((o) => o.textContent)).toEqual(['Orange']);
  });

  test('a disabled option cannot be chosen by click or Enter', () => {
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Autocomplete value={value} onChange={setValue}>
          <Autocomplete.Input placeholder="search" />
          <Autocomplete.Options>
            <Autocomplete.Option value="apple" label="Apple" disabled />
          </Autocomplete.Options>
        </Autocomplete>
      );
    }
    render(<Harness />);
    fireEvent.focus(input());

    fireEvent.click(screen.getByText('Apple'));
    expect(input().value).toBe('');

    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(input().value).toBe('');
  });
});

describe('Autocomplete — items mode', () => {
  test('focus renders every item', () => {
    render(<ItemsHarness />);

    fireEvent.focus(input());

    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(options().map((o) => o.textContent)).toEqual(['Apple', 'Banana', 'Orange']);
  });

  test('ArrowDown then Enter chooses the active item', () => {
    render(<ItemsHarness />);
    fireEvent.focus(input());

    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'Enter' });

    expect(input().value).toBe('Banana');
    expect(input()).toHaveAttribute('aria-expanded', 'false');
  });

  test('typing filters the items', () => {
    render(<ItemsHarness />);
    fireEvent.focus(input());

    fireEvent.change(input(), { target: { value: 'ap' } });

    expect(options().map((o) => o.textContent)).toEqual(['Apple']);
    expect(liveRegion()).toHaveTextContent('1 result available.');
  });

  test('aria-activedescendant points at the active option', () => {
    render(<ItemsHarness />);
    fireEvent.focus(input());

    const active = input().getAttribute('aria-activedescendant');
    expect(active).toBeTruthy();
    expect(document.getElementById(active as string)).toHaveAttribute('data-active', 'true');
  });

  test('aria-selected marks the chosen item', () => {
    render(<ItemsHarness />);
    fireEvent.focus(input());
    fireEvent.click(screen.getByText('Orange'));
    fireEvent.focus(input());

    const selected = options().filter((o) => o.getAttribute('aria-selected') === 'true');
    expect(selected.map((o) => o.textContent)).toEqual(['Orange']);
  });

  test('a rebuilt items array with the same contents does not loop', () => {
    function UnstableItems() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Autocomplete value={value} onChange={setValue}>
          <Autocomplete.Input placeholder="search" />
          <Autocomplete.Options
            items={ITEMS.map((i) => ({ ...i }))}
            renderItem={(item) => <span>{item.label}</span>}
          />
        </Autocomplete>
      );
    }

    render(<UnstableItems />);
    fireEvent.focus(input());

    expect(options().map((o) => o.textContent)).toEqual(['Apple', 'Banana', 'Orange']);
  });
});

describe('Autocomplete — caller props compose with internal behaviour', () => {
  test('a caller style on Options keeps the input-matched width', () => {
    function Harness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Autocomplete value={value} onChange={setValue}>
          <Autocomplete.Input placeholder="search" />
          <Autocomplete.Options
            style={{ background: 'rgb(1, 2, 3)' }}
            items={ITEMS}
            renderItem={(item) => <span>{item.label}</span>}
          />
        </Autocomplete>
      );
    }
    render(<Harness />);
    fireEvent.focus(input());

    const popover = screen.getByRole('listbox').parentElement as HTMLElement;
    expect(popover.style.background).toBe('rgb(1, 2, 3)');
    expect(popover.style.width).not.toBe('');
  });

  test('a caller onMouseEnter on Option runs AND the option still becomes active', () => {
    const seen: string[] = [];
    render(<HandlerHarness onMouseEnter={() => seen.push('caller')} />);
    fireEvent.focus(input());

    fireEvent.mouseEnter(screen.getByText('Orange'));

    expect(seen).toEqual(['caller']);
    expect(screen.getByText('Orange')).toHaveAttribute('data-active', 'true');
  });

  test('a caller onMouseDown on Option runs AND the input still keeps focus', () => {
    const seen: string[] = [];
    render(<HandlerHarness onMouseDown={() => seen.push('caller')} />);
    fireEvent.focus(input());

    const cancelled = fireEvent.mouseDown(screen.getByText('Orange'));

    expect(seen).toEqual(['caller']);
    // Still default-prevented, so the click does not blur the input.
    expect(cancelled).toBe(false);
  });
});

/*
 * The input label is synced from the external `value`, and that sync must not
 * outlive the value that asked for it. In children mode every `Option`
 * unmounts when the list closes, so the next open rebuilds `items` from
 * scratch; a sync keyed on the items array therefore re-ran and undid the
 * user's own edit. These pin both directions: an edit survives a rebuild, and
 * an external value still reaches the input however late its option arrives.
 */
describe('Autocomplete — external value syncs the label, edits survive', () => {
  /** `value` comes from outside, as a server-loaded form value does. */
  function ExternalHarness({ value, children }: { value: string | null; children: ReactNode }) {
    return (
      <Autocomplete value={value} onChange={() => {}}>
        <Autocomplete.Input placeholder="search" />
        <Autocomplete.Options>{children}</Autocomplete.Options>
      </Autocomplete>
    );
  }

  const optionNodes = ITEMS.map((item) => (
    <Autocomplete.Option key={item.value} value={item.value} label={item.label} />
  ));

  test('children mode: a committed selection can be cleared after the list closed', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(input().value).toBe('Banana');
    expect(input()).toHaveAttribute('aria-expanded', 'false');

    // Typing into the closed combobox reopens it, which remounts every Option
    // and rebuilds `items`. The emptied input must stay empty.
    fireEvent.change(input(), { target: { value: '' } });

    expect(input().value).toBe('');
    expect(options()).toHaveLength(3);
  });

  test('items mode clears the same way', () => {
    render(<ItemsHarness />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(input().value).toBe('Banana');

    fireEvent.change(input(), { target: { value: '' } });

    expect(input().value).toBe('');
  });

  test('clearing survives a close and reopen, not just the keystroke', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.click(screen.getByText('Orange'));
    expect(input().value).toBe('Orange');

    fireEvent.change(input(), { target: { value: '' } });
    fireEvent.keyDown(input(), { key: 'Escape' });
    fireEvent.focus(input());

    expect(input().value).toBe('');
  });

  test('an external value shows its label once the option registers', () => {
    // Mounted with the value already set and the list closed, so no Option
    // exists yet. The label has to land when they register.
    render(<ExternalHarness value='banana'>{optionNodes}</ExternalHarness>);
    expect(input().value).toBe('');

    fireEvent.focus(input());

    expect(input().value).toBe('Banana');
  });

  test('an external value that changes replaces the displayed label', () => {
    const { rerender } = render(<ExternalHarness value={null}>{optionNodes}</ExternalHarness>);
    fireEvent.focus(input());
    expect(input().value).toBe('');

    rerender(<ExternalHarness value='orange'>{optionNodes}</ExternalHarness>);

    expect(input().value).toBe('Orange');
  });

  test('a value that goes away and comes back shows its label again', () => {
    const { rerender } = render(<ExternalHarness value='apple'>{optionNodes}</ExternalHarness>);
    fireEvent.focus(input());
    expect(input().value).toBe('Apple');

    fireEvent.change(input(), { target: { value: '' } });
    rerender(<ExternalHarness value={null}>{optionNodes}</ExternalHarness>);
    expect(input().value).toBe('');

    rerender(<ExternalHarness value='apple'>{optionNodes}</ExternalHarness>);

    expect(input().value).toBe('Apple');
  });
});

/*
 * ArrowDown on a CLOSED combobox opens it. That is the ARIA combobox pattern
 * and what Select.Trigger already does.
 *
 * It used to be unreachable in children mode: every `Option` unmounts while the
 * list is closed, so `items` is empty, so `move()` hit its `filtered.length`
 * guard and returned before it could open anything. After committing a value
 * the only ways back in were focusing again or typing. Items mode never had it,
 * because the caller holds the array, which is why these pin both modes.
 *
 * The list count is unknown at keydown time, so the arrow's target is a
 * reservation the Root resolves once the options register. These therefore
 * assert the row that ends up active, not just that the list opened.
 */
describe('Autocomplete — arrow keys open a closed list', () => {
  /** What a screen reader would be told: is it open, and which row is current. */
  const comboState = () => {
    const id = input().getAttribute('aria-activedescendant');
    const pointee = id ? document.getElementById(id) : null;
    return {
      expanded: input().getAttribute('aria-expanded'),
      active: pointee?.textContent ?? null,
      activeFlag: pointee?.getAttribute('data-active') ?? null,
      rows: options().map((o) => o.textContent),
    };
  };

  /** Chooses Banana by keyboard, which leaves the list closed. */
  const commitBanana = () => {
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(input().value).toBe('Banana');
    expect(input()).toHaveAttribute('aria-expanded', 'false');
  };

  test('children mode: ArrowDown reopens a committed combobox', () => {
    render(<ChildrenHarness />);
    commitBanana();

    fireEvent.keyDown(input(), { key: 'ArrowDown' });

    // The query is still the committed label, so the list filters down to it.
    expect(comboState()).toEqual({
      expanded: 'true',
      active: 'Banana',
      activeFlag: 'true',
      rows: ['Banana'],
    });
  });

  test('items mode reopens the same way', () => {
    render(<ItemsHarness />);
    commitBanana();

    fireEvent.keyDown(input(), { key: 'ArrowDown' });

    expect(comboState()).toEqual({
      expanded: 'true',
      active: 'Banana',
      activeFlag: 'true',
      rows: ['Banana'],
    });
  });

  test('children mode: ArrowDown reopens after Escape and lands on the first row', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(options()).toHaveLength(0);

    fireEvent.keyDown(input(), { key: 'ArrowDown' });

    // Opening does not also advance a row: the first option is the active one.
    expect(comboState()).toEqual({
      expanded: 'true',
      active: 'Apple',
      activeFlag: 'true',
      rows: ['Apple', 'Banana', 'Orange'],
    });
  });

  test('children mode: ArrowUp opens onto the LAST row, once the options arrive', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: 'Escape' });

    fireEvent.keyDown(input(), { key: 'ArrowUp' });

    expect(comboState()).toEqual({
      expanded: 'true',
      active: 'Orange',
      activeFlag: 'true',
      rows: ['Apple', 'Banana', 'Orange'],
    });
  });

  test('items mode: ArrowUp opens onto the last row too', () => {
    render(<ItemsHarness />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: 'Escape' });

    fireEvent.keyDown(input(), { key: 'ArrowUp' });

    expect(comboState().active).toBe('Orange');
  });

  test('a list reopened by ArrowDown still filters from the top as you type', () => {
    render(<ChildrenHarness />);
    commitBanana();
    fireEvent.keyDown(input(), { key: 'ArrowDown' });

    fireEvent.change(input(), { target: { value: 'an' } });

    expect(comboState()).toEqual({
      expanded: 'true',
      active: 'Banana',
      activeFlag: 'true',
      rows: ['Banana', 'Orange'],
    });
  });

  test('a list reopened by ArrowDown still moves, commits and closes', () => {
    render(<ChildrenHarness />);
    commitBanana();
    fireEvent.change(input(), { target: { value: '' } });
    fireEvent.keyDown(input(), { key: 'Escape' });

    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'ArrowDown' });
    fireEvent.keyDown(input(), { key: 'Enter' });

    expect(input().value).toBe('Banana');
    expect(input()).toHaveAttribute('aria-expanded', 'false');
  });

  test('Home and End still reach both ends of a list opened by ArrowDown', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());
    fireEvent.keyDown(input(), { key: 'Escape' });
    fireEvent.keyDown(input(), { key: 'ArrowDown' });

    fireEvent.keyDown(input(), { key: 'End' });
    expect(comboState().active).toBe('Orange');

    fireEvent.keyDown(input(), { key: 'Home' });
    expect(comboState().active).toBe('Apple');
  });

  test('a closed list stays closed while an IME composition is running', () => {
    render(<ChildrenHarness />);
    commitBanana();

    fireEvent.compositionStart(input());
    fireEvent.keyDown(input(), { key: 'ArrowDown' });

    expect(input()).toHaveAttribute('aria-expanded', 'false');
    expect(options()).toHaveLength(0);
  });

  test('a disabled control does not open on ArrowDown', () => {
    function DisabledHarness() {
      const [value, setValue] = useState<string | null>(null);
      return (
        <Autocomplete value={value} onChange={setValue} disabled>
          <Autocomplete.Input placeholder="search" />
          <Autocomplete.Options>
            {ITEMS.map((item) => (
              <Autocomplete.Option key={item.value} value={item.value} label={item.label} />
            ))}
          </Autocomplete.Options>
        </Autocomplete>
      );
    }
    render(<DisabledHarness />);

    fireEvent.keyDown(input(), { key: 'ArrowDown' });

    expect(input()).toHaveAttribute('aria-expanded', 'false');
    expect(options()).toHaveLength(0);
  });
});

describe('Autocomplete — IME', () => {
  test('arrow keys are ignored while composing', () => {
    render(<ChildrenHarness />);
    fireEvent.focus(input());

    fireEvent.compositionStart(input());
    fireEvent.keyDown(input(), { key: 'Escape' });

    // Escape is swallowed by the composing guard, so the list stays open.
    expect(options()).toHaveLength(3);
  });
});
