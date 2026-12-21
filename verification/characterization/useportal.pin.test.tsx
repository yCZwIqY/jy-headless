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

function Probe(opts: {
  visible?: boolean;
  rootId?: string;
  fallbackToBody?: boolean;
  /** Hands the ref object itself out, so the test reads it after commit. */
  exposeFloating?: { current: RefObject<HTMLElement | null> | null };
}) {
  const targetRef = useRef<HTMLDivElement>(null);
  const { render, floatingRef } = usePortal({
    targetRef,
    visible: opts.visible,
    direction: 'bottom',
    rootId: opts.rootId,
    fallbackToBody: opts.fallbackToBody,
  });

  if (opts.exposeFloating) opts.exposeFloating.current = floatingRef;

  return (
    <div>
      <div ref={targetRef}>anchor</div>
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
