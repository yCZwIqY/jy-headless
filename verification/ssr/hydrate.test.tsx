/**
 * Hydration half of the SSR smoke.
 *
 * This one keeps the repo's jsdom environment, because hydration needs a DOM.
 * The markup it hydrates comes from `react-dom/server.node`, the same server
 * renderer `render.test.tsx` drives with no `window` at all. `MARKUP_PINS` runs
 * in both files, so "the two environments build the same markup" is checked
 * here rather than assumed.
 */
import { act } from '@testing-library/react';
import { ReactElement } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server.node';
import { assertMarkupPin, caseNamed, MARKUP_PINS, SSR_CASES } from './cases.js';

/**
 * React 19.3.1's wording. Three messages carry a mismatch, and they share these
 * two stems:
 *
 *   Hydration failed because the server rendered HTML didn't match the client.
 *   Hydration failed because the server rendered text didn't match the client.
 *   A tree hydrated but some attributes of the server rendered HTML didn't match…
 *
 * Asserting on this rather than on `console.error` being untouched keeps an
 * unrelated warning from failing the suite. The control below is what keeps a
 * reworded message from passing it silently: if React changes the wording, the
 * control goes red and says so.
 */
const HYDRATION_MISMATCH =
  /Hydration failed because the server rendered|hydrated but some attributes of the server rendered HTML/;

type HydrationResult = { logged: string[]; recovered: string[]; thrown: unknown };

/**
 * Puts server markup in a container, hydrates the same tree onto it, and
 * reports everything React said.
 *
 * React 19 says a mismatch twice: `console.error` carries the message and the
 * element diff, and the root reports the same thing as a recoverable error. The
 * default recoverable handler rethrows into its own task, which jest would then
 * attribute to whichever test happened to be running. Taking the handler here
 * keeps that error attached to the case that caused it.
 */
const hydrateServerMarkup = async (element: ReactElement): Promise<HydrationResult> =>
  hydrateMarkup(renderToString(element), element);

const hydrateMarkup = async (html: string, element: ReactElement): Promise<HydrationResult> => {
  const container = document.createElement('div');
  container.innerHTML = html;
  document.body.appendChild(container);

  const logged: string[] = [];
  const recovered: string[] = [];
  const spy = jest.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    logged.push(args.map(String).join(' '));
  });

  let root: ReturnType<typeof hydrateRoot> | undefined;
  let thrown: unknown;

  try {
    await act(async () => {
      root = hydrateRoot(container, element, {
        onRecoverableError: (error) => recovered.push(String(error)),
      });
    });
  } catch (error) {
    thrown = error;
  } finally {
    spy.mockRestore();
  }

  await act(async () => root?.unmount());
  container.remove();

  return { logged, recovered, thrown };
};

const mismatches = ({ logged, recovered }: HydrationResult) =>
  [...logged, ...recovered].filter((line) => HYDRATION_MISMATCH.test(line));

describe('hydration — the detector catches a mismatch it is given', () => {
  test('server text that differs from client text is reported', async () => {
    const result = await hydrateMarkup(
      renderToString(<span data-origin='server'>서버</span>),
      <span data-origin='client'>클라이언트</span>,
    );

    expect(mismatches(result).length).toBeGreaterThan(0);
  });

  test('matching markup is not reported', async () => {
    const result = await hydrateMarkup(
      renderToString(<span data-origin='server'>같은 내용</span>),
      <span data-origin='server'>같은 내용</span>,
    );

    expect(mismatches(result)).toEqual([]);
  });
});

describe('hydration — every public export hydrates its server markup cleanly', () => {
  test.each(SSR_CASES.map((c) => [c.name, c.element] as const))('%s', async (_name, element) => {
    const result = await hydrateServerMarkup(element);

    expect(mismatches(result)).toEqual([]);
    expect(result.thrown).toBeUndefined();
  });
});

/*
 * Without this, the suite above could pass on markup React quietly threw away
 * and rebuilt. Reusing the server's element is what hydration means, and it is
 * the thing a clean mismatch log is supposed to be evidence of.
 */
describe('hydration — the server nodes are the ones that survive', () => {
  test('Select keeps the trigger element the server sent', async () => {
    const { element } = caseNamed('Select, single');
    const container = document.createElement('div');
    container.innerHTML = renderToString(element);
    document.body.appendChild(container);

    const serverTrigger = container.querySelector('[role="combobox"]');
    expect(serverTrigger).not.toBeNull();

    let root: ReturnType<typeof hydrateRoot> | undefined;
    await act(async () => {
      root = hydrateRoot(container, element, { onRecoverableError: () => {} });
    });

    expect(container.querySelector('[role="combobox"]')).toBe(serverTrigger);

    await act(async () => root?.unmount());
    container.remove();
  });
});

describe('hydration — jsdom builds the same server markup the node suite does', () => {
  test.each(MARKUP_PINS.map((pin) => [pin.name, pin] as const))('%s', (name, pin) => {
    assertMarkupPin(pin, renderToString(caseNamed(name).element));
  });
});
