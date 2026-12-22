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

  beforeEach(() => {
    jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        if (this.dataset.role === 'anchor') return makeRect(TARGET);
        return makeRect({ top: 0, left: 0, ...POPOVER });
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  /**
   * Opens the popover and reports the four edges a screenshot would show.
   *
   * It renders hidden first and then shows, which is what every caller does
   * (`visible: open`). Mounting already-visible measures nothing: the portal
   * root is resolved in an effect, so on the very first render there is no
   * floating element to measure yet.
   */
  const place = (direction: Direction, gap: number) => {
    const { rerender, unmount } = renderTree(
      <Probe direction={direction} gap={gap} autoFlip={false} visible={false} />,
    );
    rerender(<Probe direction={direction} gap={gap} autoFlip={false} visible />);

    const wrapper = payload()?.parentElement as HTMLElement;
    const top = parseFloat(wrapper.style.top);
    const left = parseFloat(wrapper.style.left);

    return { top, left, bottom: top + POPOVER.height, right: left + POPOVER.width, unmount };
  };

  const targetBottom = TARGET.top + TARGET.height;
  const targetRight = TARGET.left + TARGET.width;
  const targetCentreY = TARGET.top + TARGET.height / 2;
  const targetCentreX = TARGET.left + TARGET.width / 2;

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
