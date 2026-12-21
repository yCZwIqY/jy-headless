/**
 * Characterization pin for Select.
 *
 * This records what Select does TODAY, bugs included, so a structural refactor
 * can prove it changed nothing. A test marked PINNED BUG is not an endorsement:
 * it is the current contract, and changing it is a behaviour change that ships
 * separately from the refactor.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Select } from '../../src/Select';

function SingleHarness() {
  const [value, setValue] = useState<string[]>([]);
  return (
    <Select value={value} onChange={setValue}>
      <Select.Trigger>{value[0] ?? 'pick one'}</Select.Trigger>
      <Select.Options>
        <Select.Option value='apple'>Apple</Select.Option>
        <Select.Option value='banana'>Banana</Select.Option>
        <Select.Option value='orange'>Orange</Select.Option>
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
        <Select.Option value='apple'>Apple</Select.Option>
        <Select.Option value='banana'>Banana</Select.Option>
      </Select.Options>
    </Select>
  );
}

const trigger = () => screen.getByRole('button');
const options = () => screen.queryAllByRole('option');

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

  test('Escape closes the list', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(options()).toHaveLength(0);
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
      const [value, setValue] = useState<string[]>([]);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger>{value[0] ?? 'pick one'}</Select.Trigger>
          <Select.Options>
            <Select.Option value='apple' disabled>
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

    fireEvent.keyDown(document, { key: 'ArrowDown' });

    expect(options().map((o) => o.getAttribute('data-focused'))).toEqual(['false', 'true', 'false']);
  });

  test('ArrowUp wraps to the last option', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    fireEvent.keyDown(document, { key: 'ArrowUp' });

    expect(options().map((o) => o.getAttribute('data-focused'))).toEqual(['false', 'false', 'true']);
  });

  test('PINNED BUG: Enter does not choose the focused option', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());
    fireEvent.keyDown(document, { key: 'ArrowDown' });

    fireEvent.keyDown(document, { key: 'Enter' });

    expect(trigger()).toHaveTextContent('pick one');
    expect(options()).toHaveLength(3);
  });

  test('PINNED BUG: while open, every keydown on the document is preventDefault-ed', () => {
    render(<SingleHarness />);
    fireEvent.click(trigger());

    // A key with nothing to do with Select still gets cancelled.
    const cancelled = !fireEvent.keyDown(document, { key: 'a' });

    expect(cancelled).toBe(true);
  });
});

describe('Select — prop spreading', () => {
  test('PINNED BUG: a caller onClick on Trigger replaces the open behaviour', () => {
    function OverriddenHarness() {
      const [value, setValue] = useState<string[]>([]);
      return (
        <Select value={value} onChange={setValue}>
          <Select.Trigger onClick={() => undefined}>open me</Select.Trigger>
          <Select.Options>
            <Select.Option value='apple'>Apple</Select.Option>
          </Select.Options>
        </Select>
      );
    }
    render(<OverriddenHarness />);

    fireEvent.click(trigger());

    expect(options()).toHaveLength(0);
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });
});
