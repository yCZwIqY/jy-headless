/**
 * Characterization pin for Disclosure.
 *
 * Disclosure follows the APG disclosure pattern: a native button carrying
 * `aria-expanded` and `aria-controls`, and one region it shows and hides.
 * Everything asserted here is what a caller or an assistive technology can see
 * — a role, an aria attribute, whether an element is visible, what the callback
 * received. Nothing reaches into the context or the component's state.
 *
 * The pin that will hurt to change: the panel STAYS MOUNTED and takes `hidden`.
 * That is the opposite of `Tabs.Panel`, and it is what makes a form inside the
 * panel survive a collapse. `aria-controls` can point at the panel in both
 * states only because of it.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Disclosure } from '../../src/Disclosure';

type HarnessProps = {
  initial?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/** 패널 안에 입력란 하나. 접었다 펴는 동안 값이 남는지 보려는 것이다. */
function Harness({ initial = false, ...props }: HarnessProps) {
  const [open, setOpen] = useState(initial);

  return (
    <Disclosure
      open={open}
      onOpenChange={(next) => {
        props.onOpenChange?.(next);
        setOpen(next);
      }}
    >
      <Disclosure.Button>배송 메모</Disclosure.Button>
      <Disclosure.Panel>
        <input aria-label="메모" defaultValue="" />
      </Disclosure.Panel>
    </Disclosure>
  );
}

const button = () => screen.getByRole('button', { name: '배송 메모' });
const panel = () => document.getElementById(button().getAttribute('aria-controls') as string);
const memo = () => screen.getByLabelText('메모') as HTMLInputElement;

describe('Disclosure — roles and names', () => {
  test('the trigger is a native button that never submits a form', () => {
    render(<Harness />);

    expect(button().tagName).toBe('BUTTON');
    expect(button()).toHaveAttribute('type', 'button');
  });

  test('the button takes its name from its children', () => {
    render(<Harness />);

    expect(button()).toHaveAccessibleName('배송 메모');
  });

  test('a caller button attribute still reaches the element', () => {
    render(
      <Disclosure open={false} onOpenChange={() => {}}>
        <Disclosure.Button disabled>자세히</Disclosure.Button>
        <Disclosure.Panel>내용</Disclosure.Panel>
      </Disclosure>,
    );

    expect(screen.getByRole('button', { name: '자세히' })).toBeDisabled();
  });
});

describe('Disclosure — aria-expanded and aria-controls in both states', () => {
  test('collapsed says so and still points at the panel', () => {
    render(<Harness />);

    expect(button()).toHaveAttribute('aria-expanded', 'false');
    expect(button().getAttribute('aria-controls')).toBeTruthy();
    expect(panel()).not.toBeNull();
  });

  test('expanded says so and points at the same panel', () => {
    render(<Harness />);
    const collapsedTarget = button().getAttribute('aria-controls');

    fireEvent.click(button());

    expect(button()).toHaveAttribute('aria-expanded', 'true');
    expect(button().getAttribute('aria-controls')).toBe(collapsedTarget);
  });

  test('two disclosures on one page do not share an id', () => {
    render(
      <>
        <Harness />
        <Disclosure open={false} onOpenChange={() => {}}>
          <Disclosure.Button>다른 것</Disclosure.Button>
          <Disclosure.Panel>다른 내용</Disclosure.Panel>
        </Disclosure>
      </>,
    );

    const other = screen.getByRole('button', { name: '다른 것' });
    expect(other.getAttribute('aria-controls')).not.toBe(button().getAttribute('aria-controls'));
  });
});

describe('Disclosure — the panel is hidden, not removed', () => {
  test('a collapsed panel is in the document and out of the accessibility tree', () => {
    render(<Harness />);

    expect(panel()).toBeInTheDocument();
    expect(panel()).not.toBeVisible();
    expect(screen.queryByLabelText('메모')).not.toBeNull();
  });

  test('expanding drops the hidden attribute rather than mounting anything', () => {
    render(<Harness />);
    const collapsed = panel();

    fireEvent.click(button());

    expect(panel()).toBe(collapsed);
    expect(panel()).toBeVisible();
  });

  test('a caller cannot hand the panel a hidden of their own', () => {
    render(
      <Disclosure open onOpenChange={() => {}}>
        <Disclosure.Button>자세히</Disclosure.Button>
        <Disclosure.Panel hidden>내용</Disclosure.Panel>
      </Disclosure>,
    );

    expect(screen.getByText('내용')).toBeVisible();
  });

  test('a caller className survives on both parts', () => {
    render(
      <Disclosure open onOpenChange={() => {}}>
        <Disclosure.Button className="버튼">자세히</Disclosure.Button>
        <Disclosure.Panel className="패널">내용</Disclosure.Panel>
      </Disclosure>,
    );

    expect(screen.getByRole('button', { name: '자세히' })).toHaveClass('버튼');
    expect(screen.getByText('내용')).toHaveClass('패널');
  });
});

describe('Disclosure — panel content survives a collapse', () => {
  test('what the user typed is still there after collapsing and reopening', () => {
    render(<Harness initial />);
    fireEvent.change(memo(), { target: { value: '문 앞에 두세요' } });

    fireEvent.click(button());
    expect(button()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(button());

    expect(button()).toHaveAttribute('aria-expanded', 'true');
    expect(memo().value).toBe('문 앞에 두세요');
  });

  test('a component inside the panel is never remounted', () => {
    let mounts = 0;
    const Counted = () => {
      const [id] = useState(() => ++mounts);
      return <span>마운트 {id}</span>;
    };

    const Harnessed = () => {
      const [open, setOpen] = useState(true);
      return (
        <Disclosure open={open} onOpenChange={setOpen}>
          <Disclosure.Button>자세히</Disclosure.Button>
          <Disclosure.Panel>
            <Counted />
          </Disclosure.Panel>
        </Disclosure>
      );
    };

    render(<Harnessed />);
    const trigger = screen.getByRole('button', { name: '자세히' });
    fireEvent.click(trigger);
    fireEvent.click(trigger);

    expect(mounts).toBe(1);
    expect(screen.getByText('마운트 1')).toBeInTheDocument();
  });
});

describe('Disclosure — one activation per press', () => {
  test('a click reports the state it is moving to', () => {
    const onOpenChange = jest.fn();
    render(<Harness onOpenChange={onOpenChange} />);

    fireEvent.click(button());

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  test('clicking again reports false', () => {
    const onOpenChange = jest.fn();
    render(<Harness initial onOpenChange={onOpenChange} />);

    fireEvent.click(button());

    expect(onOpenChange).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  test('a keydown of its own would be a second path, so there is none', () => {
    const onOpenChange = jest.fn();
    render(<Harness onOpenChange={onOpenChange} />);
    button().focus();

    expect(fireEvent.keyDown(button(), { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(button(), { key: ' ' })).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  test('a caller onClick runs AND the panel still toggles', () => {
    const seen: string[] = [];
    render(
      <Disclosure open={false} onOpenChange={() => seen.push('내부')}>
        <Disclosure.Button onClick={() => seen.push('호출자')}>자세히</Disclosure.Button>
        <Disclosure.Panel>내용</Disclosure.Panel>
      </Disclosure>,
    );

    fireEvent.click(screen.getByRole('button', { name: '자세히' }));

    expect(seen).toEqual(['내부', '호출자']);
  });

  test('the root is controlled, so a click alone opens nothing', () => {
    render(
      <Disclosure open={false} onOpenChange={() => {}}>
        <Disclosure.Button>자세히</Disclosure.Button>
        <Disclosure.Panel>내용</Disclosure.Panel>
      </Disclosure>,
    );

    fireEvent.click(screen.getByRole('button', { name: '자세히' }));

    expect(screen.getByRole('button', { name: '자세히' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByText('내용')).not.toBeVisible();
  });
});

describe('Disclosure — used outside its root', () => {
  test('a bare Disclosure.Button says where it belongs', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Disclosure.Button>자세히</Disclosure.Button>)).toThrow(
      'Disclosure components must be used within <Disclosure>',
    );

    quiet.mockRestore();
  });

  test('a bare Disclosure.Panel says the same', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Disclosure.Panel>내용</Disclosure.Panel>)).toThrow(
      'Disclosure components must be used within <Disclosure>',
    );

    quiet.mockRestore();
  });
});
