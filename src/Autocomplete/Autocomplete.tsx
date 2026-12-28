import React, {
  useCallback,
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import type {
  AutocompleteInputProps,
  AutocompleteItem,
  AutocompleteOptionProps,
  AutocompleteOptionsProps,
  AutocompleteProps,
} from './Autocomplete.type.js';
import { TextInput } from '../Input/index.js';
import { usePortal } from '../hooks/index.js';

/**
 * active 대상. `filtered` 안의 index이고 -1은 아무것도 가리키지 않는다.
 *
 * 닫혀 있는 동안 children 모드의 `Option`은 전부 unmount라 셀 항목이 없다.
 * ↑로 여는 순간에는 마지막 index를 만들 수 없으므로 `'last'`로 예약해 두고,
 * 항목이 등록된 뒤 Root가 실제 index로 바꾼다. 두 번째 상태 변수를 두지
 * 않으려는 선택이고, Select의 `FocusTarget`과 같은 모양이다.
 * ↓로 열 때의 "첫 항목"은 -1이 이미 그 뜻으로 쓰이고 있어 그대로 둔다.
 */
type ActiveTarget = number | 'last';

const resolveActive = (target: ActiveTarget, count: number): number =>
  target === 'last' ? count - 1 : target;

type Ctx = {
  open: boolean;
  setOpen: (v: boolean) => void;

  selectedValue: string | null;
  setSelectedValue: (v: string | null) => void;

  query: string;
  setQuery: (v: string) => void;

  disabled?: boolean;

  inputRef: React.RefObject<HTMLInputElement | null>;

  // a11y ids
  listboxId: string;

  // active is index in "filtered items"
  activeIndex: ActiveTarget;
  setActiveIndex: Dispatch<SetStateAction<ActiveTarget>>;

  // filtered items (virtualization uses this)
  filtered: AutocompleteItem[];

  // for aria-live
  statusText: string;

  // commit selection by filtered index
  commitByIndex: (index: number) => void;

  // close helper
  close: () => void;

  // Options가 items를 Root로 올린다 (items 모드)
  setItems: (items: AutocompleteItem[]) => void;

  // Option이 자기 자신을 Root에 등록한다 (children 모드)
  registerOption: (item: AutocompleteItem) => void;
  unregisterOption: (value: string) => void;
};

const AutocompleteContext = createContext<Ctx | null>(null);
const useAutocomplete = () => {
  const ctx = useContext(AutocompleteContext);
  if (!ctx) throw new Error('Autocomplete components must be used within <Autocomplete>');
  return ctx;
};

const defaultFilter = (item: AutocompleteItem, query: string) =>
  item.label.toLowerCase().includes(query.trim().toLowerCase());

/** 참조가 아니라 내용으로 비교한다. 호출자가 배열을 매 렌더 새로 만들어도 안전하다. */
const sameItems = (a: AutocompleteItem[], b: AutocompleteItem[]) =>
  a.length === b.length &&
  a.every(
    (x, i) => x.value === b[i].value && x.label === b[i].label && x.disabled === b[i].disabled,
  );

/**
 * Root
 */
const AutocompleteContainer = ({
  value,
  onChange,
  inputValue,
  onInputChange,
  disabled,
  filterFn = defaultFilter,
  children,
}: AutocompleteProps) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<ActiveTarget>(-1);

  const inputRef = useRef<HTMLInputElement>(null);

  // controlled/uncontrolled query
  const [internalQuery, setInternalQuery] = useState('');
  const query = inputValue ?? internalQuery;
  const setQuery = (v: string) => {
    onInputChange?.(v);
    if (inputValue === undefined) setInternalQuery(v);
  };

  const listboxId = useId();

  // items는 compound API 때문에 Options가 들고 있지만 filtered와 activeIndex는
  // Root가 가져야 Input의 키보드 처리가 같은 목록을 본다. 그래서 Options가
  // Root로 올려준다. 호출자가 배열을 인라인으로 만들어도 내용이 같으면 상태를
  // 갈지 않는다. 그러지 않으면 렌더 루프가 돈다.
  const [items, setItemsState] = useState<AutocompleteItem[]>([]);
  const setItems = useCallback((next: AutocompleteItem[]) => {
    setItemsState((prev) => (sameItems(prev, next) ? prev : next));
  }, []);

  // children 모드에서는 Option이 자기 자신을 등록한다. 두 모드가 같은
  // items 목록을 채우므로 filtered, activeIndex, aria-live가 한 모델을 본다.
  const registerOption = useCallback((item: AutocompleteItem) => {
    setItemsState((prev) => (prev.some((i) => i.value === item.value) ? prev : [...prev, item]));
  }, []);

  const unregisterOption = useCallback((value: string) => {
    setItemsState((prev) => prev.filter((i) => i.value !== value));
  }, []);

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    return items.filter((it) => filterFn(it, query));
  }, [items, query, filterFn]);

  // 목록이 열린 뒤에 Option들이 등록되므로 여는 시점에는 filtered가 비어
  // 있다. 그래서 -1(첫 항목)과 'last'(마지막 항목)는 예약이고, 항목이 도착한
  // 이 자리에서 실제 index가 된다.
  useEffect(() => {
    if (!open || filtered.length === 0) return;
    setActiveIndex((prev) => {
      const index = resolveActive(prev, filtered.length);
      return index < 0 ? 0 : index;
    });
  }, [open, activeIndex, filtered.length]);

  const close = () => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const commitByIndex = (index: number) => {
    const item = filtered[index];
    if (!item || item.disabled) return;
    onChange(item.value);
    setQuery(item.label);
    close();
  };

  // 밖에서 온 value는 라벨을 한 번 붙여줘야 한다. 그런데 children 모드에서는
  // 목록이 닫힐 때 Option이 전부 unmount 되어 items가 비고, 다시 열 때
  // 처음부터 등록된다. 그래서 "items가 바뀌면 동기화"로 두면 사용자가 지운
  // 입력을 다음 열림이 되돌려 놓는다. 라벨을 아직 못 붙인 value만 들고
  // 있다가, 그 value의 옵션이 도착한 그 한 번만 쓴다.
  const pendingValueRef = useRef<string | null>(value);
  const lastValueRef = useRef<string | null>(value);

  useEffect(() => {
    if (lastValueRef.current !== value) {
      lastValueRef.current = value;
      pendingValueRef.current = value;
    }

    const pending = pendingValueRef.current;
    if (!pending) return;

    const found = items.find((i) => i.value === pending);
    if (!found) return;

    pendingValueRef.current = null;
    setQuery(found.label);
    // setQuery는 매 렌더 새로 만들어진다. deps에 넣으면 렌더마다 돈다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, items]);

  const statusText = useMemo(() => {
    if (!open) return '';
    const n = filtered.length;
    if (n === 0) return 'No results.';
    if (n === 1) return '1 result available.';
    return `${n} results available.`;
  }, [open, filtered.length]);

  return (
    <AutocompleteContext.Provider
      value={{
        open,
        setOpen,
        selectedValue: value,
        setSelectedValue: onChange,
        query,
        setQuery,
        disabled,
        inputRef,
        listboxId,
        activeIndex,
        setActiveIndex,
        filtered,
        statusText,
        commitByIndex,
        close,
        setItems,
        registerOption,
        unregisterOption,
      }}
    >
      {children}
    </AutocompleteContext.Provider>
  );
};

/**
 * Input (Combobox Trigger)
 * - 포커스는 input 유지
 * - aria-activedescendant로 active option을 알려줌
 */
const Input = ({
  onKeyDown,
  onFocus,
  onChange,
  onCompositionStart,
  onCompositionEnd,
  ...props
}: AutocompleteInputProps) => {
  const {
    open,
    setOpen,
    query,
    setQuery,
    disabled,
    listboxId,
    activeIndex,
    setActiveIndex,
    filtered,
    commitByIndex,
    close,
    inputRef,
    statusText,
  } = useAutocomplete();

  // 조합 중에는 방향키와 Enter가 옵션을 고르지 않는다. 한글 조합을 끝내는
  // Enter와 옵션을 확정하는 Enter가 같은 키라서다.
  const composingRef = useRef(false);

  const activeId =
    typeof activeIndex === 'number' && activeIndex >= 0
      ? `${listboxId}-opt-${activeIndex}`
      : undefined;

  const move = (delta: number) => {
    // 닫힌 combobox에서 방향키는 목록을 연다(ARIA combobox 패턴, Select.Trigger와
    // 같다). children 모드는 닫혀 있는 동안 Option이 전부 unmount라 여기서는 셀
    // 항목이 없다. 그러므로 항목 수를 보고 판단하면 안 된다. 목표만 남기고
    // Root가 항목이 등록된 뒤 실제 index로 바꾼다.
    if (!open) {
      setOpen(true);
      setActiveIndex(delta < 0 ? 'last' : -1);
      return;
    }

    if (!filtered.length) return;

    const current = resolveActive(activeIndex, filtered.length);
    setActiveIndex(current < 0 ? 0 : (current + delta + filtered.length) % filtered.length);
  };

  return (
    <>
      <TextInput
        {...props}
        ref={inputRef}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeId}
        disabled={disabled}
        value={query}
        onFocus={(e) => {
          if (!disabled) {
            setOpen(true);
            setActiveIndex(filtered.length ? 0 : -1);
          }
          onFocus?.(e);
        }}
        onChange={(e) => {
          if (disabled) return;
          setQuery(e.target.value);
          setOpen(true);
          setActiveIndex(0);
          onChange?.(e);
        }}
        onCompositionStart={(e) => {
          composingRef.current = true;
          onCompositionStart?.(e);
        }}
        onCompositionEnd={(e) => {
          composingRef.current = false;
          onCompositionEnd?.(e);
        }}
        onKeyDown={(e) => {
          if (disabled) return;

          // 조합 중이면 키를 호출자에게만 넘기고 목록은 건드리지 않는다.
          if (composingRef.current) {
            onKeyDown?.(e);
            return;
          }

          switch (e.key) {
            case 'ArrowDown':
              e.preventDefault();
              move(1);
              break;
            case 'ArrowUp':
              e.preventDefault();
              move(-1);
              break;
            case 'Enter': {
              const index = resolveActive(activeIndex, filtered.length);
              if (open && index >= 0) {
                e.preventDefault();
                commitByIndex(index);
              }
              break;
            }
            case 'Escape':
              e.preventDefault();
              close();
              break;
            // 텍스트 필드에서 Home/End는 먼저 캐럿의 키다. 입력이 비어 캐럿이
            // 갈 곳이 없을 때만 목록이 가져간다. 입력란이 없는 Select는 조건
            // 없이 양 끝으로 간다.
            case 'Home':
            case 'End':
              if (query !== '' || !open || !filtered.length) break;
              e.preventDefault();
              setActiveIndex(e.key === 'Home' ? 0 : filtered.length - 1);
              break;
            case 'Tab':
              close();
              break;
          }

          onKeyDown?.(e);
        }}
      />
      {/* aria-live: 결과 수 안내 */}
      <span
        aria-live="polite"
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
          whiteSpace: 'nowrap',
        }}
      >
        {statusText}
      </span>
    </>
  );
};

/**
 * Options
 * - portal
 * - outside click close
 * - virtualization (items + renderItem provided)
 */
const Options = ({
  items,
  renderItem,
  itemHeight = 36,
  maxVisibleItems = 8,
  overscan = 3,
  direction = 'bottom',
  gap = 4,
  autoFlip = true,
  children,
  ...props
}: AutocompleteOptionsProps) => {
  const {
    open,
    setOpen,
    close,
    inputRef,
    listboxId,
    filtered,
    activeIndex,
    setActiveIndex,
    commitByIndex,
    selectedValue,
    setItems,
  } = useAutocomplete();

  // items 주입(가상화 모드)
  useEffect(() => {
    if (items) setItems(items);
  }, [items, setItems]);

  const triggerWidth = inputRef.current?.getBoundingClientRect().width;

  const { render, floatingRef } = usePortal({
    targetRef: inputRef,
    visible: open,
    direction,
    gap,
    autoFlip,
  });

  // outside click
  useEffect(() => {
    if (!open) return;

    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (inputRef.current?.contains(t) || floatingRef.current?.contains(t)) return;
      close();
    };

    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, close, inputRef, floatingRef]);

  // scroll container ref for virtualization
  const scrollRef = useRef<HTMLDivElement>(null);

  // active option이 항상 보이게 스크롤 보정
  useEffect(() => {
    if (!open) return;
    if (!scrollRef.current) return;
    // 아직 예약('last')이면 가리킬 행이 없다. Root가 index로 바꾸면 다시 돈다.
    if (typeof activeIndex !== 'number' || activeIndex < 0) return;

    const top = activeIndex * itemHeight;
    const bottom = top + itemHeight;

    const viewTop = scrollRef.current.scrollTop;
    const viewBottom = viewTop + scrollRef.current.clientHeight;

    if (top < viewTop) scrollRef.current.scrollTop = top;
    else if (bottom > viewBottom)
      scrollRef.current.scrollTop = bottom - scrollRef.current.clientHeight;
  }, [open, activeIndex, itemHeight]);

  // virtualization range
  const total = filtered.length;
  const viewportCount = Math.min(maxVisibleItems, Math.max(1, total));
  const viewportHeight = viewportCount * itemHeight;

  const [scrollTop, setScrollTop] = useState(0);
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(total, Math.ceil((scrollTop + viewportHeight) / itemHeight) + overscan);

  const visible = filtered.slice(startIndex, endIndex);

  // style은 합친다. 호출자가 width를 직접 지정했을 때만 양보한다.
  const { style, ...rest } = props;

  return render(
    <div {...rest} style={{ width: triggerWidth, ...style }}>
      {/* 가상화 모드 */}
      {items && renderItem ? (
        <div
          id={listboxId}
          role="listbox"
          ref={scrollRef}
          style={{ maxHeight: viewportHeight, overflow: 'auto', position: 'relative' }}
          onScroll={(e) => setScrollTop((e.target as HTMLDivElement).scrollTop)}
        >
          <div style={{ height: total * itemHeight, position: 'relative' }}>
            {visible.map((item, i) => {
              const index = startIndex + i; // filtered index
              const isActive = index === activeIndex;
              const isSelected = item.value === selectedValue;

              return (
                <div
                  key={item.value}
                  id={`${listboxId}-opt-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={item.disabled}
                  data-active={isActive}
                  tabIndex={-1}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(e) => {
                    // 클릭 시 input blur 방지(중요)
                    e.preventDefault();
                  }}
                  onClick={() => commitByIndex(index)}
                  style={{
                    position: 'absolute',
                    top: index * itemHeight,
                    left: 0,
                    right: 0,
                    height: itemHeight,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {renderItem(item)}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* children 모드(비가상화) */
        <div id={listboxId} role="listbox">
          {children}
        </div>
      )}
    </div>,
  );
};

/**
 * Option (children 모드 전용 / small list)
 * - a11y option role/ids만 최소 보장
 * - 가상화는 여기엔 적용하지 않음
 */
const Option = ({
  value,
  label,
  disabled,
  children,
  onClick,
  onMouseEnter,
  onMouseDown,
  ...props
}: AutocompleteOptionProps) => {
  const {
    listboxId,
    filtered,
    selectedValue,
    activeIndex,
    setActiveIndex,
    commitByIndex,
    registerOption,
    unregisterOption,
  } = useAutocomplete();

  // 자기 자신을 Root에 등록한다. 필터링과 index는 Root가 결정한다.
  useEffect(() => {
    registerOption({ value, label, disabled });
    return () => unregisterOption(value);
  }, [value, label, disabled, registerOption, unregisterOption]);

  const index = filtered.findIndex((item) => item.value === value);

  // 필터에 걸러졌으면 그리지 않는다
  if (index < 0) return null;

  return (
    <div
      {...props}
      id={`${listboxId}-opt-${index}`}
      role="option"
      aria-disabled={disabled}
      aria-selected={value === selectedValue}
      data-active={index === activeIndex}
      tabIndex={-1}
      onMouseEnter={(e) => {
        setActiveIndex(index);
        onMouseEnter?.(e);
      }}
      onMouseDown={(e) => {
        // 클릭 시 input blur 방지(중요)
        e.preventDefault();
        onMouseDown?.(e);
      }}
      onClick={(e) => {
        commitByIndex(index);
        onClick?.(e);
      }}
    >
      {children ?? label}
    </div>
  );
};

/**
 * 범용 Autocomplete(Combobox) 컴포넌트 (Compound API)
 *
 * - Compound 구성: `<Autocomplete>` + `<Autocomplete.Input />` + `<Autocomplete.Options />` + `<Autocomplete.Option />`
 * - a11y: combobox/listbox/option role + aria-controls/activedescendant + aria-live(결과 수 안내)
 * - 키보드: ArrowUp/Down 이동, Home/End 양 끝(입력이 비었을 때만 — 그 밖에는
 *   캐럿이 가져간다), Enter 선택, Escape 닫기, Tab 닫기
 * - IME(한글/일본어) 조합 입력 중에는 방향키/엔터 선택 로직을 막아 UX를 보호
 * - Options는 portal로 렌더링되며, outside click 시 닫힘
 *
 * ## 모드
 * 1) items 모드 (권장)
 * - `<Autocomplete.Options items={...} renderItem={...} />`
 * - 내부에서 filterFn으로 filtered를 만들고, Options는 filtered를 가상화로 렌더
 *
 * 2) children 모드 (간단 리스트)
 * - `<Autocomplete.Options>` 안에 `<Autocomplete.Option />`을 직접 나열
 * - 소규모 옵션에만 권장 (가상화/activeIndex 기반 aria-activedescendant는 items 모드가 더 적합)
 *
 * @example
 * // 1) items 모드 (기본 / 권장)
 * const items = [
 *   { value: 'apple', label: 'Apple' },
 *   { value: 'banana', label: 'Banana' },
 *   { value: 'grape', label: 'Grape' },
 * ];
 *
 * const [value, setValue] = useState<string | null>(null);
 *
 * <Autocomplete value={value} onChange={setValue}>
 *   <Autocomplete.Input placeholder="과일을 검색하세요" />
 *   <Autocomplete.Options
 *     items={items}
 *     renderItem={(item) => <div style={{ padding: 8 }}>{item.label}</div>}
 *   />
 * </Autocomplete>
 *
 * @example
 * // 2) 입력값(query)까지 controlled로 관리하고 싶을 때
 * const [value, setValue] = useState<string | null>(null);
 * const [inputValue, setInputValue] = useState('');
 *
 * <Autocomplete
 *   value={value}
 *   onChange={setValue}
 *   inputValue={inputValue}
 *   onInputChange={setInputValue}
 * >
 *   <Autocomplete.Input placeholder="검색어 제어" />
 *   <Autocomplete.Options
 *     items={items}
 *     renderItem={(item) => <div style={{ padding: 8 }}>{item.label}</div>}
 *   />
 * </Autocomplete>
 *
 * @example
 * // 3) filterFn 커스터마이징 (prefix match)
 * const startsWithFilter = (item, query) =>
 *   item.label.toLowerCase().startsWith(query.trim().toLowerCase());
 *
 * <Autocomplete value={value} onChange={setValue} filterFn={startsWithFilter}>
 *   <Autocomplete.Input placeholder="앞글자 매칭" />
 *   <Autocomplete.Options
 *     items={items}
 *     renderItem={(item) => <div style={{ padding: 8 }}>{item.label}</div>}
 *   />
 * </Autocomplete>
 *
 * @example
 * // 4) 가상화 옵션 조정 (많은 데이터)
 * <Autocomplete value={value} onChange={setValue}>
 *   <Autocomplete.Input placeholder="대량 데이터" />
 *   <Autocomplete.Options
 *     items={bigItems}
 *     renderItem={(item) => <div style={{ padding: 8 }}>{item.label}</div>}
 *     itemHeight={36}
 *     maxVisibleItems={8}
 *     overscan={3}
 *   />
 * </Autocomplete>
 *
 * @example
 * // 5) disabled
 * <Autocomplete value={value} onChange={setValue} disabled>
 *   <Autocomplete.Input placeholder="비활성화" />
 *   <Autocomplete.Options
 *     items={items}
 *     renderItem={(item) => <div style={{ padding: 8 }}>{item.label}</div>}
 *   />
 * </Autocomplete>
 *
 * @example
 * // 6) children 모드 (소규모 리스트에만 권장)
 * const [value, setValue] = useState<string | null>(null);
 *
 * <Autocomplete value={value} onChange={setValue}>
 *   <Autocomplete.Input placeholder="직접 옵션 나열" />
 *   <Autocomplete.Options>
 *     <Autocomplete.Option value="seoul" label="Seoul" />
 *     <Autocomplete.Option value="busan" label="Busan" />
 *     <Autocomplete.Option value="jeju" label="Jeju" disabled />
 *   </Autocomplete.Options>
 * </Autocomplete>
 */

export const Autocomplete = Object.assign(AutocompleteContainer, {
  Input,
  Options,
  Option,
});
