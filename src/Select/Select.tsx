import {
  createContext,
  Dispatch,
  KeyboardEvent as ReactKeyboardEvent,
  SetStateAction,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  SelectOptionProps,
  SelectOptionsProps,
  SelectProps,
  SelectTriggerProps,
} from './Select.type.js';
import { usePortal } from '../hooks/index.js';

/**
 * 열려 있는 동안 등록된 옵션 하나.
 *
 * DOM 노드만 들고 있으면 키보드로 고를 때 어떤 값인지 알 수 없다.
 * 포커스 이동과 확정이 같은 목록을 보도록 값과 disabled를 함께 둔다.
 */
type RegisteredOption = {
  el: HTMLDivElement;
  value: string;
  disabled?: boolean;
};

/**
 * 포커스 대상. -1은 아무것도 가리키지 않는다.
 *
 * 닫혀 있으면 옵션이 mount되기 전이라 마지막 index를 셀 수 없다. ↑로 여는
 * 순간에는 숫자를 만들 수 없으므로 `'last'`로 예약해 두고, 옵션 등록이 끝난
 * 뒤 Options가 실제 index로 바꾼다. 두 번째 상태 변수를 두지 않으려는 선택이다.
 */
type FocusTarget = number | 'last';

const resolveFocus = (target: FocusTarget, count: number): number =>
  target === 'last' ? count - 1 : target;

/**
 * Select 내부 상태 공유용 Context
 */
type SelectContextValue = {
  /** 드롭다운 열림 여부 */
  open: boolean;

  /** 드롭다운 열기/닫기 */
  setOpen: (v: boolean) => void;

  /** 현재 선택된 값들 */
  value: string[];

  /** 값 토글 */
  toggleValue: (v: string) => void;

  /** 다중 선택 여부 */
  multiple: boolean;

  /** Trigger DOM ref */
  triggerRef: React.RefObject<HTMLDivElement | null>;

  /** 등록된 옵션 목록. 순서가 곧 포커스 index다 */
  optionRefs: React.MutableRefObject<RegisteredOption[]>;

  /** 현재 포커스된 옵션 */
  focusedIndex: FocusTarget;

  /** 포커스 대상 설정 */
  setFocusedIndex: Dispatch<SetStateAction<FocusTarget>>;

  /** listbox의 id. 옵션 id와 aria-activedescendant가 여기서 파생된다 */
  listboxId: string;
};

const SelectContext = createContext<SelectContextValue | null>(null);

/**
 * Select Context 접근 훅
 *
 * 내보내지 않는다. 이 Context는 `optionRefs`라는 등록 배열을 담고 있는데, 그
 * 모델은 `Tabs`와 `RadioGroup`이 이미 버린 쪽이다. 두 컴포넌트는 keydown 시점에
 * DOM에서 순서를 읽는다. 사본은 DOM과 어긋나는 때가 있기 때문이다. `Select`도
 * 같은 길을 갈 수 있고, 이 Context가 공개 API면 그 수정 자체가 호환성을 깨는
 * 변경이 된다.
 *
 * 바깥에서 쓸 일이 생기면 Context를 통째로 내주는 대신 필요한 것만 담은 훅을
 * 새로 낸다. 더하는 것은 깨지 않는다.
 *
 * @throws Select 외부에서 사용할 경우 에러
 */
const useSelectContext = () => {
  const ctx = useContext(SelectContext);
  if (!ctx) throw new Error('Select components must be used within <Select>');
  return ctx;
};

/**
 * Select 루트 컨테이너
 *
 * - 상태 관리 담당
 * - Context Provider 역할
 */
const SelectContainer = (props: SelectProps) => {
  const { children } = props;
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<RegisteredOption[]>([]);
  const [focusedIndex, setFocusedIndex] = useState<FocusTarget>(-1);
  const listboxId = useId();

  // 내부는 항상 목록으로 다룬다. 바깥 모양만 multiple이 결정한다.
  const value = useMemo<string[]>(
    () => (props.multiple ? props.value : props.value == null ? [] : [props.value]),
    [props.multiple, props.value],
  );

  const toggleValue = (v: string) => {
    if (!props.multiple) {
      props.onChange(v);
      setOpen(false);
      return;
    }

    props.onChange(
      props.value.includes(v) ? props.value.filter((i) => i !== v) : [...props.value, v],
    );
  };

  return (
    <SelectContext.Provider
      value={{
        open,
        setOpen,
        value,
        toggleValue,
        multiple: props.multiple === true,
        triggerRef,
        optionRefs,
        focusedIndex,
        setFocusedIndex,
        listboxId,
      }}
    >
      {children}
    </SelectContext.Provider>
  );
};

/**
 * Select 트리거 버튼
 *
 * 포커스 주인이다. 열려 있는 동안에도 DOM 포커스는 여기 남고, 어떤 옵션을
 * 가리키는지는 `aria-activedescendant`로 알린다. 키 처리도 전부 여기서 한다.
 * document에 걸면 Select가 열려 있는 동안 페이지 전체의 방향키를 먹는다.
 *
 * role은 `combobox`다. ARIA 1.2에서 `aria-activedescendant`를 붙일 수 있는
 * role은 `composite` 계열·`application`·`group`·`textbox`뿐이라 `button`에는
 * 달 수 없다. 닫힌 컨트롤이 listbox 팝업을 소유하고 활성 항목을 가리키는 이
 * 위젯이 곧 combobox 패턴이다.
 *
 * `combobox`의 이름은 nameFrom=author다. 내용(선택값/placeholder)은 이름이
 * 되지 않으므로 **호출자가 `aria-label`이나 `aria-labelledby`를 줘야 한다.**
 *
 * - 클릭 / Enter / Space 로 열고 닫기
 * - ↓ 로 열며 첫 옵션, ↑ 로 열며 마지막 옵션
 * - 열린 상태에서 ↑ ↓ 이동, Home / End 양 끝, Enter 확정, Escape 닫기
 */
const Trigger = ({ onClick, onKeyDown, ...props }: SelectTriggerProps) => {
  const {
    open,
    setOpen,
    triggerRef,
    focusedIndex,
    setFocusedIndex,
    optionRefs,
    toggleValue,
    listboxId,
  } = useSelectContext();

  // 열리면 트리거로 실제 포커스를 옮긴다. 마우스로 열었을 때도 키보드
  // 맥락이 진짜가 되고, Escape로 닫으면 포커스가 저절로 여기 남는다.
  useEffect(() => {
    if (open) triggerRef.current?.focus();
  }, [open, triggerRef]);

  const openAt = (target: FocusTarget) => {
    setOpen(true);
    setFocusedIndex(target);
  };

  // 열려 있는 동안 focusedIndex는 항상 유효한 index다(여는 쪽이 늘 정해준다).
  const move = (delta: number) => {
    const count = optionRefs.current.length;
    if (!count) return;
    setFocusedIndex((prev) => (resolveFocus(prev, count) + delta + count) % count);
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    switch (e.key) {
      case 'Enter':
      case ' ': {
        e.preventDefault();
        if (!open) {
          openAt(0);
          break;
        }
        const focused = optionRefs.current[resolveFocus(focusedIndex, optionRefs.current.length)];
        if (focused && !focused.disabled) toggleValue(focused.value);
        break;
      }

      case 'ArrowDown':
        e.preventDefault();
        if (open) move(1);
        else openAt(0);
        break;

      case 'ArrowUp':
        e.preventDefault();
        if (open) move(-1);
        else openAt('last');
        break;

      case 'Home':
        if (!open) break;
        e.preventDefault();
        setFocusedIndex(0);
        break;

      // 열려 있으니 옵션은 이미 등록됐다. 'last' 예약 없이 바로 센다.
      case 'End':
        if (!open) break;
        e.preventDefault();
        setFocusedIndex(optionRefs.current.length - 1);
        break;

      case 'Escape':
        if (!open) break;
        e.preventDefault();
        setOpen(false);
        break;

      // Tab은 막지 않는다. 포커스는 나가되 목록은 닫는다.
      case 'Tab':
        setOpen(false);
        break;
    }
  };

  // props를 먼저 펼친다. 뒤에 두면 호출자가 onClick만 넘겨도 여는 동작이 사라진다.
  // tabIndex는 그보다 앞이다. 기본값은 0이지만 호출자가 정하면 호출자가 이긴다.
  return (
    <div
      tabIndex={0}
      {...props}
      ref={triggerRef}
      role="combobox"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-controls={open ? listboxId : undefined}
      aria-activedescendant={
        open && typeof focusedIndex === 'number' && focusedIndex >= 0
          ? `${listboxId}-opt-${focusedIndex}`
          : undefined
      }
      onClick={(e) => {
        if (open) setOpen(false);
        else openAt(0);
        onClick?.(e);
      }}
      onKeyDown={(e) => {
        handleKeyDown(e);
        onKeyDown?.(e);
      }}
    />
  );
};

/**
 * Options 드롭다운 영역
 *
 * 기능:
 * - 외부 클릭 시 닫힘
 * - listbox role과 id 제공 (옵션 id와 aria-activedescendant의 뿌리)
 * - 열고 닫을 때 포커스 모델 정리
 * - portal 렌더링
 *
 * 키 처리는 여기 없다. 포커스를 가진 Trigger가 한다.
 */
const Options = ({
  children,
  direction = 'bottom',
  gap = 4,
  autoFlip = true,
  ...props
}: SelectOptionsProps) => {
  const { open, triggerRef, setOpen, setFocusedIndex, optionRefs, multiple, listboxId } =
    useSelectContext();
  const triggerWidth = triggerRef.current?.getBoundingClientRect().width;

  const { render, floatingRef } = usePortal({
    targetRef: triggerRef,
    visible: open,
    direction,
    gap,
    autoFlip,
  });

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;

      if (triggerRef.current?.contains(target) || floatingRef.current?.contains(target)) {
        return;
      }

      setOpen(false);
    };

    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [open, setOpen, triggerRef, floatingRef]);

  // ↑로 열면 "마지막"을 가리켜야 하는데 그 시점엔 옵션이 아직 등록 전이다.
  // 자식 Option들의 effect가 먼저 돌고 이 effect가 뒤에 도니, 여기서 센다.
  useEffect(() => {
    if (!open) return;
    setFocusedIndex((prev) => resolveFocus(prev, optionRefs.current.length));
  }, [open, setFocusedIndex, optionRefs]);

  // 닫힐 때 등록 목록과 포커스를 비운다. 다시 열리면 Option들이 새로 등록한다.
  useEffect(() => {
    if (open) return;
    optionRefs.current = [];
    setFocusedIndex(-1);
  }, [open, optionRefs, setFocusedIndex]);

  // style은 합친다. 호출자가 width를 직접 지정했을 때만 양보한다.
  const { style, onMouseDown, ...rest } = props;

  return render(
    <div
      {...rest}
      id={listboxId}
      role="listbox"
      aria-multiselectable={multiple || undefined}
      style={{ width: triggerWidth, ...style }}
      onMouseDown={(e) => {
        // 옵션을 눌러도 포커스는 트리거에 남는다. 그러지 않으면 다중 선택에서
        // 마우스로 한 번 고르는 순간 키보드 조작이 끊긴다.
        e.preventDefault();
        onMouseDown?.(e);
      }}
    >
      {children}
    </div>,
  );
};

/**
 * 개별 선택 옵션
 *
 * 기능:
 * - 선택 상태 표시
 * - 포커스 관리
 * - disabled 지원
 */
const Option = ({ value, disabled, children, onClick, ...props }: SelectOptionProps) => {
  const { value: selected, toggleValue, optionRefs, focusedIndex, listboxId } = useSelectContext();
  const isSelected = selected.includes(value);
  const [index, setIndex] = useState<number | null>(null);
  const isFocused = focusedIndex === index;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && index === null) {
      setIndex(optionRefs.current.length);
      optionRefs.current[optionRefs.current.length] = { el: ref.current, value, disabled };
    }
  }, []);

  // 포커스는 트리거가 쥔다. 여기는 data-focused와 id만 내보내고, 어느 옵션을
  // 가리키는지는 트리거의 aria-activedescendant가 말한다.
  return (
    <div
      {...props}
      ref={ref}
      id={index === null ? undefined : `${listboxId}-opt-${index}`}
      role="option"
      aria-selected={isSelected}
      aria-disabled={disabled}
      data-focused={isFocused}
      onClick={(e) => {
        if (!disabled) toggleValue(value);
        onClick?.(e);
      }}
    >
      {children}
    </div>
  );
};

/**
 * Compound Select 컴포넌트
 *
 * - a11y: 트리거는 `role="combobox"`로 탭 순서에 있고 `aria-haspopup`/
 *   `aria-expanded`/`aria-controls`/`aria-activedescendant`를 내보낸다. 목록은
 *   `role="listbox"`, 각 항목은 `role="option"`에 id가 붙어 activedescendant가
 *   가리킬 수 있다. 이름은 호출자 몫이라 `aria-label`을 트리거에 달아야 한다.
 * - 키보드: Enter/Space 열고 닫기, ↓ 로 열며 첫 항목·↑ 로 열며 마지막 항목,
 *   열린 뒤 ↑ ↓ 이동, Home/End 양 끝, Enter 확정, Escape 닫기, Tab 닫기.
 * - 포커스는 열려 있는 동안에도 트리거에 남는다. 마우스로 옵션을 눌러도
 *   마찬가지라 다중 선택에서 클릭과 키보드를 번갈아 쓸 수 있다.
 *
 * 사용 예시:
 *
 * @example
 * <Select value={value} onChange={setValue}>
 *   <Select.Trigger aria-label="과일">열기</Select.Trigger>
 *   <Select.Options>
 *     <Select.Option value="a">A</Select.Option>
 *     <Select.Option value="b">B</Select.Option>
 *   </Select.Options>
 * </Select>
 */
export const Select = Object.assign(SelectContainer, {
  Trigger,
  Options,
  Option,
});
