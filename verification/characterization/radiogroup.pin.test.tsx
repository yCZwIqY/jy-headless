/**
 * Characterization pin for RadioGroup.
 *
 * RadioGroup follows the APG radio group pattern: roving tabindex, real DOM
 * focus on the item, and exactly one tab stop in the group. Everything asserted
 * here is what a caller or an assistive technology can see — a role, an aria
 * attribute, which element holds focus, what `onChange` received. Nothing
 * reaches into the context or the component's state.
 *
 * The pins that will hurt to change: an arrow key CHECKS as it moves, and a
 * group with nothing checked still has a tab stop. The first is what makes the
 * value a screen reader announces while arrowing match the value that gets
 * submitted. The second is the only thing that lets a keyboard user reach an
 * untouched group at all.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { RadioGroup } from '../../src/RadioGroup';
import type { RadioGroupOrientation } from '../../src/RadioGroup';

type HarnessProps = {
  orientation?: RadioGroupOrientation;
  initial?: string | null;
  disabledValue?: string;
  onChange?: (value: string) => void;
};

/** 카드 · 계좌 · 상품권 세 항목. 가운데 항목만 disabled로 바꿀 수 있다. */
function Harness({ orientation, initial = 'card', ...props }: HarnessProps) {
  const [value, setValue] = useState<string | null>(initial);

  return (
    <>
      <button type="button">바깥</button>
      <RadioGroup
        aria-label="결제 수단"
        value={value}
        orientation={orientation}
        onChange={(next) => {
          props.onChange?.(next);
          setValue(next);
        }}
      >
        <RadioGroup.Item value="card" disabled={props.disabledValue === 'card'}>
          카드
        </RadioGroup.Item>
        <RadioGroup.Item value="transfer" disabled={props.disabledValue === 'transfer'}>
          계좌
        </RadioGroup.Item>
        <RadioGroup.Item value="voucher" disabled={props.disabledValue === 'voucher'}>
          상품권
        </RadioGroup.Item>
      </RadioGroup>
    </>
  );
}

const radios = () => screen.getAllByRole('radio');
const radio = (name: string) => screen.getByRole('radio', { name });
const tabStops = () => radios().map((r) => r.getAttribute('tabindex'));
const checks = () => radios().map((r) => r.getAttribute('aria-checked'));
const outside = () => screen.getByRole('button', { name: '바깥' });

/** 키는 지금 포커스를 가진 항목에서 올라온다. */
const press = (key: string) => fireEvent.keyDown(document.activeElement as HTMLElement, { key });

describe('RadioGroup — roles and names', () => {
  test('the group is a radiogroup that says which way it runs', () => {
    render(<Harness />);

    const group = screen.getByRole('radiogroup', { name: '결제 수단' });
    expect(group).toHaveAttribute('aria-orientation', 'vertical');
    for (const r of radios()) expect(group.contains(r)).toBe(true);
  });

  test('a horizontal group says so', () => {
    render(<Harness orientation="horizontal" />);

    expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-orientation', 'horizontal');
  });

  test('aria-checked marks the chosen item alone', () => {
    render(<Harness />);

    expect(checks()).toEqual(['true', 'false', 'false']);
  });

  test('nothing is checked when the value is null', () => {
    render(<Harness initial={null} />);

    expect(checks()).toEqual(['false', 'false', 'false']);
  });

  test('a disabled item says so in ARIA and keeps its native focusability', () => {
    render(<Harness disabledValue="transfer" />);

    expect(radio('계좌')).toHaveAttribute('aria-disabled', 'true');
    expect(radio('계좌')).not.toBeDisabled();
    expect(radio('카드')).not.toHaveAttribute('aria-disabled');
  });

  test('an item is a button that does not submit', () => {
    render(<Harness />);

    expect(radio('카드')).toHaveAttribute('type', 'button');
  });
});

describe('RadioGroup — the tab stop roves', () => {
  test('only the checked item is in the tab order at rest', () => {
    render(<Harness />);

    expect(tabStops()).toEqual(['0', '-1', '-1']);
  });

  test('a group with nothing checked hands the tab stop to the first item', () => {
    render(<Harness initial={null} />);

    expect(tabStops()).toEqual(['0', '-1', '-1']);
    expect(checks()).toEqual(['false', 'false', 'false']);
  });

  test('a group with nothing checked skips a disabled first item', () => {
    render(<Harness initial={null} disabledValue="card" />);

    expect(tabStops()).toEqual(['-1', '0', '-1']);
  });

  test('a group where every item is disabled has no tab stop at all', () => {
    render(
      <RadioGroup aria-label="x" value={null} onChange={() => {}}>
        <RadioGroup.Item value="a" disabled>
          A
        </RadioGroup.Item>
        <RadioGroup.Item value="b" disabled>
          B
        </RadioGroup.Item>
      </RadioGroup>,
    );

    expect(tabStops()).toEqual(['-1', '-1']);
  });

  test('a value matching no item leaves the group unreachable by Tab', () => {
    render(<Harness initial="없는값" />);

    expect(tabStops()).toEqual(['-1', '-1', '-1']);
  });

  test('an arrow key moves real DOM focus, not just an attribute', () => {
    render(<Harness />);
    radio('카드').focus();

    press('ArrowDown');

    expect(document.activeElement).toBe(radio('계좌'));
    expect(tabStops()).toEqual(['-1', '0', '-1']);
  });

  test('the tab stop returns to the checked item when focus leaves the group', () => {
    render(<Harness />);
    radio('카드').focus();
    press('ArrowDown');
    expect(tabStops()).toEqual(['-1', '0', '-1']);

    // 포커스가 그룹 밖으로 나가면 컴포넌트가 상태를 바꾼다. fireEvent와 달리
    // 직접 부른 focus()는 act 안에 들어 있지 않아 그 렌더가 밀린다.
    act(() => outside().focus());

    expect(tabStops()).toEqual(['-1', '0', '-1']);
    expect(checks()).toEqual(['false', 'true', 'false']);
    expect(document.activeElement).toBe(outside());
  });

  test('moving between items does not count as leaving the group', () => {
    render(<Harness />);
    radio('카드').focus();

    press('ArrowDown');
    press('ArrowDown');

    expect(document.activeElement).toBe(radio('상품권'));
    expect(tabStops()).toEqual(['-1', '-1', '0']);
  });

  // 체크된 것이 없는 그룹은 돌려줄 자리가 없다. 그때 effect가 다시 첫 항목을
  // 집는 것이 이 그룹에 Tab으로 들어갈 수 있는 유일한 경로다.
  test('leaving a group with nothing checked gives the tab stop back to the first item', () => {
    render(
      <>
        <button type="button">바깥</button>
        <RadioGroup aria-label="x" value={null} onChange={() => {}}>
          <RadioGroup.Item value="a">A</RadioGroup.Item>
          <RadioGroup.Item value="b">B</RadioGroup.Item>
        </RadioGroup>
      </>,
    );
    radio('A').focus();
    press('ArrowDown');
    expect(tabStops()).toEqual(['-1', '0']);

    act(() => outside().focus());

    expect(tabStops()).toEqual(['0', '-1']);
  });
});

describe('RadioGroup — keyboard, vertical', () => {
  test('ArrowDown and ArrowUp walk the group', () => {
    render(<Harness />);
    radio('카드').focus();

    press('ArrowDown');
    expect(document.activeElement).toBe(radio('계좌'));

    press('ArrowUp');
    expect(document.activeElement).toBe(radio('카드'));
  });

  test('ArrowUp from the first item wraps to the last', () => {
    render(<Harness />);
    radio('카드').focus();

    press('ArrowUp');

    expect(document.activeElement).toBe(radio('상품권'));
  });

  test('ArrowDown from the last item wraps to the first', () => {
    render(<Harness initial="voucher" />);
    radio('상품권').focus();

    press('ArrowDown');

    expect(document.activeElement).toBe(radio('카드'));
  });

  test('Home and End go to the ends', () => {
    render(<Harness initial="transfer" />);
    radio('계좌').focus();

    press('End');
    expect(document.activeElement).toBe(radio('상품권'));

    press('Home');
    expect(document.activeElement).toBe(radio('카드'));
  });

  test('a vertical group leaves ArrowRight to the page', () => {
    render(<Harness />);
    radio('카드').focus();

    const notCancelled = press('ArrowRight');

    expect(notCancelled).toBe(true);
    expect(document.activeElement).toBe(radio('카드'));
  });

  test('the keys the group does use are cancelled', () => {
    render(<Harness />);
    radio('카드').focus();

    expect(press('ArrowDown')).toBe(false);
    expect(press('Home')).toBe(false);
    expect(press('End')).toBe(false);
  });
});

describe('RadioGroup — keyboard, horizontal', () => {
  test('ArrowRight and ArrowLeft walk the group', () => {
    render(<Harness orientation="horizontal" />);
    radio('카드').focus();

    press('ArrowRight');
    expect(document.activeElement).toBe(radio('계좌'));

    press('ArrowLeft');
    expect(document.activeElement).toBe(radio('카드'));
  });

  test('ArrowLeft from the first item wraps to the last', () => {
    render(<Harness orientation="horizontal" />);
    radio('카드').focus();

    press('ArrowLeft');

    expect(document.activeElement).toBe(radio('상품권'));
  });

  test('a horizontal group leaves ArrowDown to the page', () => {
    render(<Harness orientation="horizontal" />);
    radio('카드').focus();

    const notCancelled = press('ArrowDown');

    expect(notCancelled).toBe(true);
    expect(document.activeElement).toBe(radio('카드'));
  });
});

describe('RadioGroup — an arrow checks as it moves', () => {
  test('moving focus checks the item it lands on', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    radio('카드').focus();

    press('ArrowDown');

    expect(onChange).toHaveBeenCalledWith('transfer');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(checks()).toEqual(['false', 'true', 'false']);
    expect(document.activeElement).toBe(radio('계좌'));
  });

  test('arrowing into a group that had nothing checked checks the item it lands on', () => {
    const onChange = jest.fn();
    render(<Harness initial={null} onChange={onChange} />);
    radio('카드').focus();

    press('ArrowDown');

    expect(onChange).toHaveBeenCalledWith('transfer');
    expect(checks()).toEqual(['false', 'true', 'false']);
  });

  test('wrapping checks too', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    radio('카드').focus();

    press('ArrowUp');

    expect(onChange).toHaveBeenCalledWith('voucher');
    expect(checks()).toEqual(['false', 'false', 'true']);
  });
});

describe('RadioGroup — Space checks the focused item', () => {
  test('Space checks and is cancelled, so the browser click cannot fire a second time', () => {
    const onChange = jest.fn();
    render(<Harness initial={null} onChange={onChange} />);
    radio('카드').focus();

    const cancelled = press(' ');

    expect(cancelled).toBe(false);
    expect(onChange).toHaveBeenCalledWith('card');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(checks()).toEqual(['true', 'false', 'false']);
  });

  test('Space on the item that is already checked calls nothing', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    radio('카드').focus();

    press(' ');

    expect(onChange).not.toHaveBeenCalled();
  });

  test('Enter is left to the native click path and is not cancelled', () => {
    render(<Harness />);
    radio('카드').focus();

    expect(press('Enter')).toBe(true);
  });
});

describe('RadioGroup — a disabled item is skipped, never checked', () => {
  test('an arrow key steps over it', () => {
    render(<Harness disabledValue="transfer" />);
    radio('카드').focus();

    press('ArrowDown');

    expect(document.activeElement).toBe(radio('상품권'));
    expect(checks()).toEqual(['false', 'false', 'true']);
  });

  test('Home and End land on the first and last item that can take it', () => {
    render(<Harness disabledValue="voucher" initial="transfer" />);
    radio('계좌').focus();

    press('End');

    expect(document.activeElement).toBe(radio('계좌'));
  });

  test('clicking it checks nothing', () => {
    const onChange = jest.fn();
    render(<Harness disabledValue="transfer" onChange={onChange} />);

    fireEvent.click(radio('계좌'));

    expect(onChange).not.toHaveBeenCalled();
    expect(checks()).toEqual(['true', 'false', 'false']);
  });

  test('Space on it checks nothing', () => {
    const onChange = jest.fn();
    render(<Harness disabledValue="transfer" onChange={onChange} />);
    radio('계좌').focus();

    press(' ');

    expect(onChange).not.toHaveBeenCalled();
  });

  test('a group where every item is disabled moves nothing', () => {
    render(
      <RadioGroup aria-label="x" value="a" onChange={() => {}}>
        <RadioGroup.Item value="a" disabled>
          A
        </RadioGroup.Item>
        <RadioGroup.Item value="b" disabled>
          B
        </RadioGroup.Item>
      </RadioGroup>,
    );
    radio('A').focus();

    press('ArrowDown');

    expect(document.activeElement).toBe(radio('A'));
  });
});

describe('RadioGroup — onChange only fires on a change', () => {
  test('clicking the item that is already checked calls nothing', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);

    fireEvent.click(radio('카드'));

    expect(onChange).not.toHaveBeenCalled();
    expect(checks()).toEqual(['true', 'false', 'false']);
  });

  test('clicking checks and moves the tab stop with it', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);

    fireEvent.click(radio('상품권'));

    expect(onChange).toHaveBeenCalledWith('voucher');
    expect(checks()).toEqual(['false', 'false', 'true']);
    expect(tabStops()).toEqual(['-1', '-1', '0']);
  });
});

describe('RadioGroup — caller props compose with internal behaviour', () => {
  test('a caller onClick on Item runs AND the item is still checked', () => {
    const seen: string[] = [];
    render(
      <RadioGroup aria-label="x" value="a" onChange={() => seen.push('내부')}>
        <RadioGroup.Item value="a">A</RadioGroup.Item>
        <RadioGroup.Item value="b" onClick={() => seen.push('호출자')}>
          B
        </RadioGroup.Item>
      </RadioGroup>,
    );

    fireEvent.click(radio('B'));

    expect(seen).toEqual(['내부', '호출자']);
  });

  test('a caller onKeyDown on the group runs AND the arrow still moves focus', () => {
    const seen: string[] = [];
    render(
      <RadioGroup aria-label="x" value="a" onChange={() => {}} onKeyDown={(e) => seen.push(e.key)}>
        <RadioGroup.Item value="a">A</RadioGroup.Item>
        <RadioGroup.Item value="b">B</RadioGroup.Item>
      </RadioGroup>,
    );
    radio('A').focus();

    press('ArrowDown');

    expect(seen).toEqual(['ArrowDown']);
    expect(document.activeElement).toBe(radio('B'));
  });

  test('a caller className survives on both parts', () => {
    render(
      <RadioGroup aria-label="x" className="그룹" value="a" onChange={() => {}}>
        <RadioGroup.Item value="a" className="항목">
          A
        </RadioGroup.Item>
      </RadioGroup>,
    );

    expect(screen.getByRole('radiogroup')).toHaveClass('그룹');
    expect(radio('A')).toHaveClass('항목');
  });

  test('a caller tabIndex on Item loses, because the group owns the one tab stop', () => {
    render(
      <RadioGroup aria-label="x" value="a" onChange={() => {}}>
        <RadioGroup.Item value="a">A</RadioGroup.Item>
        <RadioGroup.Item value="b" tabIndex={0}>
          B
        </RadioGroup.Item>
      </RadioGroup>,
    );

    expect(tabStops()).toEqual(['0', '-1']);
  });

  test('a key from a caller button inside the group is left alone', () => {
    render(
      <RadioGroup aria-label="x" value="a" onChange={() => {}}>
        <RadioGroup.Item value="a">A</RadioGroup.Item>
        <button type="button">항목 추가</button>
      </RadioGroup>,
    );
    const adder = screen.getByRole('button', { name: '항목 추가' });
    adder.focus();

    const notCancelled = fireEvent.keyDown(adder, { key: ' ' });

    expect(notCancelled).toBe(true);
    expect(document.activeElement).toBe(adder);
  });

  test('a caller button inside the group is not a stop on the arrow path', () => {
    render(
      <RadioGroup aria-label="x" value="a" onChange={() => {}}>
        <RadioGroup.Item value="a">A</RadioGroup.Item>
        <button type="button">항목 추가</button>
        <RadioGroup.Item value="b">B</RadioGroup.Item>
      </RadioGroup>,
    );
    radio('A').focus();

    press('ArrowDown');

    expect(document.activeElement).toBe(radio('B'));
  });
});

describe('RadioGroup — used outside its root', () => {
  test('a bare RadioGroup.Item says where it belongs', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<RadioGroup.Item value="a">A</RadioGroup.Item>)).toThrow(
      'RadioGroup components must be used within <RadioGroup>',
    );

    quiet.mockRestore();
  });
});
