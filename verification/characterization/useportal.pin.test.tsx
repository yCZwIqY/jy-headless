/**
 * Contract tests for usePortal.
 *
 * usePortal is re-exported from src/index.ts, so its call shape is public API.
 *
 * These assert the NEW contract after the signature change. Tests that only
 * protected the old shape were deleted, not weakened:
 *   - `finalDirection` in the return: no caller ever read it.
 *   - the un-anchored mode (`targetRef` omitted): no caller ever used it, and
 *     `targetRef` is now required, which removes the branch.
 *   - `rootDom` in the return: it only existed so callers could re-check a gate
 *     that `render` already applies.
 * Every test below asserts behaviour a consumer can observe.
 */
import { render as renderTree, screen } from '@testing-library/react';
import { RefObject, useRef } from 'react';
import { usePortal } from '../../src/hooks';
import type { Direction } from '../../src/hooks';

function Probe(opts: {
  visible?: boolean;
  rootId?: string;
  fallbackToBody?: boolean;
  direction?: Direction;
  gap?: number;
  autoFlip?: boolean;
  /** Hands the ref object itself out, so the test reads it after commit. */
  exposeFloating?: { current: RefObject<HTMLElement | null> | null };
}) {
  const targetRef = useRef<HTMLDivElement>(null);
  const { render, floatingRef } = usePortal({
    targetRef,
    visible: opts.visible,
    direction: opts.direction ?? 'bottom',
    gap: opts.gap,
    autoFlip: opts.autoFlip,
    rootId: opts.rootId,
    fallbackToBody: opts.fallbackToBody,
  });

  if (opts.exposeFloating) opts.exposeFloating.current = floatingRef;

  return (
    <div>
      <div data-role='anchor' ref={targetRef}>
        anchor
      </div>
      {render(<em>payload</em>)}
    </div>
  );
}

const payload = () => screen.queryByText('payload');

/** A fixed anchor and a fixed popover box, so every coordinate below is exact. */
const TARGET = { top: 200, left: 300, width: 100, height: 40 };
const POPOVER = { width: 60, height: 20 };
const GAP = 20;

const makeRect = (r: { top: number; left: number; width: number; height: number }) =>
  ({
    ...r,
    right: r.left + r.width,
    bottom: r.top + r.height,
    x: r.left,
    y: r.top,
    toJSON: () => r,
  }) as DOMRect;

const mockRects = () => {
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      if (this.dataset.role === 'anchor') return makeRect(TARGET);
      return makeRect({ top: 0, left: 0, ...POPOVER });
    });
};

const targetBottom = TARGET.top + TARGET.height;
const targetRight = TARGET.left + TARGET.width;
const targetCentreY = TARGET.top + TARGET.height / 2;
const targetCentreX = TARGET.left + TARGET.width / 2;

/** The two numbers a screenshot would show, read off the positioning wrapper. */
const placedAt = () => {
  const wrapper = payload()?.parentElement as HTMLElement;
  return { top: parseFloat(wrapper.style.top), left: parseFloat(wrapper.style.left) };
};

describe('usePortal — mount target', () => {
  test('defaults to document.body', () => {
    const { container } = renderTree(<Probe />);

    expect(payload()).toBeTruthy();
    expect(container.contains(payload())).toBe(false);
  });

  test('rootId mounts into that element', () => {
    const host = document.createElement('div');
    host.id = 'portal-host';
    document.body.appendChild(host);

    renderTree(<Probe rootId='portal-host' />);

    expect(host.contains(payload() as Node)).toBe(true);
    host.remove();
  });

  test('an unknown rootId falls back to body', () => {
    renderTree(<Probe rootId='nope' />);

    expect(payload()?.closest('span')?.parentElement).toBe(document.body);
  });

  test('fallbackToBody false with no rootId renders nothing', () => {
    renderTree(<Probe fallbackToBody={false} />);

    expect(payload()).toBeNull();
  });
});

describe('usePortal — render gates on visible', () => {
  test('visible defaults to true', () => {
    renderTree(<Probe />);
    expect(payload()).toBeTruthy();
  });

  test('render returns null when visible is false, so callers do not gate', () => {
    renderTree(<Probe visible={false} />);
    expect(payload()).toBeNull();
  });
});

/*
 * `gap` is the distance between the target and the popover, so it pushes the
 * popover AWAY from the target whichever way the popover sits. Previously the
 * same `- gap` was subtracted for every direction, which pulled the popover
 * back ONTO the target for the bottom row and shoved `left`/`right` upward off
 * their vertical centre. These pin the distance a user can measure, not the
 * arithmetic.
 */
describe('usePortal — gap pushes the popover away from the target', () => {
  beforeEach(mockRects);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  /**
   * Opens the popover and reports the four edges a screenshot would show.
   *
   * It renders hidden first and then shows, which is what every caller in this
   * repo does (`visible: open`). The mount-visible path is a separate case and
   * has its own describe below — it used to measure nothing at all.
   */
  const place = (direction: Direction, gap: number) => {
    const { rerender, unmount } = renderTree(
      <Probe direction={direction} gap={gap} autoFlip={false} visible={false} />,
    );
    rerender(<Probe direction={direction} gap={gap} autoFlip={false} visible />);

    const { top, left } = placedAt();

    return { top, left, bottom: top + POPOVER.height, right: left + POPOVER.width, unmount };
  };

  test('top-center sits gap above the target', () => {
    const box = place('top-center', GAP);

    expect(TARGET.top - box.bottom).toBe(GAP);
    expect(box.left + POPOVER.width / 2).toBe(targetCentreX);
  });

  test('bottom-center sits gap below the target, not on top of it', () => {
    const box = place('bottom-center', GAP);

    expect(box.top - targetBottom).toBe(GAP);
    expect(box.left + POPOVER.width / 2).toBe(targetCentreX);
  });

  test('left sits gap to the left and stays vertically centred', () => {
    const box = place('left', GAP);

    expect(TARGET.left - box.right).toBe(GAP);
    expect(box.top + POPOVER.height / 2).toBe(targetCentreY);
  });

  test('right sits gap to the right and stays vertically centred', () => {
    const box = place('right', GAP);

    expect(box.left - targetRight).toBe(GAP);
    expect(box.top + POPOVER.height / 2).toBe(targetCentreY);
  });

  test('the four corners clear the target on both axes', () => {
    const corners: Array<[Direction, 'above' | 'below', 'before' | 'after']> = [
      ['top-left', 'above', 'before'],
      ['top-right', 'above', 'after'],
      ['bottom-left', 'below', 'before'],
      ['bottom-right', 'below', 'after'],
    ];

    for (const [direction, vertical, horizontal] of corners) {
      const box = place(direction, GAP);

      if (vertical === 'above') expect(TARGET.top - box.bottom).toBe(GAP);
      else expect(box.top - targetBottom).toBe(GAP);

      if (horizontal === 'before') expect(TARGET.left - box.right).toBe(GAP);
      else expect(box.left - targetRight).toBe(GAP);

      box.unmount();
    }
  });

  test('gap 0 puts the popover flush against the target on every edge', () => {
    const flush: Array<[Direction, (box: ReturnType<typeof place>) => void]> = [
      ['top-center', (box) => expect(box.bottom).toBe(TARGET.top)],
      ['bottom-center', (box) => expect(box.top).toBe(targetBottom)],
      ['left', (box) => expect(box.right).toBe(TARGET.left)],
      ['right', (box) => expect(box.left).toBe(targetRight)],
    ];

    for (const [direction, check] of flush) {
      const box = place(direction, 0);
      check(box);
      box.unmount();
    }
  });
});

/*
 * `visible` defaults to true, so mounting an already-open popover is a shape the
 * prop itself invites. It used to leave the popover pinned at `top: 0; left: 0`
 * forever: the portal root is resolved in an effect, so the first render has no
 * floating element, the positioning effect bailed, and nothing in its dependency
 * list ever changed again to make it re-run.
 *
 * These mount visible ON PURPOSE. That is the bug, so a probe that renders
 * hidden and then shows cannot see it.
 */
describe('usePortal — a popover that is visible on mount is positioned', () => {
  beforeEach(mockRects);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('bottom-center lands under the target, not at the top-left corner', () => {
    renderTree(<Probe direction='bottom-center' gap={GAP} autoFlip={false} />);

    expect(placedAt()).toEqual({
      top: targetBottom + GAP,
      left: targetCentreX - POPOVER.width / 2,
    });
  });

  test('top-center lands above the target', () => {
    renderTree(<Probe direction='top-center' gap={GAP} autoFlip={false} />);

    expect(placedAt()).toEqual({
      top: TARGET.top - POPOVER.height - GAP,
      left: targetCentreX - POPOVER.width / 2,
    });
  });

  test('right lands beside the target and stays vertically centred', () => {
    renderTree(<Probe direction='right' gap={GAP} autoFlip={false} />);

    expect(placedAt()).toEqual({
      top: targetCentreY - POPOVER.height / 2,
      left: targetRight + GAP,
    });
  });

  test('explicit visible mounts the same way the default does', () => {
    renderTree(<Probe visible direction='bottom-center' gap={GAP} autoFlip={false} />);

    expect(placedAt().top).toBe(targetBottom + GAP);
  });

  test('a popover mounted into a custom root is positioned too', () => {
    const host = document.createElement('div');
    host.id = 'portal-host';
    document.body.appendChild(host);

    renderTree(<Probe rootId='portal-host' direction='bottom-center' gap={GAP} autoFlip={false} />);

    expect(host.contains(payload() as Node)).toBe(true);
    expect(placedAt().top).toBe(targetBottom + GAP);
    host.remove();
  });
});

/**
 * Replaces a jsdom window getter (`innerWidth`, `scrollY`, …) with a fixed
 * number and hands back the undo. Plain assignment does not take: jsdom defines
 * these as accessors with no setter.
 */
const stubWindow = (values: Record<string, number>) => {
  const saved = Object.keys(values).map(
    (key) => [key, Object.getOwnPropertyDescriptor(window, key)] as const,
  );

  for (const [key, value] of Object.entries(values)) {
    Object.defineProperty(window, key, { value, configurable: true, writable: true });
  }

  return () => {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(window, key, descriptor);
      else delete (window as unknown as Record<string, unknown>)[key];
    }
  };
};

/*
 * autoFlip asks one question: does the popover fit on screen where it is about
 * to go? The coordinates it asks about come from `getBoundingClientRect`, so
 * they are viewport-relative, and the conversion to document coordinates
 * happens afterwards, once the direction is settled.
 *
 * A scrolled page is the only place a frame mix-up in that question shows. At
 * scroll 0 the viewport and the document share an origin and every comparison
 * agrees, so the unscrolled cases below cannot see the bug on their own — they
 * are here to pin that the fix did not buy the scrolled case by breaking them.
 */
describe('usePortal — autoFlip measures the viewport, not the document', () => {
  const VIEWPORT = { innerWidth: 1024, innerHeight: 768 };

  /** Low enough on a 768px viewport that a 200px popover below it overruns the fold. */
  const LOW_TARGET = { top: 700, left: 0, width: 100, height: 20 };
  const TALL_POPOVER = { top: 0, left: 0, width: 100, height: 200 };

  /** Far enough right on a 1024px viewport that a 200px popover beside it overruns. */
  const RIGHT_TARGET = { top: 300, left: 800, width: 100, height: 20 };
  const WIDE_POPOVER = { top: 0, left: 0, width: 200, height: 20 };

  let anchorRect = LOW_TARGET;
  let floatingRect = TALL_POPOVER;
  let restoreWindow = () => {};

  const scrollTo = (axis: 'scrollX' | 'scrollY', offset: number) =>
    Object.defineProperty(window, axis, { value: offset, configurable: true, writable: true });

  beforeEach(() => {
    anchorRect = LOW_TARGET;
    floatingRect = TALL_POPOVER;

    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        return makeRect(this.dataset.role === 'anchor' ? anchorRect : floatingRect);
      });

    restoreWindow = stubWindow({ ...VIEWPORT, scrollX: 0, scrollY: 0 });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    restoreWindow();
  });

  /** Flipping above puts the popover's bottom edge flush against the target. */
  const flippedAbove = LOW_TARGET.top - TALL_POPOVER.height;
  /** Flipping left puts its right edge flush against the target. */
  const flippedBefore = RIGHT_TARGET.left - WIDE_POPOVER.width;

  test('an unscrolled page flips a popover that would overrun the fold', () => {
    renderTree(<Probe direction='bottom' gap={0} autoFlip visible />);

    expect(placedAt().top).toBe(flippedAbove);
  });

  test('scrolling 500px down does not stop that same popover from flipping', () => {
    scrollTo('scrollY', 500);

    renderTree(<Probe direction='bottom' gap={0} autoFlip visible />);

    // Document coordinates, so the flipped layer rides the scroll. Staying below
    // the target would read 1220 here and run off the bottom of the window.
    expect(placedAt().top).toBe(flippedAbove + 500);
  });

  test('an unscrolled page flips a popover that would overrun the right edge', () => {
    anchorRect = RIGHT_TARGET;
    floatingRect = WIDE_POPOVER;

    renderTree(<Probe direction='right' gap={0} autoFlip visible />);

    expect(placedAt().left).toBe(flippedBefore);
  });

  test('scrolling 400px across does not stop that same popover from flipping', () => {
    anchorRect = RIGHT_TARGET;
    floatingRect = WIDE_POPOVER;
    scrollTo('scrollX', 400);

    renderTree(<Probe direction='right' gap={0} autoFlip visible />);

    expect(placedAt().left).toBe(flippedBefore + 400);
  });
});

/*
 * The wrapper is `position: absolute`, so its `top`/`left` are read against its
 * containing block. Adding the page scroll is only right when that containing
 * block is the initial one, which is the `document.body` default. A `rootId`
 * that names an element with `position: relative` (or a transform, a filter, or
 * `contain`) moves the origin to that element's padding box and takes the
 * element's own scroll with it, and the page scroll stops meaning anything.
 *
 * jsdom has no layout, so none of that shape exists here: `offsetParent` is
 * always null and `clientTop`/`scrollTop` are always 0. The helper below hands
 * one host the shape a browser gives a bordered, scrolled, positioned
 * container. The numbers it pins are the ones the browser measurement in the
 * PR reproduces.
 */
describe('usePortal — a rootId whose element is the containing block', () => {
  const HOST = { top: 100, left: 50, width: 300, height: 220 };
  const HOST_BORDER = 2;
  const HOST_SCROLL = { top: 30, left: 15 };

  let host: HTMLElement;
  let restoreOffsetParent = () => {};

  beforeEach(() => {
    host = document.createElement('div');
    host.id = 'portal-host';
    document.body.appendChild(host);

    for (const [key, value] of Object.entries({
      clientTop: HOST_BORDER,
      clientLeft: HOST_BORDER,
      scrollTop: HOST_SCROLL.top,
      scrollLeft: HOST_SCROLL.left,
    })) {
      Object.defineProperty(host, key, { value, configurable: true });
    }

    const saved = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent');
    Object.defineProperty(HTMLElement.prototype, 'offsetParent', {
      configurable: true,
      get(this: HTMLElement) {
        return this.parentElement === host ? host : null;
      },
    });
    restoreOffsetParent = () => {
      if (saved) Object.defineProperty(HTMLElement.prototype, 'offsetParent', saved);
    };

    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this === host) return makeRect(HOST);
        if (this.dataset.role === 'anchor') return makeRect(TARGET);
        return makeRect({ top: 0, left: 0, ...POPOVER });
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    restoreOffsetParent();
    host.remove();
  });

  /** The padding box origin, which is where `top: 0` lands. */
  const originTop = HOST.top + HOST_BORDER;
  const originLeft = HOST.left + HOST_BORDER;

  test('offsets run from the host padding box and unwind the host scroll', () => {
    renderTree(<Probe rootId='portal-host' direction='bottom-center' gap={GAP} autoFlip={false} />);

    expect(host.contains(payload() as Node)).toBe(true);
    expect(placedAt()).toEqual({
      top: targetBottom + GAP - originTop + HOST_SCROLL.top,
      left: targetCentreX - POPOVER.width / 2 - originLeft + HOST_SCROLL.left,
    });
  });

  test('the page scroll stays out of it', () => {
    const restoreWindow = stubWindow({ scrollX: 400, scrollY: 500 });

    try {
      renderTree(
        <Probe rootId='portal-host' direction='bottom-center' gap={GAP} autoFlip={false} />,
      );

      expect(placedAt().top).toBe(targetBottom + GAP - originTop + HOST_SCROLL.top);
      expect(placedAt().left).toBe(
        targetCentreX - POPOVER.width / 2 - originLeft + HOST_SCROLL.left,
      );
    } finally {
      restoreWindow();
    }
  });
});

describe('usePortal — positioning wrapper', () => {
  test('content is wrapped in an absolutely positioned span', () => {
    renderTree(<Probe />);

    const wrapper = payload()?.parentElement as HTMLElement;
    expect(wrapper.tagName).toBe('SPAN');
    expect(wrapper.style.position).toBe('absolute');
    expect(wrapper.style.top).toMatch(/px$/);
    expect(wrapper.style.left).toMatch(/px$/);
  });

  test('floatingRef points at that wrapper, which is what outside-click checks', () => {
    const exposed: { current: RefObject<HTMLElement | null> | null } = { current: null };
    renderTree(<Probe exposeFloating={exposed} />);

    const wrapper = payload()?.parentElement as HTMLElement;
    const settled = exposed.current?.current;

    expect(settled).toBe(wrapper);
    expect(settled?.contains(payload() as Node)).toBe(true);
  });

  test('the caller element is the direct child of the wrapper, with no extra nesting', () => {
    renderTree(<Probe />);

    const wrapper = payload()?.parentElement as HTMLElement;
    expect(wrapper.children).toHaveLength(1);
    expect(wrapper.firstElementChild).toBe(payload());
  });
});
