import {
  createContext,
  Dispatch,
  SetStateAction,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  SelectOptionProps,
  SelectOptionsProps,
  SelectProps,
  SelectTriggerProps,
} from './Select.type';
import { usePortal } from '../hooks';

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

  /** 현재 포커스된 옵션 index */
  focusedIndex: number | null;

  /** 포커스 index 설정 */
  setFocusedIndex: Dispatch<SetStateAction<number>>;
};

const SelectContext = createContext<SelectContextValue | null>(null);

/**
 * Select Context 접근 훅
 *
 * @throws Select 외부에서 사용할 경우 에러
 */
export const useSelectContext = () => {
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
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);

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
      }}
    >
      {children}
    </SelectContext.Provider>
  );
};

/**
 * Select 트리거 버튼
 *
 * - 클릭 시 Options 열림
 * - 최초 포커스를 첫 옵션으로 이동
 */
const Trigger = ({ onClick, ...props }: SelectTriggerProps) => {
  const { open, setOpen, triggerRef, setFocusedIndex } = useSelectContext();

  // props를 먼저 펼친다. 뒤에 두면 호출자가 onClick만 넘겨도 여는 동작이 사라진다.
  return (
    <div
      {...props}
      ref={triggerRef}
      role={'button'}
      aria-expanded={open}
      onClick={(e) => {
        setOpen(!open);
        setFocusedIndex(0);
        onClick?.(e);
      }}
    />
  );
};

/**
 * Options 드롭다운 영역
 *
 * 기능:
 * - 외부 클릭 시 닫힘
 * - ESC 키 닫기
 * - ↑ ↓ 키 포커스 이동
 * - portal 렌더링
 */
const Options = ({ children, ...props }: SelectOptionsProps) => {
  const { open, triggerRef, setOpen, focusedIndex, setFocusedIndex, optionRefs, toggleValue } =
    useSelectContext();
  const triggerWidth = triggerRef.current?.getBoundingClientRect().width;

  const { render, floatingRef } = usePortal({
    targetRef: triggerRef,
    visible: open,
    direction: 'bottom',
    gap: 4,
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

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // 우리가 처리하는 키만 막는다. 전부 막으면 Select가 열려 있는 동안
      // 페이지 전체의 타이핑이 죽는다.
      switch (e.key) {
        case 'Escape':
          e.preventDefault();
          setOpen(false);
          setFocusedIndex(-1);
          break;

        case 'ArrowUp':
          e.preventDefault();
          setFocusedIndex((prev) => (prev - 1 < 0 ? optionRefs.current.length - 1 : prev - 1));
          break;

        case 'ArrowDown':
          e.preventDefault();
          setFocusedIndex((prev) => (prev + 1 >= optionRefs.current.length ? 0 : prev + 1));
          break;

        case 'Enter': {
          e.preventDefault();
          const focused = optionRefs.current[focusedIndex ?? -1];
          if (focused && !focused.disabled) toggleValue(focused.value);
          break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, focusedIndex, setOpen, setFocusedIndex, optionRefs, toggleValue]);

  // 닫힐 때 등록 목록을 비운다. 다시 열리면 Option들이 새로 등록한다.
  useEffect(() => {
    if (!open) optionRefs.current = [];
  }, [open, optionRefs]);

  // style은 합친다. 호출자가 width를 직접 지정했을 때만 양보한다.
  const { style, ...rest } = props;

  return render(
    <div {...rest} style={{ width: triggerWidth, ...style }}>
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
  const { value: selected, toggleValue, optionRefs, focusedIndex } = useSelectContext();
  const isSelected = selected.includes(value);
  const [index, setIndex] = useState<number | null>(null);
  const isFocused = useMemo(() => focusedIndex === index, [focusedIndex, index]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && index === null) {
      setIndex(optionRefs.current.length);
      optionRefs.current[optionRefs.current.length] = { el: ref.current, value, disabled };
    }
  }, []);

  useEffect(() => {
    ref.current?.setAttribute('data-focused', String(focusedIndex === index));
    if (focusedIndex === index) {
      ref.current?.focus();
    }
  }, [focusedIndex, index]);

  return (
    <div
      {...props}
      ref={ref}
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
 * 사용 예시:
 *
 * @example
 * <Select value={value} onChange={setValue}>
 *   <Select.Trigger>열기</Select.Trigger>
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
