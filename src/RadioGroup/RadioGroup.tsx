import {
  createContext,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { RadioGroupItemProps, RadioGroupProps } from './RadioGroup.type.js';

/**
 * 방향키가 집어 든 항목 하나.
 *
 * DOM에서 바로 읽으므로 `el`이 곧 포커스를 옮길 대상이다.
 */
type RadioEntry = { el: HTMLElement; value: string; disabled: boolean };

/**
 * 그룹 안의 항목을 화면에 놓인 순서대로 읽는다.
 *
 * 등록 목록을 따로 들고 있으면 그 사본이 DOM과 어긋나는 때가 생긴다. 항목을
 * 가운데에 끼워 넣거나 disabled를 켜고 끄면 등록은 목록 끝에 다시 붙고, 그때
 * 방향키가 눈에 보이는 순서가 아닌 등록 순서를 따라간다. 순서의 주인은 DOM
 * 하나뿐이다.
 *
 * `data-value`가 있는 것만 센다. 호출자가 항목 사이에 둔 자기 버튼이 목록에
 * 끼어들지 않게 하려는 조건이다.
 */
const readRadios = (group: HTMLElement): RadioEntry[] =>
  Array.from(group.querySelectorAll<HTMLElement>('[role="radio"][data-value]')).map((el) => ({
    el,
    value: el.dataset.value as string,
    disabled: el.getAttribute('aria-disabled') === 'true',
  }));

/**
 * `from`에서 `delta` 방향으로 처음 만나는 고를 수 있는 항목.
 *
 * 끝에 닿으면 반대쪽 끝으로 넘어간다. 한 바퀴를 다 돌아도 없으면(전부
 * disabled) null이다.
 */
const step = (radios: RadioEntry[], from: number, delta: number): RadioEntry | null => {
  const count = radios.length;
  let index = from;

  for (let i = 0; i < count; i++) {
    index = (index + delta + count) % count;
    if (!radios[index].disabled) return radios[index];
  }

  return null;
};

/**
 * RadioGroup 내부 상태 공유용 Context
 */
type RadioGroupContextValue = {
  /** 체크된 항목의 값. 아무것도 고르지 않았으면 null */
  value: string | null;

  /** 항목을 체크한다. 같은 값이면 onChange까지 가지 않는다 */
  select: (next: string) => void;

  /**
   * tab stop을 쥔 항목의 값. 이 항목만 `tabIndex=0`이고 나머지는 -1이다
   *
   * 저장하지 않고 매번 계산한다. 체크된 값과 따로 보관하면 둘을 맞추는 일이
   * 생기고, 어긋나는 순간 Tab 키가 그룹 안의 엉뚱한 자리로 들어간다.
   */
  tabStop: string | null;
};

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

/**
 * RadioGroup Context 접근 훅
 *
 * @throws RadioGroup 외부에서 사용할 경우 에러
 */
const useRadioGroupContext = () => {
  const ctx = useContext(RadioGroupContext);
  if (!ctx) throw new Error('RadioGroup components must be used within <RadioGroup>');
  return ctx;
};

/**
 * RadioGroup 루트
 *
 * `role="radiogroup"`인 엘리먼트를 직접 그리고 키보드 처리를 전부 맡는다.
 * 포커스는 항목 하나하나가 실제로 가져가지만, 키는 거기서 올라오므로 핸들러는
 * 하나면 된다.
 *
 * `role="radiogroup"`에는 내용으로 붙는 이름이 없다. **호출자가 `aria-label`이나
 * `aria-labelledby`를 줘야 한다.**
 */
const RadioGroupContainer = ({
  value,
  onChange,
  orientation = 'vertical',
  children,
  onKeyDown,
  onBlur,
  ...props
}: RadioGroupProps) => {
  const groupRef = useRef<HTMLDivElement>(null);

  // 그룹에 들어오기 전에는 null이고, 그동안 tab stop은 체크된 항목이다. 그룹을
  // 벗어나면 다시 null이 되므로 Tab 키는 언제나 체크된 항목으로 돌아온다.
  const [focusedValue, setFocusedValue] = useState<string | null>(null);

  const tabStop = focusedValue ?? value;

  // 아무것도 체크되지 않은 그룹에도 Tab으로 들어올 수 있어야 하고, 그 자리는
  // 첫 번째 고를 수 있는 항목이다. 누가 첫 번째인지는 렌더 중에 알 수 없다.
  // 화면에 놓인 순서는 DOM만 알고, 그 DOM은 이 렌더가 끝나야 생긴다. 그래서
  // 빈 tab stop만 여기서 채우고, 상태는 focusedValue 하나로 둔다.
  //
  // 의존성 배열이 없다. 항목이 나중에 붙거나 disabled가 꺼져서 처음으로 고를
  // 수 있는 항목이 생기는 일은 이 컴포넌트의 props에도 state에도 나타나지
  // 않는다. 채울 것이 없으면 state를 건드리지 않으므로 렌더가 반복되지 않는다.
  useLayoutEffect(() => {
    if (tabStop !== null || !groupRef.current) return;

    const first = readRadios(groupRef.current).find((radio) => !radio.disabled);
    if (first) setFocusedValue(first.value);
  });

  // 포커스가 머무는 자리를 여기서 함께 옮긴다. 마우스로 고른 항목에서 방향키를
  // 이어 누르면 그 항목이 출발점이어야 한다.
  const select = (next: string) => {
    setFocusedValue(next);
    if (next !== value) onChange(next);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    // 항목에서 올라온 키만 가져간다. 호출자가 그룹 안에 둔 버튼이 Space를
    // 잃으면 그 버튼은 키보드로 누를 수 없게 된다.
    const origin = (e.target as HTMLElement).closest<HTMLElement>('[role="radio"][data-value]');
    if (!origin) return;

    if (e.key === ' ') {
      // 네이티브 button은 Space를 click으로 바꾼다. 막지 않으면 keydown과 click
      // 양쪽에서 선택이 일어나고, 아직 value prop이 바뀌기 전이라 onChange가 두
      // 번 불린다.
      e.preventDefault();
      if (origin.getAttribute('aria-disabled') !== 'true') select(origin.dataset.value as string);
      return;
    }

    const vertical = orientation === 'vertical';
    const radios = readRadios(e.currentTarget);
    const current = radios.findIndex((radio) => radio.el === origin);

    let target: RadioEntry | null = null;
    if (e.key === (vertical ? 'ArrowDown' : 'ArrowRight')) target = step(radios, current, 1);
    else if (e.key === (vertical ? 'ArrowUp' : 'ArrowLeft')) target = step(radios, current, -1);
    else if (e.key === 'Home') target = step(radios, -1, 1);
    else if (e.key === 'End') target = step(radios, 0, -1);
    else return;

    // 세로 그룹에서 ←→는, 가로 그룹에서 ↑↓는 그대로 흘려보낸다. 그룹이 쓰지
    // 않는 방향키까지 막으면 항목 안에서 페이지를 스크롤할 수 없다.
    e.preventDefault();
    if (!target) return;

    target.el.focus();

    // 수동 모드가 없다. 라디오 그룹에서 방향키는 포커스와 체크를 함께 옮긴다.
    // 둘을 떼어 놓으면 화살표로 훑는 동안 스크린 리더가 읽는 값과 실제로 제출될
    // 값이 달라진다.
    select(target.value);
  };

  return (
    <RadioGroupContext.Provider value={{ value, select, tabStop }}>
      <div
        {...props}
        ref={groupRef}
        role="radiogroup"
        aria-orientation={orientation}
        onKeyDown={(e) => {
          handleKeyDown(e);
          onKeyDown?.(e);
        }}
        onBlur={(e: ReactFocusEvent<HTMLDivElement>) => {
          // 항목끼리 옮겨 다니는 것은 나가는 것이 아니다. 그룹 밖으로 나갈 때만
          // tab stop을 체크된 항목에 돌려준다. 체크된 것이 없으면 위의 effect가
          // 다시 첫 항목을 집는다.
          if (!e.currentTarget.contains(e.relatedTarget)) setFocusedValue(null);
          onBlur?.(e);
        }}
      >
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
};

/**
 * 개별 라디오
 *
 * 네이티브 `<button>`이다. 포커스와 클릭을 브라우저가 맡으므로 여기서는 어느
 * 항목이 tab stop인지만 정한다. Enter도 브라우저가 click으로 바꿔 주므로 따로
 * 받지 않는다.
 *
 * `disabled`는 `aria-disabled`가 된다. 네이티브 속성을 쓰면 항목이 포커스를
 * 받지 못해, 스크린 리더 사용자가 목록을 훑다가 그 선택지가 있다는 사실 자체를
 * 모른다. 대신 클릭과 Space를 여기서 막는다.
 */
const Item = ({ value, disabled, children, onClick, ...props }: RadioGroupItemProps) => {
  const { value: checked, tabStop, select } = useRadioGroupContext();

  // tabIndex는 호출자에게 양보하지 않는다. 그룹 전체에서 0은 하나뿐이어야
  // 하고, 그 하나를 고르는 것이 이 컴포넌트가 하는 일이다.
  return (
    <button
      {...props}
      type="button"
      role="radio"
      data-value={value}
      aria-checked={value === checked}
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
 * Compound RadioGroup 컴포넌트
 *
 * 여러 선택지 중 하나를 고른다. APG radio group 패턴이다.
 *
 * - a11y: 그룹은 `role="radiogroup"`에 `aria-orientation`, 항목은
 *   `role="radio"`에 `aria-checked`가 붙는다. 그룹의 이름은 호출자 몫이라
 *   `RadioGroup`에 `aria-label`을 달아야 한다.
 * - 포커스: roving tabindex다. 그룹에서 `tabIndex=0`인 항목은 언제나 하나이고,
 *   방향키는 실제 DOM 포커스를 옮긴다. 아무것도 체크되지 않았으면 첫 번째
 *   고를 수 있는 항목이 그 자리를 맡으므로, 빈 그룹에도 Tab으로 들어온다.
 * - 키보드: 세로 그룹은 ↑↓, 가로 그룹은 ←→로 이동하고 양 끝에서 넘어간다.
 *   방향키는 포커스와 체크를 함께 옮긴다. Home/End는 처음과 끝, Space는 지금
 *   포커스된 항목을 체크한다. `aria-disabled`인 항목은 건너뛰고 고를 수도 없다.
 *
 * form과는 이어지지 않는다. 숨은 `<input>`을 그리지 않으므로 `<form>` 안에
 * 두어도 이 값은 제출되지 않는다. 제출이 필요하면 호출자가 같은 값을 들고 있는
 * `<input type="hidden">`을 직접 둔다.
 *
 * 사용 예시:
 *
 * @example
 * <RadioGroup value={plan} onChange={setPlan} aria-label="요금제">
 *   <RadioGroup.Item value="free">무료</RadioGroup.Item>
 *   <RadioGroup.Item value="pro" disabled>프로</RadioGroup.Item>
 * </RadioGroup>
 */
export const RadioGroup = Object.assign(RadioGroupContainer, {
  Item,
});
