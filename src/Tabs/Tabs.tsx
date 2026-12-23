import {
  createContext,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useContext,
  useId,
  useState,
} from 'react';
import {
  TabsActivationMode,
  TabsListProps,
  TabsOrientation,
  TabsPanelProps,
  TabsProps,
  TabsTabProps,
} from './Tabs.type.js';

/**
 * 방향키가 집어 든 탭 하나.
 *
 * DOM에서 바로 읽으므로 `el`이 곧 포커스를 옮길 대상이다.
 */
type TabEntry = { el: HTMLElement; value: string; disabled: boolean };

/** 탭과 패널의 id. 짝은 value로 맺어지므로 양쪽 다 계산으로 나온다. */
const tabId = (baseId: string, value: string) => `${baseId}-tab-${value}`;
const panelId = (baseId: string, value: string) => `${baseId}-panel-${value}`;

/**
 * tablist 안의 탭을 화면에 놓인 순서대로 읽는다.
 *
 * 등록 목록을 따로 들고 있으면 그 사본이 DOM과 어긋나는 때가 생긴다. 탭을
 * 가운데에 끼워 넣거나 disabled를 켜고 끄면 등록은 목록 끝에 다시 붙고,
 * 그때 방향키가 눈에 보이는 순서가 아닌 등록 순서를 따라간다. 순서의 주인은
 * DOM 하나뿐이다.
 *
 * `data-value`가 있는 것만 센다. 호출자가 탭 사이에 둔 자기 버튼이 목록에
 * 끼어들지 않게 하려는 조건이다.
 */
const readTabs = (list: HTMLElement): TabEntry[] =>
  Array.from(list.querySelectorAll<HTMLElement>('[role="tab"][data-value]')).map((el) => ({
    el,
    value: el.dataset.value as string,
    disabled: el.getAttribute('aria-disabled') === 'true',
  }));

/**
 * `from`에서 `delta` 방향으로 처음 만나는 고를 수 있는 탭.
 *
 * 끝에 닿으면 반대쪽 끝으로 넘어간다. 한 바퀴를 다 돌아도 없으면(전부
 * disabled) null이다.
 */
const step = (tabs: TabEntry[], from: number, delta: number): TabEntry | null => {
  const count = tabs.length;
  let index = from;

  for (let i = 0; i < count; i++) {
    index = (index + delta + count) % count;
    if (!tabs[index].disabled) return tabs[index];
  }

  return null;
};

/**
 * Tabs 내부 상태 공유용 Context
 */
type TabsContextValue = {
  /** 선택된 탭의 값 */
  value: string;

  /** 탭을 선택한다. 같은 값이면 onChange까지 가지 않는다 */
  select: (next: string) => void;

  /**
   * tab stop을 쥔 탭의 값. 이 탭만 `tabIndex=0`이고 나머지는 -1이다
   *
   * 저장하지 않고 매번 계산한다. 선택된 값과 따로 보관하면 둘을 맞추는 일이
   * 생기고, 어긋나는 순간 Tab 키가 목록 안의 엉뚱한 자리로 들어간다.
   */
  tabStop: string;

  /** 포커스가 가리키는 탭을 바꾼다. null은 선택된 탭으로 되돌린다 */
  setFocusedValue: (value: string | null) => void;

  /** 목록 방향. 어느 방향키를 받을지가 여기서 갈린다 */
  orientation: TabsOrientation;

  /** 포커스 이동이 선택까지 바꾸는지 */
  activationMode: TabsActivationMode;

  /** 탭과 패널 id의 뿌리 */
  baseId: string;
};

const TabsContext = createContext<TabsContextValue | null>(null);

/**
 * Tabs Context 접근 훅
 *
 * @throws Tabs 외부에서 사용할 경우 에러
 */
const useTabsContext = () => {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('Tabs components must be used within <Tabs>');
  return ctx;
};

/**
 * Tabs 루트 컨테이너
 *
 * - 상태 관리 담당
 * - Context Provider 역할
 *
 * 엘리먼트를 만들지 않는다. 탭 목록과 패널을 어떻게 배치할지는 호출자 몫이다.
 */
const TabsContainer = ({
  value,
  onChange,
  orientation = 'horizontal',
  activationMode = 'automatic',
  children,
}: TabsProps) => {
  const baseId = useId();

  // 목록에 들어오기 전에는 null이고, 그동안 tab stop은 선택된 탭이다. 목록을
  // 벗어나면 다시 null이 되므로 Tab 키는 언제나 선택된 탭으로 돌아온다.
  const [focusedValue, setFocusedValue] = useState<string | null>(null);

  // 포커스가 머무는 자리를 여기서 함께 옮긴다. 마우스로 고른 탭에서 방향키를
  // 이어 누르면 그 탭이 출발점이어야 한다.
  const select = (next: string) => {
    setFocusedValue(next);
    if (next !== value) onChange(next);
  };

  return (
    <TabsContext.Provider
      value={{
        value,
        select,
        tabStop: focusedValue ?? value,
        setFocusedValue,
        orientation,
        activationMode,
        baseId,
      }}
    >
      {children}
    </TabsContext.Provider>
  );
};

/**
 * 탭 목록
 *
 * 키보드 처리를 전부 맡는다. 포커스는 탭 하나하나가 실제로 가져가지만, 키는
 * 거기서 올라오므로 핸들러는 하나면 된다.
 *
 * `role="tablist"`에는 내용으로 붙는 이름이 없다. **호출자가 `aria-label`이나
 * `aria-labelledby`를 줘야 한다.**
 */
const List = ({ children, onKeyDown, onBlur, ...props }: TabsListProps) => {
  const { select, setFocusedValue, orientation, activationMode } = useTabsContext();

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    // 탭에서 올라온 키만 가져간다. 호출자가 목록 안에 둔 버튼이 Space를 잃으면
    // 그 버튼은 키보드로 누를 수 없게 된다.
    const origin = (e.target as HTMLElement).closest<HTMLElement>('[role="tab"][data-value]');
    if (!origin) return;

    if (e.key === 'Enter' || e.key === ' ') {
      // 네이티브 button은 Enter와 Space를 click으로 바꾼다. 막지 않으면 같은
      // 탭이 두 경로로 확정되고, Space는 페이지까지 스크롤한다.
      e.preventDefault();
      if (origin.getAttribute('aria-disabled') !== 'true') select(origin.dataset.value as string);
      return;
    }

    const vertical = orientation === 'vertical';
    const tabs = readTabs(e.currentTarget);
    const current = tabs.findIndex((tab) => tab.el === origin);

    let target: TabEntry | null = null;
    if (e.key === (vertical ? 'ArrowDown' : 'ArrowRight')) target = step(tabs, current, 1);
    else if (e.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) target = step(tabs, current, -1);
    else if (e.key === 'Home') target = step(tabs, -1, 1);
    else if (e.key === 'End') target = step(tabs, 0, -1);
    else return;

    // 가로 목록에서 ↑↓는, 세로 목록에서 ←→는 그대로 흘려보낸다. 목록이 쓰지
    // 않는 방향키까지 막으면 탭 안에서 페이지를 스크롤할 수 없다.
    e.preventDefault();
    if (!target) return;

    setFocusedValue(target.value);
    target.el.focus();
    if (activationMode === 'automatic') select(target.value);
  };

  return (
    <div
      {...props}
      role="tablist"
      aria-orientation={orientation}
      onKeyDown={(e) => {
        handleKeyDown(e);
        onKeyDown?.(e);
      }}
      onBlur={(e: ReactFocusEvent<HTMLDivElement>) => {
        // 탭끼리 옮겨 다니는 것은 나가는 것이 아니다. 목록 밖으로 나갈 때만
        // tab stop을 선택된 탭에 돌려준다.
        if (!e.currentTarget.contains(e.relatedTarget)) setFocusedValue(null);
        onBlur?.(e);
      }}
    >
      {children}
    </div>
  );
};

/**
 * 개별 탭
 *
 * 네이티브 `<button>`이다. 포커스와 클릭을 브라우저가 맡으므로 여기서는 어느
 * 탭이 tab stop인지만 정한다.
 *
 * `disabled`는 `aria-disabled`가 된다. 네이티브 속성을 쓰면 탭이 포커스를 받지
 * 못해, 스크린 리더 사용자가 목록을 훑다가 그 탭이 있다는 사실 자체를 모른다.
 * 대신 클릭과 Enter를 여기서 막는다.
 */
const Tab = ({ value, disabled, children, onClick, ...props }: TabsTabProps) => {
  const { value: selected, tabStop, select, baseId } = useTabsContext();
  const isSelected = value === selected;

  // tabIndex는 호출자에게 양보하지 않는다. 목록 전체에서 0은 하나뿐이어야
  // 하고, 그 하나를 고르는 것이 이 컴포넌트가 하는 일이다.
  //
  // 선택되지 않은 패널은 mount되지 않으므로 aria-controls도 선택된 탭에만
  // 붙는다. 없는 id를 가리키는 관계를 남기지 않으려는 것이다.
  return (
    <button
      {...props}
      type="button"
      id={tabId(baseId, value)}
      role="tab"
      data-value={value}
      aria-selected={isSelected}
      aria-controls={isSelected ? panelId(baseId, value) : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={tabStop === value ? 0 : -1}
      onClick={(e) => {
        if (!disabled) select(value);
        onClick?.(e);
      }}
    >
      {children}
    </button>
  );
};

/**
 * 탭 패널
 *
 * 선택된 패널만 그린다. 나머지는 mount되지 않으므로 그 안의 state는 탭을
 * 옮길 때 사라진다. 유지해야 하는 값은 호출자가 Tabs 바깥에 둔다.
 *
 * `tabIndex`는 0이다. 안에 포커스 받을 것이 하나도 없는 패널도 키보드로 읽을
 * 수 있어야 해서다. 안에 입력란이나 버튼이 있다면 호출자가 `tabIndex={-1}`로
 * 덮어 탭 순서에서 뺄 수 있다.
 */
const Panel = ({ value, children, ...props }: TabsPanelProps) => {
  const { value: selected, baseId } = useTabsContext();

  if (value !== selected) return null;

  return (
    <div
      tabIndex={0}
      {...props}
      id={panelId(baseId, value)}
      role="tabpanel"
      aria-labelledby={tabId(baseId, value)}
    >
      {children}
    </div>
  );
};

/**
 * Compound Tabs 컴포넌트
 *
 * - a11y: 목록은 `role="tablist"`에 `aria-orientation`, 탭은 `role="tab"`에
 *   `aria-selected`와 `aria-controls`, 패널은 `role="tabpanel"`에
 *   `aria-labelledby`가 붙는다. 목록의 이름은 호출자 몫이라 `Tabs.List`에
 *   `aria-label`을 달아야 한다.
 * - 포커스: roving tabindex다. 목록에서 `tabIndex=0`인 탭은 언제나 하나이고,
 *   방향키는 실제 DOM 포커스를 옮긴다. 목록을 벗어나면 그 하나가 선택된 탭으로
 *   돌아오므로, Tab 키로 다시 들어오면 지금 보고 있는 패널의 탭에 선다.
 * - 키보드: 가로 목록은 ←→, 세로 목록은 ↑↓로 이동하고 양 끝에서 넘어간다.
 *   Home/End는 처음과 끝, Enter/Space는 지금 포커스된 탭을 선택한다.
 *   `aria-disabled`인 탭은 건너뛰고 고를 수도 없다.
 * - 패널은 선택된 것 하나만 mount된다. `activationMode="manual"`은 방향키로
 *   훑는 동안 패널을 바꾸지 않으므로, 패널이 무거울 때 그 비용을 미룬다.
 *
 * 사용 예시:
 *
 * @example
 * <Tabs value={tab} onChange={setTab}>
 *   <Tabs.List aria-label="설정">
 *     <Tabs.Tab value="general">일반</Tabs.Tab>
 *     <Tabs.Tab value="account" disabled>계정</Tabs.Tab>
 *   </Tabs.List>
 *   <Tabs.Panel value="general">일반 설정</Tabs.Panel>
 *   <Tabs.Panel value="account">계정 설정</Tabs.Panel>
 * </Tabs>
 */
export const Tabs = Object.assign(TabsContainer, {
  List,
  Tab,
  Panel,
});
