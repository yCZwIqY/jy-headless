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
import { usePortalRootElement } from './portalRoot.js';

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

  /**
   * 이 id의 요소에 mount 한다. 이 값이 가장 앞선다. 못 찾으면 조상이 정해 준
   * 자리를, 그것도 없으면 fallbackToBody를 따른다
   */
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
 * pos는 getBoundingClientRect에서 나온 뷰포트 좌표다. 기준 박스 좌표로 옮기는
 * 것은 방향이 정해진 뒤 toContainingBlockCoords가 한다. 여기서 scrollY나 scrollX를 더하면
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

/**
 * 절대 위치한 요소의 `top`/`left`가 실제로 기준하는 박스. null이면 기준이
 * initial containing block이라 문서 좌표를 쓴다.
 *
 * `offsetParent`는 containing block을 만드는 속성을 모두 반영한다. `position`
 * 뿐 아니라 `transform`, `filter`, `backdrop-filter`, `contain`, `perspective`,
 * `will-change`가 걸린 static 요소도 돌려준다. 다만 그런 조상이 하나도 없으면
 * 대신 `body`를 돌려주는데, 그 body는 기준이 아니라 빈자리 표시다. static이고
 * transform도 없는 body만 걸러내면 나머지는 그대로 믿어도 된다.
 */
const getContainingBlock = (floatingEl: HTMLElement): HTMLElement | null => {
  const offsetParent = floatingEl.offsetParent;
  if (!(offsetParent instanceof HTMLElement)) return null;
  if (offsetParent !== offsetParent.ownerDocument.body) return offsetParent;

  const { position, transform } = getComputedStyle(offsetParent);

  return position === 'static' && transform === 'none' ? null : offsetParent;
};

/**
 * 뷰포트 좌표를 wrapper의 `top`/`left`가 쓰는 좌표로 옮긴다.
 *
 * 기준 박스가 있으면 원점은 그 요소의 padding box이고, 내용이 스크롤한 만큼
 * 되감아야 제자리에 선다. 기준 박스가 없을 때만 문서 좌표라서 페이지 스크롤을
 * 더한다. `rootId`가 가리키는 요소가 containing block이면 페이지 스크롤은 아무
 * 것도 뜻하지 않는다.
 */
const toContainingBlockCoords = (pos: Position, floatingEl: HTMLElement): Position => {
  const containingBlock = getContainingBlock(floatingEl);

  if (!containingBlock) {
    return { top: pos.top + window.scrollY, left: pos.left + window.scrollX };
  }

  const originRect = containingBlock.getBoundingClientRect();

  return {
    top: pos.top - originRect.top - containingBlock.clientTop + containingBlock.scrollTop,
    left: pos.left - originRect.left - containingBlock.clientLeft + containingBlock.scrollLeft,
  };
};

/**
 * mount할 자리를 고른다. 호출자가 준 `rootId`, 조상이 정해 준 자리, body 순이다.
 *
 * `rootId`가 맨 앞인 이유는 그것이 이 호출의 호출자가 직접 적은 값이기 때문이다.
 * 조상이 정해 준 자리는 기본값이지 지시가 아니다.
 *
 * 조상이 정해 준 자리는 `fallbackToBody`보다도 앞이다. 그 옵션은 "자리를 못
 * 찾으면 body로는 가지 마라"는 뜻이지 "아무 데도 가지 마라"가 아니다. 제대로 된
 * 자리가 있는데 아무것도 그리지 않을 이유가 없다.
 */
const resolvePortalRoot = (
  rootId: string | undefined,
  fallbackToBody: boolean,
  providedRoot: HTMLElement | null,
): HTMLElement | null => {
  if (typeof document === 'undefined') return null;

  if (rootId) {
    const root = document.getElementById(rootId);
    if (root instanceof HTMLElement) return root;
  }

  if (providedRoot) return providedRoot;

  return fallbackToBody ? document.body : null;
};

const usePortalRoot = (rootId?: string, fallbackToBody = true) => {
  const providedRoot = usePortalRootElement();
  const [rootDom, setRootDom] = useState<HTMLElement | null>(null);

  // providedRoot는 조상이 state로 들고 있어서 자기 요소가 붙는 렌더에 바뀐다.
  // dep에 들어가야 그 시점에 자리를 다시 고른다.
  useEffect(() => {
    setRootDom(resolvePortalRoot(rootId, fallbackToBody, providedRoot));
  }, [rootId, fallbackToBody, providedRoot]);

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

    setPosition(toContainingBlockCoords(calculatedPosition, floatingEl));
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
