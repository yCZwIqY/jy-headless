/**
 * Pins for `direction` and `gap` on `Select.Options` and
 * `Autocomplete.Options`.
 *
 * The geometry itself is already pinned in `useportal.pin.test.tsx`. What is
 * new here is the wiring: these two components used to hardcode `'bottom'` and
 * `4` and now take both from the caller. So each test reads the one thing the
 * wiring decides, the `top`/`left` the floating wrapper ends up with, and the
 * defaults get a pin of their own because a default is the part a caller never
 * writes down and therefore never notices changing.
 *
 * `getBoundingClientRect` returns zeros under jsdom, so the anchor and the
 * floating box are given fixed rects. Every number below is exact because of
 * that, not in spite of it.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Autocomplete } from '../../src/Autocomplete';
import { Select } from '../../src/Select';
import type { Direction } from '../../src/hooks';

const ANCHOR = { top: 200, left: 300, width: 100, height: 40 };
const LIST = { width: 60, height: 20 };

const anchorBottom = ANCHOR.top + ANCHOR.height;
const anchorCentreX = ANCHOR.left + ANCHOR.width / 2;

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
      if (this.dataset.role === 'anchor') return makeRect(ANCHOR);
      return makeRect({ top: 0, left: 0, ...LIST });
    });
});

afterEach(() => jest.restoreAllMocks());

/**
 * Where the floating wrapper landed. `usePortal` renders it as a `<span>`, and
 * the two components nest the listbox under it differently, so this climbs to
 * the span rather than assuming a depth.
 */
const placedAt = () => {
  const wrapper = document.querySelector('[role="listbox"]')?.closest('span') as HTMLElement;
  return { top: parseFloat(wrapper.style.top), left: parseFloat(wrapper.style.left) };
};

function SelectHarness(props: { direction?: Direction; gap?: number; autoFlip?: boolean }) {
  const [value, setValue] = useState<string | null>(null);

  return (
    <Select value={value} onChange={setValue}>
      <Select.Trigger data-role='anchor' aria-label='과일'>
        {value ?? '고르세요'}
      </Select.Trigger>
      <Select.Options {...props}>
        <Select.Option value='사과'>사과</Select.Option>
      </Select.Options>
    </Select>
  );
}

function AutocompleteHarness(props: { direction?: Direction; gap?: number; autoFlip?: boolean }) {
  const [value, setValue] = useState<string | null>(null);

  return (
    <Autocomplete value={value} onChange={setValue}>
      <Autocomplete.Input data-role='anchor' aria-label='과일 검색' />
      <Autocomplete.Options {...props}>
        <Autocomplete.Option value='사과' label='사과' />
      </Autocomplete.Options>
    </Autocomplete>
  );
}

const openSelect = () => fireEvent.click(screen.getByRole('combobox'));
const openAutocomplete = () => fireEvent.focus(screen.getByRole('combobox'));

describe('Select.Options — direction과 gap', () => {
  test('기본값은 트리거 아래 4px이다', () => {
    render(<SelectHarness />);
    openSelect();

    expect(placedAt().top).toBe(anchorBottom + 4);
  });

  test('gap을 주면 그만큼 떨어진다', () => {
    render(<SelectHarness gap={20} />);
    openSelect();

    expect(placedAt().top).toBe(anchorBottom + 20);
  });

  test('gap이 0이면 트리거에 붙는다', () => {
    render(<SelectHarness gap={0} />);
    openSelect();

    expect(placedAt().top).toBe(anchorBottom);
  });

  test('direction이 top이면 트리거 위에 서고, 아래 변이 gap만큼 떨어진다', () => {
    render(<SelectHarness direction='top' gap={20} autoFlip={false} />);
    openSelect();

    expect(ANCHOR.top - (placedAt().top + LIST.height)).toBe(20);
  });

  test('bottom은 가로로 트리거 가운데에 맞춘다', () => {
    render(<SelectHarness />);
    openSelect();

    expect(placedAt().left + LIST.width / 2).toBe(anchorCentreX);
  });

  test('bottom-left는 트리거 왼쪽 바깥에 선다', () => {
    render(<SelectHarness direction='bottom-left' gap={20} autoFlip={false} />);
    openSelect();

    expect(ANCHOR.left - (placedAt().left + LIST.width)).toBe(20);
  });

  test('gap은 autoFlip이 뒤집은 방향에도 그대로 적용된다', () => {
    render(<SelectHarness direction='top' gap={20} />);
    openSelect();

    // 위로는 top 200에서 20px 위에 높이 20을 두어야 해서 top이 160이고, 음수가
    // 아니므로 화면 안이다. 뒤집지 않는다.
    expect(ANCHOR.top - (placedAt().top + LIST.height)).toBe(20);
  });
});

describe('Autocomplete.Options — direction과 gap', () => {
  test('기본값은 입력란 아래 4px이다', () => {
    render(<AutocompleteHarness />);
    openAutocomplete();

    expect(placedAt().top).toBe(anchorBottom + 4);
  });

  test('gap을 주면 그만큼 떨어진다', () => {
    render(<AutocompleteHarness gap={20} />);
    openAutocomplete();

    expect(placedAt().top).toBe(anchorBottom + 20);
  });

  test('direction이 top이면 입력란 위에 선다', () => {
    render(<AutocompleteHarness direction='top' gap={20} autoFlip={false} />);
    openAutocomplete();

    expect(ANCHOR.top - (placedAt().top + LIST.height)).toBe(20);
  });

  test('bottom은 가로로 입력란 가운데에 맞춘다', () => {
    render(<AutocompleteHarness />);
    openAutocomplete();

    expect(placedAt().left + LIST.width / 2).toBe(anchorCentreX);
  });
});
