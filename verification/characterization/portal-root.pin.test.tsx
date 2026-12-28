/**
 * Characterization pin for where a floating layer mounts.
 *
 * `Select`, `Autocomplete` and `Tooltip` all put their floating layer through
 * `usePortal`. Where that layer lands is observable to a caller: it is the
 * parent chain of the node they can query for. These pins read exactly that and
 * nothing about how the root is chosen.
 *
 * WHY THIS FILE EXISTS: a `<dialog>` opened with `showModal()` sits in the top
 * layer, and nothing mounted under `document.body` can paint above it. A
 * dropdown opened from inside a modal was therefore in the DOM, sized, and
 * completely invisible and unclickable. Mounting it inside the dialog is the
 * fix, and "inside the dialog" is what these pins hold.
 *
 * NOT PINNED HERE, needs a real browser: that the layer actually paints above
 * the modal and takes the click. jsdom has no top layer and no hit testing, so
 * a pin for that would pass whether or not the bug is fixed. The browser
 * evidence lives with the `모달 안에서 고르기` story.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Autocomplete } from '../../src/Autocomplete';
import { Modal } from '../../src/Modal';
import { Select } from '../../src/Select';
import { Tooltip } from '../../src/Tooltip';

const dialog = () => document.querySelector('dialog') as HTMLDialogElement;
const listbox = () => document.querySelector('[role="listbox"]');

const FRUITS = ['사과', '바나나', '포도'];

function Fruits() {
  const [value, setValue] = useState<string | null>(null);

  return (
    <Select value={value} onChange={setValue}>
      <Select.Trigger aria-label='과일'>{value ?? '고르세요'}</Select.Trigger>
      <Select.Options>
        {FRUITS.map((fruit) => (
          <Select.Option key={fruit} value={fruit}>
            {fruit}
          </Select.Option>
        ))}
      </Select.Options>
    </Select>
  );
}

function FruitSearch() {
  const [value, setValue] = useState<string | null>(null);

  return (
    <Autocomplete value={value} onChange={setValue}>
      <Autocomplete.Input aria-label='과일 검색' />
      <Autocomplete.Options>
        {FRUITS.map((fruit) => (
          <Autocomplete.Option key={fruit} value={fruit} label={fruit} />
        ))}
      </Autocomplete.Options>
    </Autocomplete>
  );
}

const openSelect = () => fireEvent.click(screen.getByRole('combobox'));

describe('떠 있는 레이어가 mount되는 자리 — 모달 밖', () => {
  test('Select의 목록은 body 아래에 뜬다', () => {
    render(<Fruits />);
    openSelect();

    expect(listbox()).not.toBeNull();
    expect(document.body.contains(listbox())).toBe(true);
    expect(document.querySelector('dialog')).toBeNull();
  });

  test('Autocomplete의 목록도 body 아래에 뜬다', () => {
    render(<FruitSearch />);
    fireEvent.focus(screen.getByRole('combobox'));

    expect(listbox()).not.toBeNull();
    expect(document.body.contains(listbox())).toBe(true);
  });
});

describe('떠 있는 레이어가 mount되는 자리 — 모달 안', () => {
  test('Select의 목록이 dialog 안에 뜬다', () => {
    render(
      <Modal open onClose={() => {}}>
        <Modal.Title>과일</Modal.Title>
        <Fruits />
      </Modal>,
    );
    openSelect();

    expect(listbox()).not.toBeNull();
    expect(dialog().contains(listbox())).toBe(true);
  });

  test('Autocomplete의 목록도 dialog 안에 뜬다', () => {
    render(
      <Modal open onClose={() => {}}>
        <Modal.Title>과일</Modal.Title>
        <FruitSearch />
      </Modal>,
    );
    fireEvent.focus(screen.getByRole('combobox'));

    expect(listbox()).not.toBeNull();
    expect(dialog().contains(listbox())).toBe(true);
  });

  test('Tooltip의 popover도 dialog 안에 뜬다', () => {
    render(
      <Modal open onClose={() => {}}>
        <Modal.Title>안내</Modal.Title>
        <Tooltip popover={<span>지운 뒤에는 되돌릴 수 없습니다</span>}>
          <button type='button'>삭제</button>
        </Tooltip>
      </Modal>,
    );
    fireEvent.mouseEnter(screen.getByRole('button', { name: '삭제' }));

    const popover = screen.getByText('지운 뒤에는 되돌릴 수 없습니다');
    expect(dialog().contains(popover)).toBe(true);
  });

});

describe('떠 있는 레이어가 mount되는 자리 — 호출자가 직접 정할 때', () => {
  test('rootId를 주면 모달 안이라도 그 요소가 이긴다', () => {
    const elsewhere = document.createElement('div');
    elsewhere.id = '바깥-자리';
    document.body.appendChild(elsewhere);

    render(
      <Modal open onClose={() => {}}>
        <Modal.Title>안내</Modal.Title>
        <Tooltip rootId='바깥-자리' popover={<span>직접 정한 자리</span>}>
          <button type='button'>삭제</button>
        </Tooltip>
      </Modal>,
    );
    fireEvent.mouseEnter(screen.getByRole('button', { name: '삭제' }));

    const popover = screen.getByText('직접 정한 자리');
    expect(elsewhere.contains(popover)).toBe(true);
    expect(dialog().contains(popover)).toBe(false);

    elsewhere.remove();
  });

  test('rootId가 가리키는 요소가 없으면 모달이 정해 준 자리로 간다', () => {
    render(
      <Modal open onClose={() => {}}>
        <Modal.Title>안내</Modal.Title>
        <Tooltip rootId='없는-자리' popover={<span>모달 안으로</span>}>
          <button type='button'>삭제</button>
        </Tooltip>
      </Modal>,
    );
    fireEvent.mouseEnter(screen.getByRole('button', { name: '삭제' }));

    expect(dialog().contains(screen.getByText('모달 안으로'))).toBe(true);
  });
});
