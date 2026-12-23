/**
 * @jest-environment node
 */

/**
 * Server-render smoke for every public export.
 *
 * `jest.config.cjs` sets `testEnvironment: 'jsdom'` for the repo. This file
 * overrides it per-file instead, because the point is a global with no
 * `window`, no `document` and no `HTMLDialogElement` — the shape a Node server
 * actually has. Reshaping the global config would move every other suite off
 * jsdom for one file's sake.
 *
 * `renderToString` here comes from `react-dom/server`, which resolves to the
 * Node build under this environment.
 */
import { renderToString } from 'react-dom/server';
import { assertMarkupPin, caseNamed, MARKUP_PINS, SSR_CASES } from './cases.js';

/**
 * React reports a server-render problem by logging, not by throwing, so a test
 * that only watched for exceptions would pass through every warning. This
 * collects what was logged and hands it back with the markup.
 */
const renderOnServer = (element: Parameters<typeof renderToString>[0]) => {
  const logged: string[] = [];
  const spies = (['error', 'warn'] as const).map((level) =>
    jest.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      logged.push(args.map(String).join(' '));
    }),
  );

  try {
    return { html: renderToString(element), logged };
  } finally {
    for (const spy of spies) spy.mockRestore();
  }
};

describe('SSR — the global has no DOM', () => {
  test('window, document and HTMLDialogElement are all absent', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
    expect(typeof HTMLDialogElement).toBe('undefined');
  });
});

describe('SSR — renderToString completes for every public export', () => {
  test.each(SSR_CASES.map((c) => [c.name, c.element] as const))('%s', (_name, element) => {
    const { html } = renderOnServer(element);

    expect(typeof html).toBe('string');
    expect(html.length).toBeGreaterThan(0);
  });
});

/*
 * `usePortal` resolves its mount target in an effect and guards on
 * `typeof document`, so the floating layer has no server markup at all. Every
 * caller of it is here: a server-rendered Select, Autocomplete or Tooltip ships
 * the trigger and nothing else, and an open Modal ships a closed `<dialog>`.
 * That is the contract hydration has to agree with, and the hydration suite
 * runs these same pins against markup it built under jsdom.
 */
describe('SSR — what the server leaves out', () => {
  test.each(MARKUP_PINS.map((pin) => [pin.name, pin] as const))('%s', (name, pin) => {
    assertMarkupPin(pin, renderOnServer(caseNamed(name).element).html);
  });
});

/*
 * `usePopoverPosition` calls `useLayoutEffect` unconditionally and React cannot
 * run a layout effect on the server, which used to draw a warning. React 19.3.1
 * does not log it, and the control below is what separates that from a spy that
 * never saw anything.
 */
describe('SSR — React logs nothing', () => {
  test('the capture does see a log made during a server render', () => {
    const Noisy = () => {
      console.error('a render-time log');
      return <div />;
    };

    expect(renderOnServer(<Noisy />).logged).toEqual(['a render-time log']);
  });

  test.each(SSR_CASES.map((c) => [c.name, c.element] as const))('%s is quiet', (_name, element) => {
    expect(renderOnServer(element).logged).toEqual([]);
  });
});
