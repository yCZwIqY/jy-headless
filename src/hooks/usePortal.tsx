import {
  ReactNode,
  ReactPortal,
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

type Position = { top: number; left: number };

export type Direction =
  | 'top-left'
  | 'top-center'
  | 'top'
  | 'top-right'
  | 'left'
  | 'right'
  | 'bottom-left'
  | 'bottom'
  | 'bottom-center'
  | 'bottom-right';

export type UsePortalOptions = {
  /** 떠 있는 레이어의 기준이 되는 요소 */
  targetRef: RefObject<HTMLElement | null>;

  /** 보일지 여부. false면 render가 null을 돌려준다 */
  visible?: boolean;

  direction?: Direction;

  /** 타겟과 떠 있는 레이어 사이의 거리. 방향과 무관하게 타겟에서 밀어낸다 */
  gap?: number;

  /** 화면 밖으로 나가면 반대 방향으로 뒤집을지 */
  autoFlip?: boolean;

  /** 이 id의 요소에 mount 한다. 없으면 fallbackToBody를 따른다 */
  rootId?: string;
  fallbackToBody?: boolean;

  /** createPortal에 넘길 key. React의 예약 prop인 key와 구분된다 */
  portalKey?: string;
};

export type Portal = {
  /** 떠 있는 내용을 받아 포털을 만든다. 닫혀 있으면 null */
  render: (children: ReactNode) => ReactPortal | null;

  /** 위치가 잡힌 wrapper 요소. 바깥 클릭 판정에 쓴다 */
  floatingRef: RefObject<HTMLElement | null>;
};

const getOppositeDirection = (dir: Direction): Direction => {
  if (dir.startsWith('top')) return dir.replace('top', 'bottom') as Direction;
  if (dir.startsWith('bottom')) return dir.replace('bottom', 'top') as Direction;
  if (dir === 'left') return 'right';
  if (dir === 'right') return 'left';
  return dir;
};

/**
 * gap은 타겟과 popover 사이의 거리다. 어느 방향이든 popover를 타겟에서
 * 밀어내고, 타겟에 걸치는 축(가운데 정렬)에는 끼어들지 않는다.
 */
const getPopoverPosition = (
  targetRect: DOMRect,
  popoverRect: DOMRect,
  dir: Direction,
  gap: number,
): Position => {
  const top = dir.startsWith('top')
    ? targetRect.top - popoverRect.height - gap
    : dir.startsWith('bottom')
      ? targetRect.top + targetRect.height + gap
      : targetRect.top + targetRect.height / 2 - popoverRect.height / 2;

  const left = dir.endsWith('left')
    ? targetRect.left - popoverRect.width - gap
    : dir.endsWith('right')
      ? targetRect.left + targetRect.width + gap
      : targetRect.left + targetRect.width / 2 - popoverRect.width / 2;

  return { top, left };
};

/**
 * pos는 getBoundingClientRect에서 나온 뷰포트 좌표다. 문서 좌표로 옮기는 것은
 * 방향이 정해진 뒤 setPosition이 한다. 그래서 여기서 scrollY나 scrollX를 더하면
 * 스크롤한 만큼 경계만 넓어져, 아래로 넘치는 레이어가 넘치지 않는 것으로 보인다.
 */
const isOutOfViewport = (pos: Position, popoverRect: DOMRect): boolean => {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  return (
    pos.top < 0 ||
    pos.left < 0 ||
    pos.top + popoverRect.height > viewportHeight ||
    pos.left + popoverRect.width > viewportWidth
  );
};

const resolvePortalRoot = (rootId?: string, fallbackToBody = true): HTMLElement | null => {
  if (typeof document === 'undefined') return null;

  if (rootId) {
    const root = document.getElementById(rootId);
    if (root instanceof HTMLElement) return root;
  }

  return fallbackToBody ? document.body : null;
};

const usePortalRoot = (rootId?: string, fallbackToBody = true) => {
  const [rootDom, setRootDom] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setRootDom(resolvePortalRoot(rootId, fallbackToBody));
  }, [rootId, fallbackToBody]);

  return rootDom;
};

/**
 * 떠 있는 요소가 생긴 뒤에 위치를 잡는다.
 *
 * 입력은 "떠 있는 요소"와 "기준 요소"이지 `visible` 같은 상태값이 아니다.
 * portal root는 effect에서 해석되므로 `visible`이 처음부터 true여도 그 render
 * 에는 떠 있는 요소가 아직 없다. 상태값을 dep으로 쓰면 effect가 요소 없이 한
 * 번 돌고 끝나 `top/left`가 0에 묶인다.
 *
 * 그래서 요소 자체를 state로 들고 dep에 넣는다. 요소가 생기거나 바뀔 때
 * React가 반드시 다시 돌리므로, 다시 돌 기회를 조용히 놓칠 수 없다.
 */
const usePopoverPosition = ({
  floatingEl,
  targetRef,
  direction,
  gap,
  autoFlip,
}: {
  floatingEl: HTMLElement | null;
  targetRef: RefObject<HTMLElement | null>;
  direction: Direction;
  gap: number;
  autoFlip: boolean;
}) => {
  const [position, setPosition] = useState<Position>({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!floatingEl || !targetRef.current) return;

    const targetRect = targetRef.current.getBoundingClientRect();
    const popoverRect = floatingEl.getBoundingClientRect();

    let calculatedPosition = getPopoverPosition(targetRect, popoverRect, direction, gap);

    if (autoFlip && isOutOfViewport(calculatedPosition, popoverRect)) {
      const oppositePosition = getPopoverPosition(
        targetRect,
        popoverRect,
        getOppositeDirection(direction),
        gap,
      );

      if (!isOutOfViewport(oppositePosition, popoverRect)) {
        calculatedPosition = oppositePosition;
      }
    }

    setPosition({
      top: calculatedPosition.top + window.scrollY,
      left: calculatedPosition.left + window.scrollX,
    });
  }, [floatingEl, targetRef, direction, gap, autoFlip]);

  return position;
};

/**
 * 떠 있는 레이어를 포털로 띄우고 기준 요소에 맞춰 위치를 잡는다.
 *
 * 내용은 옵션이 아니라 `render`의 인자로 넘긴다. JSX가 return 자리에 남는다.
 *
 * @example
 * const triggerRef = useRef<HTMLDivElement>(null);
 * const { render, floatingRef } = usePortal({
 *   targetRef: triggerRef,
 *   visible: open,
 *   direction: 'bottom',
 *   gap: 4,
 * });
 *
 * // 바깥 클릭 판정
 * if (floatingRef.current?.contains(e.target as Node)) return;
 *
 * return (
 *   <>
 *     <div ref={triggerRef}>열기</div>
 *     {render(<ul>...</ul>)}
 *   </>
 * );
 */
export const usePortal = ({
  targetRef,
  visible = true,
  direction = 'top',
  gap = 0,
  autoFlip = true,
  rootId,
  fallbackToBody = true,
  portalKey,
}: UsePortalOptions): Portal => {
  // 떠 있는 요소는 두 곳이 본다. 위치 계산은 "생겼는지"를 알아야 하므로
  // state로, 바깥 클릭 판정은 이벤트 안에서 읽을 뿐이라 ref로 내보낸다.
  // 호출자들이 floatingRef를 effect dep에 넣으므로 ref의 정체성은 고정한다.
  // 쓰는 쪽은 이 콜백 하나뿐이라 둘이 어긋날 수 없다.
  const floatingRef = useRef<HTMLElement | null>(null);
  const [floatingEl, setFloatingEl] = useState<HTMLElement | null>(null);
  const attachFloating = useCallback((el: HTMLSpanElement | null) => {
    floatingRef.current = el;
    setFloatingEl(el);
  }, []);

  const rootDom = usePortalRoot(rootId, fallbackToBody);
  const position = usePopoverPosition({
    floatingEl,
    targetRef,
    direction,
    gap,
    autoFlip,
  });

  const render = (children: ReactNode): ReactPortal | null => {
    if (!visible || !rootDom) return null;

    return createPortal(
      <span
        ref={attachFloating}
        style={{
          position: 'absolute',
          top: `${position.top}px`,
          left: `${position.left}px`,
        }}
      >
        {children}
      </span>,
      rootDom,
      portalKey,
    );
  };

  return { render, floatingRef };
};
