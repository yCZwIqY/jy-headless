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

/*
 * 아래가 모자라면 목록을 트리거 위로 뒤집는다. 뒤집을지 말지는 호출자가 정한다.
 *
 * jsdom에는 레이아웃이 없어 getBoundingClientRect가 전부 0을 돌려준다. 그러면
 * 어느 방향도 화면을 벗어나지 않아 뒤집을 상황 자체가 생기지 않으므로, 트리거와
 * 목록의 크기를 여기서 직접 만든다. 숫자는 전부 그 rect에서 나온다.
 */
describe('Select — autoFlip', () => {
  /** 아래로 열면 화면을 넘고, 위로 열면 들어가는 자리. */
  const VIEWPORT_HEIGHT = 600;
  const TRIGGER = { top: 500, left: 100, width: 200, height: 40 };
  const LIST = { width: 200, height: 200 };

  /** Select가 usePortal에 박아 넣는 값이라 호출자가 바꿀 수 없다. */
  const GAP = 4;

  const belowTrigger = TRIGGER.top + TRIGGER.height + GAP;
  const aboveTrigger = TRIGGER.top - LIST.height - GAP;

  const makeRect = (r: { top: number; left: number; width: number; height: number }) =>
    ({
      ...r,
      right: r.left + r.width,
      bottom: r.top + r.height,
      x: r.left,
      y: r.top,
      toJSON: () => r,
    }) as DOMRect;

  const realInnerHeight = window.innerHeight;
  let consoleError: jest.SpyInstance;

  beforeEach(() => {
    // React는 모르는 prop을 이름마다 딱 한 번만 경고한다. 이 블록에서 처음
    // 렌더하는 테스트가 유일한 기회라, 확인을 테스트 하나에 몰아 두면 그
    // 테스트가 돌 때쯤엔 경고가 이미 소비돼 아무것도 잡지 못한다.
    consoleError = jest.spyOn(console, 'error');

    Object.defineProperty(window, 'innerHeight', {
      value: VIEWPORT_HEIGHT,
      configurable: true,
    });

    // 기준 요소는 트리거다. 떠 있는 wrapper를 포함한 나머지는 목록 크기로 잰다.
    const measure = function (this: HTMLElement) {
      return this.getAttribute('role') === 'combobox'
        ? makeRect(TRIGGER)
        : makeRect({ top: 0, left: 0, ...LIST });
    };

    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(measure);
  });

  afterEach(() => {
    // 복구가 먼저다. 여기서 바로 expect를 던지면 mock이 다음 테스트로 샌다.
    // mockRestore는 기록도 지우므로 호출 목록은 그 전에 챙겨 둔다.
    const unknownProp = consoleError.mock.calls.filter((args) =>
      args.join(' ').includes('autoFlip'),
    );

    Object.defineProperty(window, 'innerHeight', {
      value: realInnerHeight,
      configurable: true,
    });
    jest.restoreAllMocks();

    expect(unknownProp).toEqual([]);
  });

  function Harness(props: { autoFlip?: boolean }) {
    const [value, setValue] = useState<string | null>(null);
    return (
      <Select value={value} onChange={setValue}>
        <Select.Trigger>{value ?? 'pick one'}</Select.Trigger>
        <Select.Options {...props}>
          <Select.Option value="apple">Apple</Select.Option>
        </Select.Options>
      </Select>
    );
  }

  /** 화면에 보이는 자리. 위치를 쥐고 있는 포털 wrapper의 인라인 top이다. */
  const listTop = () =>
    parseFloat((screen.getByRole('listbox').parentElement as HTMLElement).style.top);

  test('아래 공간이 모자라면 기본값이 목록을 트리거 위로 올린다', () => {
    render(<Harness />);
    fireEvent.click(trigger());

    expect(listTop()).toBe(aboveTrigger);
    expect(listTop() + LIST.height).toBeLessThanOrEqual(TRIGGER.top);
  });

  test('autoFlip={false}면 화면을 넘더라도 트리거 아래에 그대로 둔다', () => {
    render(<Harness autoFlip={false} />);
    fireEvent.click(trigger());

    expect(listTop()).toBe(belowTrigger);
    expect(listTop()).toBeGreaterThanOrEqual(TRIGGER.top + TRIGGER.height);
    expect(listTop() + LIST.height).toBeGreaterThan(VIEWPORT_HEIGHT);
  });

  test('autoFlip={true}를 직접 넘겨도 기본값과 같다', () => {
    render(<Harness autoFlip />);
    fireEvent.click(trigger());

    expect(listTop()).toBe(aboveTrigger);
  });

  // autoFlip이 div까지 흘러가는 두 경우를 각각 다른 곳에서 잡는다. React는
  // 대문자가 섞인 모르는 prop을 속성으로 쓰지 않고 경고만 하므로, 그 경우는
  // 위 afterEach의 console.error 확인에만 걸린다. 소문자 autoflip은 실제로
  // 속성이 되어 DOM에 남는데, 그건 여기서 잡는다.
  test('autoFlip은 DOM 속성으로 새어 나가지 않는다', () => {
    render(<Harness autoFlip={false} />);
    fireEvent.click(trigger());

    const listbox = screen.getByRole('listbox');
    const wrapper = listbox.parentElement as HTMLElement;
    const leaked = [listbox, ...wrapper.querySelectorAll('*')].flatMap((el) =>
      el.getAttributeNames().filter((name) => name.toLowerCase() === 'autoflip'),
    );

    expect(leaked).toEqual([]);
  });
});
