/**
 * Characterization pin for Modal.
 *
 * Records what Modal does TODAY so a structural refactor can prove it changed
 * nothing. Modal is a controlled wrapper over the native `<dialog>`. The
 * element holds open and closed, the caller holds the `open` prop, and the
 * native `close` event carries every close back to the caller. Every pin here
 * reads what a caller can read: the element's `open` property, its attributes,
 * and the `onClose` callback. None of them reach into Modal's internals.
 *
 * NOT PINNED HERE, needs a real browser: Esc, the back gesture, light dismiss
 * from `closedby="any"`, the backdrop, focus containment, focus return to the
 * invoker, `inert` on the page behind, and scroll containment. jsdom implements
 * none of them, and `setupTests.ts` only stands in for `showModal()`, `show()`
 * and `close()`. A pin here would report coverage that does not exist.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, useState } from 'react';
import { Modal } from '../../src/Modal';
import { ModalClosedBy } from '../../src/Modal';

const dialog = () => document.querySelector('dialog') as HTMLDialogElement;

function TitledHarness({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose}>
      <Modal.Title>삭제할까요?</Modal.Title>
      <p>되돌릴 수 없습니다.</p>
      <Modal.Close>취소</Modal.Close>
    </Modal>
  );
}

/** The caller the docs ask for: `onClose` lowers `open`. */
function SelfClosingHarness({
  closedBy,
  onClose,
}: {
  closedBy?: ModalClosedBy;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(true);
  return (
    <Modal
      open={open}
      closedBy={closedBy}
      onClose={() => {
        onClose?.();
        setOpen(false);
      }}
    >
      <Modal.Title>삭제할까요?</Modal.Title>
      <Modal.Close>취소</Modal.Close>
    </Modal>
  );
}

describe('Modal — the open prop drives the element', () => {
  test('a Modal rendered closed leaves the dialog closed', () => {
    render(<TitledHarness open={false} onClose={() => {}} />);

    expect(dialog().open).toBe(false);
  });

  test('flipping open to true opens the dialog', () => {
    const { rerender } = render(<TitledHarness open={false} onClose={() => {}} />);

    rerender(<TitledHarness open onClose={() => {}} />);

    expect(dialog().open).toBe(true);
  });

  test('flipping open to false closes the dialog', () => {
    const { rerender } = render(<TitledHarness open onClose={() => {}} />);
    expect(dialog().open).toBe(true);

    rerender(<TitledHarness open={false} onClose={() => {}} />);

    expect(dialog().open).toBe(false);
  });

  test('a Modal rendered open is already open on first paint', () => {
    render(<TitledHarness open onClose={() => {}} />);

    expect(dialog().open).toBe(true);
  });

  test('an open dialog is the dialog role', () => {
    render(<TitledHarness open onClose={() => {}} />);

    expect(screen.getByRole('dialog')).toBe(dialog());
  });
});

describe('Modal — every way of closing arrives as onClose', () => {
  test('the native close event reaches onClose', () => {
    const onClose = jest.fn();
    render(<TitledHarness open onClose={onClose} />);

    fireEvent(dialog(), new Event('close'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('Modal.Close closes the dialog and reports it', () => {
    const onClose = jest.fn();
    render(<SelfClosingHarness onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: '취소' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBe(false);
  });

  test('Modal.Close is a plain button that never submits', () => {
    render(<TitledHarness open onClose={() => {}} />);

    expect(screen.getByRole('button', { name: '취소' })).toHaveAttribute('type', 'button');
  });

  test('a caller onClick on Modal.Close runs AND the dialog still closes', () => {
    const seen: string[] = [];
    function Harness() {
      const [open, setOpen] = useState(true);
      return (
        <Modal open={open} onClose={() => setOpen(false)}>
          <Modal.Title>제목</Modal.Title>
          <Modal.Close onClick={() => seen.push('caller')}>취소</Modal.Close>
        </Modal>
      );
    }
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: '취소' }));

    expect(seen).toEqual(['caller']);
    expect(dialog().open).toBe(false);
  });

  test('the caller lowering open also reports onClose, and settles closed', () => {
    const onClose = jest.fn();
    const { rerender } = render(<TitledHarness open onClose={onClose} />);

    rerender(<TitledHarness open={false} onClose={onClose} />);

    // close() fires the close event, so a caller that already lowered `open`
    // receives it once more. Setting false again produces the same state.
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog().open).toBe(false);
  });

  test('closing an already closed Modal reports nothing', () => {
    const onClose = jest.fn();
    const { rerender } = render(<TitledHarness open={false} onClose={onClose} />);

    rerender(<TitledHarness open={false} onClose={onClose} />);

    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('Modal — the accessible name', () => {
  test('aria-labelledby points at the Modal.Title', () => {
    render(<TitledHarness open onClose={() => {}} />);

    const title = screen.getByText('삭제할까요?');
    expect(title.id).toBeTruthy();
    expect(dialog()).toHaveAttribute('aria-labelledby', title.id);
  });

  test('Modal.Title is a level 1 heading', () => {
    render(<TitledHarness open onClose={() => {}} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('삭제할까요?');
  });

  test('a Modal with no Title carries no aria-labelledby', () => {
    render(
      <Modal open onClose={() => {}} aria-label="삭제 확인">
        <p>되돌릴 수 없습니다.</p>
      </Modal>,
    );

    expect(dialog()).not.toHaveAttribute('aria-labelledby');
    expect(dialog()).toHaveAttribute('aria-label', '삭제 확인');
  });

  test('a caller aria-labelledby survives when there is no Title', () => {
    render(
      <>
        <h2 id="outside-title">바깥 제목</h2>
        <Modal open onClose={() => {}} aria-labelledby="outside-title">
          <p>본문</p>
        </Modal>
      </>,
    );

    expect(dialog()).toHaveAttribute('aria-labelledby', 'outside-title');
  });

  test('the Title wins over a caller aria-labelledby', () => {
    render(
      <>
        <h2 id="outside-title">바깥 제목</h2>
        <Modal open onClose={() => {}} aria-labelledby="outside-title">
          <Modal.Title>안쪽 제목</Modal.Title>
        </Modal>
      </>,
    );

    expect(dialog()).toHaveAttribute('aria-labelledby', screen.getByText('안쪽 제목').id);
  });

  test('Modal.Title outside a Modal says so', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<Modal.Title>떠돌이</Modal.Title>)).toThrow(
      'Modal components must be used within <Modal>',
    );

    quiet.mockRestore();
  });
});

describe('Modal — closedBy reaches the element', () => {
  test('the default is closerequest, the modal default', () => {
    render(<TitledHarness open onClose={() => {}} />);

    expect(dialog()).toHaveAttribute('closedby', 'closerequest');
  });

  test.each<ModalClosedBy>(['any', 'closerequest', 'none'])(
    'closedBy=%s is written out',
    (value) => {
      render(<SelfClosingHarness closedBy={value} />);

      expect(dialog()).toHaveAttribute('closedby', value);
    },
  );
});

describe('Modal — the dialog is never opened twice', () => {
  test('re-rendering while already open does not throw', () => {
    const { rerender } = render(<TitledHarness open onClose={() => {}} />);

    expect(() => rerender(<TitledHarness open onClose={() => {}} />)).not.toThrow();
    expect(dialog().open).toBe(true);
  });

  test('StrictMode, which runs every effect twice, does not throw', () => {
    expect(() =>
      render(
        <StrictMode>
          <TitledHarness open onClose={() => {}} />
        </StrictMode>,
      ),
    ).not.toThrow();

    expect(dialog().open).toBe(true);
  });

  test('showModal on an already open dialog would otherwise throw', () => {
    // Pins the premise the `!el.open` check exists for. If this stops throwing,
    // the StrictMode pin above verifies nothing and both should be revisited.
    render(<TitledHarness open onClose={() => {}} />);

    expect(() => dialog().showModal()).toThrow();
  });
});

describe('Modal — caller props compose with internal behaviour', () => {
  test('a caller className lands on the dialog', () => {
    render(
      <Modal open onClose={() => {}} className="md-modal" aria-label="제목">
        <p>본문</p>
      </Modal>,
    );

    expect(dialog()).toHaveClass('md-modal');
  });

  test('children stay mounted while the Modal is closed', () => {
    render(<TitledHarness open={false} onClose={() => {}} />);

    expect(dialog()).toHaveTextContent('되돌릴 수 없습니다.');
  });
});
