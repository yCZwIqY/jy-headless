import {
  ReactNode,
  ReactPortal,
  RefObject,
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

const isOutOfViewport = (pos: Position, popoverRect: DOMRect): boolean => {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  return (
    pos.top < 0 ||
    pos.left < 0 ||
    pos.top + popoverRect.height > viewportHeight + window.scrollY ||
    pos.left + popoverRect.width > viewportWidth + window.scrollX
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

const usePopoverPosition = ({
  visible,
  targetRef,
  floatingRef,
  direction,
  gap,
  autoFlip,
}: {
  visible: boolean;
  targetRef: RefObject<HTMLElement | null>;
  floatingRef: RefObject<HTMLElement | null>;
  direction: Direction;
  gap: number;
  autoFlip: boolean;
}) => {
  const [position, setPosition] = useState<Position>({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!visible) return;
    if (!targetRef.current || !floatingRef.current) return;

    const targetRect = targetRef.current.getBoundingClientRect();
    const popoverRect = floatingRef.current.getBoundingClientRect();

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
  }, [visible, targetRef, floatingRef, direction, gap, autoFlip]);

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
  const floatingRef = useRef<HTMLElement | null>(null);
  const rootDom = usePortalRoot(rootId, fallbackToBody);
  const position = usePopoverPosition({
    visible,
    targetRef,
    floatingRef,
    direction,
    gap,
    autoFlip,
  });

  const render = (children: ReactNode): ReactPortal | null => {
    if (!visible || !rootDom) return null;

    return createPortal(
      <span
        ref={floatingRef as RefObject<HTMLSpanElement | null>}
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
