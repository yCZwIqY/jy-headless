/**
 * Characterization pin for Tabs.
 *
 * Tabs follows the APG tablist pattern: roving tabindex, real DOM focus on the
 * tab, and exactly one tab stop in the list. Everything asserted here is what a
 * caller or an assistive technology can see — a role, an aria attribute, which
 * element holds focus, what `onChange` received. Nothing reaches into the
 * context or the component's state.
 *
 * The pin that will hurt to change: an unselected panel UNMOUNTS. That is what
 * makes `activationMode="manual"` worth having, and it is why `aria-controls`
 * only appears on the selected tab.
 */
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Tabs } from '../../src/Tabs';
import type { TabsActivationMode, TabsOrientation } from '../../src/Tabs';

type HarnessProps = {
  orientation?: TabsOrientation;
  activationMode?: TabsActivationMode;
  initial?: string;
  disabledValue?: string;
  onChange?: (value: string) => void;
};

/** 일반 · 계정 · 결제 세 탭. 가운데 탭만 disabled로 바꿀 수 있다. */
function Harness({ orientation, activationMode, initial = 'general', ...props }: HarnessProps) {
  const [value, setValue] = useState(initial);

  return (
    <>
      <button type="button">바깥</button>
      <Tabs
        value={value}
        orientation={orientation}
        activationMode={activationMode}
        onChange={(next) => {
          props.onChange?.(next);
          setValue(next);
        }}
      >
        <Tabs.List aria-label="설정">
          <Tabs.Tab value="general" disabled={props.disabledValue === 'general'}>
            일반
          </Tabs.Tab>
          <Tabs.Tab value="account" disabled={props.disabledValue === 'account'}>
            계정
          </Tabs.Tab>
          <Tabs.Tab value="billing" disabled={props.disabledValue === 'billing'}>
            결제
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="general">일반 내용</Tabs.Panel>
        <Tabs.Panel value="account">계정 내용</Tabs.Panel>
        <Tabs.Panel value="billing">결제 내용</Tabs.Panel>
      </Tabs>
    </>
  );
}

const tabs = () => screen.getAllByRole('tab');
const tab = (name: string) => screen.getByRole('tab', { name });
const tabStops = () => tabs().map((t) => t.getAttribute('tabindex'));
const outside = () => screen.getByRole('button', { name: '바깥' });

/** 키는 지금 포커스를 가진 탭에서 올라온다. */
const press = (key: string) => fireEvent.keyDown(document.activeElement as HTMLElement, { key });

describe('Tabs — roles and names', () => {
  test('the list is a tablist that says which way it runs', () => {
    render(<Harness />);

    const list = screen.getByRole('tablist', { name: '설정' });
    expect(list).toHaveAttribute('aria-orientation', 'horizontal');
    for (const t of tabs()) expect(list.contains(t)).toBe(true);
  });

  test('a vertical list says so', () => {
    render(<Harness orientation="vertical" />);

    expect(screen.getByRole('tablist')).toHaveAttribute('aria-orientation', 'vertical');
  });

  test('aria-selected marks the chosen tab alone', () => {
    render(<Harness />);

    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
  });

  test('the selected tab controls the panel, and the panel names it back', () => {
    render(<Harness />);

    const panel = screen.getByRole('tabpanel');
    expect(tab('일반')).toHaveAttribute('aria-controls', panel.id);
    expect(panel).toHaveAttribute('aria-labelledby', tab('일반').id);
  });

  test('an unselected tab controls nothing, because its panel is not there', () => {
    render(<Harness />);

    expect(tab('계정')).not.toHaveAttribute('aria-controls');
  });

  test('the panel is reachable by keyboard even with nothing focusable inside', () => {
    render(<Harness />);

    expect(screen.getByRole('tabpanel')).toHaveAttribute('tabindex', '0');
  });

  test('a caller tabIndex on the panel wins', () => {
    render(
      <Tabs value="a" onChange={() => {}}>
        <Tabs.List aria-label="x">
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a" tabIndex={-1}>
          <input aria-label="안쪽" />
        </Tabs.Panel>
      </Tabs>,
    );

    expect(screen.getByRole('tabpanel')).toHaveAttribute('tabindex', '-1');
  });

  test('a disabled tab says so in ARIA and keeps its native focusability', () => {
    render(<Harness disabledValue="account" />);

    expect(tab('계정')).toHaveAttribute('aria-disabled', 'true');
    expect(tab('계정')).not.toBeDisabled();
    expect(tab('일반')).not.toHaveAttribute('aria-disabled');
  });
});

describe('Tabs — only the selected panel exists', () => {
  test('the unselected panels are not in the document', () => {
    render(<Harness />);

    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
    expect(screen.getByText('일반 내용')).toBeInTheDocument();
    expect(screen.queryByText('계정 내용')).not.toBeInTheDocument();
  });

  test('switching tabs unmounts the old panel rather than hiding it', () => {
    render(<Harness />);

    fireEvent.click(tab('계정'));

    expect(screen.queryByText('일반 내용')).not.toBeInTheDocument();
    expect(screen.getByText('계정 내용')).toBeInTheDocument();
  });
});

describe('Tabs — the tab stop roves', () => {
  test('only the selected tab is in the tab order at rest', () => {
    render(<Harness />);

    expect(tabStops()).toEqual(['0', '-1', '-1']);
  });

  test('an arrow key moves real DOM focus, not just an attribute', () => {
    render(<Harness />);
    tab('일반').focus();

    press('ArrowRight');

    expect(document.activeElement).toBe(tab('계정'));
    expect(tabStops()).toEqual(['-1', '0', '-1']);
  });

  test('the tab stop returns to the selected tab when focus leaves the list', () => {
    render(<Harness activationMode="manual" />);
    tab('일반').focus();
    press('ArrowRight');
    expect(tabStops()).toEqual(['-1', '0', '-1']);

    // 포커스가 목록 밖으로 나가면 컴포넌트가 상태를 바꾼다. fireEvent와 달리
    // 직접 부른 focus()는 act 안에 들어 있지 않아 그 렌더가 밀린다.
    act(() => outside().focus());

    expect(tabStops()).toEqual(['0', '-1', '-1']);
    expect(document.activeElement).toBe(outside());
  });

  test('moving between tabs does not count as leaving the list', () => {
    render(<Harness activationMode="manual" />);
    tab('일반').focus();

    press('ArrowRight');
    press('ArrowRight');

    expect(document.activeElement).toBe(tab('결제'));
    expect(tabStops()).toEqual(['-1', '-1', '0']);
  });
});

describe('Tabs — keyboard, horizontal', () => {
  test('ArrowRight and ArrowLeft walk the list', () => {
    render(<Harness />);
    tab('일반').focus();

    press('ArrowRight');
    expect(document.activeElement).toBe(tab('계정'));

    press('ArrowLeft');
    expect(document.activeElement).toBe(tab('일반'));
  });

  test('ArrowLeft from the first tab wraps to the last', () => {
    render(<Harness />);
    tab('일반').focus();

    press('ArrowLeft');

    expect(document.activeElement).toBe(tab('결제'));
  });

  test('ArrowRight from the last tab wraps to the first', () => {
    render(<Harness initial="billing" />);
    tab('결제').focus();

    press('ArrowRight');

    expect(document.activeElement).toBe(tab('일반'));
  });

  test('Home and End go to the ends', () => {
    render(<Harness initial="account" />);
    tab('계정').focus();

    press('End');
    expect(document.activeElement).toBe(tab('결제'));

    press('Home');
    expect(document.activeElement).toBe(tab('일반'));
  });

  test('a horizontal list leaves ArrowDown to the page', () => {
    render(<Harness />);
    tab('일반').focus();

    const notCancelled = press('ArrowDown');

    expect(notCancelled).toBe(true);
    expect(document.activeElement).toBe(tab('일반'));
  });

  test('the keys the list does use are cancelled', () => {
    render(<Harness />);
    tab('일반').focus();

    expect(press('ArrowRight')).toBe(false);
    expect(press('Home')).toBe(false);
    expect(press('End')).toBe(false);
  });
});

describe('Tabs — keyboard, vertical', () => {
  test('ArrowDown and ArrowUp walk the list', () => {
    render(<Harness orientation="vertical" />);
    tab('일반').focus();

    press('ArrowDown');
    expect(document.activeElement).toBe(tab('계정'));

    press('ArrowUp');
    expect(document.activeElement).toBe(tab('일반'));
  });

  test('ArrowUp from the first tab wraps to the last', () => {
    render(<Harness orientation="vertical" />);
    tab('일반').focus();

    press('ArrowUp');

    expect(document.activeElement).toBe(tab('결제'));
  });

  test('a vertical list leaves ArrowRight to the page', () => {
    render(<Harness orientation="vertical" />);
    tab('일반').focus();

    const notCancelled = press('ArrowRight');

    expect(notCancelled).toBe(true);
    expect(document.activeElement).toBe(tab('일반'));
  });
});

describe('Tabs — a disabled tab is skipped, never selected', () => {
  test('an arrow key steps over it', () => {
    render(<Harness disabledValue="account" />);
    tab('일반').focus();

    press('ArrowRight');

    expect(document.activeElement).toBe(tab('결제'));
  });

  test('Home and End land on the first and last tab that can take it', () => {
    render(<Harness disabledValue="billing" initial="account" />);
    tab('계정').focus();

    press('End');

    expect(document.activeElement).toBe(tab('계정'));
  });

  test('clicking it chooses nothing', () => {
    const onChange = jest.fn();
    render(<Harness disabledValue="account" onChange={onChange} />);

    fireEvent.click(tab('계정'));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('일반 내용')).toBeInTheDocument();
  });

  test('Enter on it chooses nothing', () => {
    const onChange = jest.fn();
    render(<Harness disabledValue="account" onChange={onChange} />);
    tab('계정').focus();

    press('Enter');

    expect(onChange).not.toHaveBeenCalled();
  });

  test('a list where every tab is disabled moves nothing', () => {
    render(
      <Tabs value="a" onChange={() => {}}>
        <Tabs.List aria-label="x">
          <Tabs.Tab value="a" disabled>
            A
          </Tabs.Tab>
          <Tabs.Tab value="b" disabled>
            B
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">A 내용</Tabs.Panel>
      </Tabs>,
    );
    tab('A').focus();

    press('ArrowRight');

    expect(document.activeElement).toBe(tab('A'));
  });
});

describe('Tabs — automatic activation', () => {
  test('moving focus selects as it goes', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    tab('일반').focus();

    press('ArrowRight');

    expect(onChange).toHaveBeenCalledWith('account');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByText('계정 내용')).toBeInTheDocument();
    expect(document.activeElement).toBe(tab('계정'));
  });

  test('the default is automatic', () => {
    render(<Harness />);
    tab('일반').focus();

    press('ArrowRight');

    expect(tab('계정')).toHaveAttribute('aria-selected', 'true');
  });
});

describe('Tabs — manual activation', () => {
  test('moving focus leaves the selection alone', () => {
    const onChange = jest.fn();
    render(<Harness activationMode="manual" onChange={onChange} />);
    tab('일반').focus();

    press('ArrowRight');

    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(tab('계정'));
    expect(screen.getByText('일반 내용')).toBeInTheDocument();
  });

  test('Enter commits the focused tab', () => {
    const onChange = jest.fn();
    render(<Harness activationMode="manual" onChange={onChange} />);
    tab('일반').focus();
    press('ArrowRight');

    press('Enter');

    expect(onChange).toHaveBeenCalledWith('account');
    expect(screen.getByText('계정 내용')).toBeInTheDocument();
  });

  test('Space commits the focused tab', () => {
    const onChange = jest.fn();
    render(<Harness activationMode="manual" onChange={onChange} />);
    tab('일반').focus();
    press('ArrowRight');

    const cancelled = press(' ');

    expect(cancelled).toBe(false);
    expect(onChange).toHaveBeenCalledWith('account');
  });

  test('clicking still selects without waiting for Enter', () => {
    const onChange = jest.fn();
    render(<Harness activationMode="manual" onChange={onChange} />);

    fireEvent.click(tab('결제'));

    expect(onChange).toHaveBeenCalledWith('billing');
    expect(screen.getByText('결제 내용')).toBeInTheDocument();
  });
});

describe('Tabs — onChange only fires on a change', () => {
  test('clicking the tab that is already selected calls nothing', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);

    fireEvent.click(tab('일반'));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('일반 내용')).toBeInTheDocument();
  });

  test('Enter on the selected tab calls nothing', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    tab('일반').focus();

    press('Enter');

    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('Tabs — caller props compose with internal behaviour', () => {
  test('a caller onClick on Tab runs AND the tab is still chosen', () => {
    const seen: string[] = [];
    render(
      <Tabs value="a" onChange={() => seen.push('내부')}>
        <Tabs.List aria-label="x">
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Tab value="b" onClick={() => seen.push('호출자')}>
            B
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a">A 내용</Tabs.Panel>
      </Tabs>,
    );

    fireEvent.click(tab('B'));

    expect(seen).toEqual(['내부', '호출자']);
  });

  test('a caller onKeyDown on List runs AND the arrow still moves focus', () => {
    const seen: string[] = [];
    render(
      <Tabs value="general" onChange={() => {}}>
        <Tabs.List aria-label="x" onKeyDown={(e) => seen.push(e.key)}>
          <Tabs.Tab value="general">일반</Tabs.Tab>
          <Tabs.Tab value="account">계정</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="general">일반 내용</Tabs.Panel>
      </Tabs>,
    );
    tab('일반').focus();

    press('ArrowRight');

    expect(seen).toEqual(['ArrowRight']);
    expect(document.activeElement).toBe(tab('계정'));
  });

  test('a caller className survives on every part', () => {
    render(
      <Tabs value="a" onChange={() => {}}>
        <Tabs.List aria-label="x" className="목록">
          <Tabs.Tab value="a" className="탭">
            A
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="a" className="패널">
          A 내용
        </Tabs.Panel>
      </Tabs>,
    );

    expect(screen.getByRole('tablist')).toHaveClass('목록');
    expect(tab('A')).toHaveClass('탭');
    expect(screen.getByRole('tabpanel')).toHaveClass('패널');
  });

  test('a key from a caller button inside the strip is left alone', () => {
    render(
      <Tabs value="a" onChange={() => {}}>
        <Tabs.List aria-label="x">
          <Tabs.Tab value="a">A</Tabs.Tab>
          <button type="button">탭 추가</button>
        </Tabs.List>
        <Tabs.Panel value="a">A 내용</Tabs.Panel>
      </Tabs>,
    );
    const adder = screen.getByRole('button', { name: '탭 추가' });
    adder.focus();

    const notCancelled = fireEvent.keyDown(adder, { key: ' ' });

    expect(notCancelled).toBe(true);
    expect(document.activeElement).toBe(adder);
  });
});

describe('Tabs — used outside its root', () => {
  test('a bare Tabs.Tab says where it belongs', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Tabs.Tab value="a">A</Tabs.Tab>)).toThrow(
      'Tabs components must be used within <Tabs>',
    );

    quiet.mockRestore();
  });
});
