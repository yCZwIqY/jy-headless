import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { PortalRootProvider } from '../hooks/portalRoot.js';
import { ModalCloseProps, ModalProps, ModalTitleProps } from './Modal.type.js';

/**
 * Modal 내부 공유용 Context
 *
 * 열림 여부는 여기 없습니다. dialog 엘리먼트가 가지고 있고, 이 Context는 루트와
 * 자식이 주고받아야 하는 값만 나릅니다.
 */
type ModalContextValue = {
  /** 제목의 id. dialog의 aria-labelledby가 이 값을 가리킨다 */
  titleId: string;

  /**
   * 제목이 mount됐음을 루트에 알린다. 살아 있는 제목이 하나라도 있는 동안
   * dialog에 aria-labelledby가 붙는다
   */
  registerTitle: () => void;

  /** 제목이 unmount됐음을 루트에 알린다. 마지막 하나가 빠지면 이름을 내려놓는다 */
  unregisterTitle: () => void;

  /** 닫기를 요청한다. 실제로 닫는 것은 네이티브 close()다 */
  requestClose: () => void;
};

const ModalContext = createContext<ModalContextValue | null>(null);

/**
 * Modal Context 접근 훅
 *
 * 내보내지 않는다. 담긴 넷 중 `titleId`와 `registerTitle`과 `unregisterTitle`은
 * `Modal.Title`이 루트와 주고받는 전용 프로토콜이라 바깥에서 부를 일이 없다.
 * 남는 `requestClose`는 `Modal.Close`가 이미 하는 일이다.
 *
 * @throws Modal 외부에서 사용할 경우 에러
 */
const useModalContext = () => {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error('Modal components must be used within <Modal>');
  return ctx;
};

/**
 * Modal 루트 컨테이너
 *
 * - `<dialog>`를 직접 렌더링하고 `showModal()`로 연다
 * - Context Provider 역할
 *
 * 포털은 쓰지 않는다. `showModal()`이 엘리먼트를 top layer로 올리므로 DOM 트리의
 * 어느 위치에 있든 페이지 전체를 덮는다.
 *
 * 같은 top layer 때문에 자손의 떠 있는 레이어는 이 dialog 안에 mount시킨다.
 * `PortalRootProvider`가 그 통로다. body에 띄우면 목록이 DOM에 있고 크기도 있는데
 * 모달에 완전히 가려 보이지도 눌리지도 않는다.
 *
 * 대가가 둘 있고, 둘 다 호출자 몫이다. 브라우저가 `dialog`에 거는 기본값이
 * `overflow: auto`라, 모달 밖으로 나가는 목록은 잘리고 모달이 그만큼 스크롤된다.
 * 벗어나 떠야 하면 `overflow: visible`을 직접 준다. 그리고 `usePortal`의 autoFlip은
 * 뷰포트를 재지 이 dialog를 재지 않아서, 모달 아래쪽 끝을 피해 뒤집지는 않는다.
 */
const ModalContainer = ({
  open,
  onClose,
  closedBy = 'closerequest',
  children,
  ...props
}: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const [titleCount, setTitleCount] = useState(0);

  // dialog 요소를 ref와 state 양쪽에 둔다. effect들은 ref를 읽으면 되지만,
  // 자손에게 내려보내는 mount 자리는 요소가 붙는 렌더에 값이 바뀌어야 해서
  // state여야 한다. ref만 두면 첫 렌더의 null이 그대로 내려가고, 그 뒤 요소가
  // 붙어도 자손은 다시 그려질 이유가 없어 영영 body에 mount된다.
  //
  // 쓰는 쪽이 이 콜백 하나뿐이라 둘이 어긋날 수 없다.
  const [dialogEl, setDialogEl] = useState<HTMLDialogElement | null>(null);
  const attachDialog = useCallback((el: HTMLDialogElement | null) => {
    dialogRef.current = el;
    setDialogEl(el);
  }, []);

  // 열림/닫힘의 주인은 dialog 엘리먼트 하나다. 같은 값을 React state로 한 번 더
  // 두면 Esc나 바깥 클릭처럼 브라우저가 단독으로 닫는 경로에서 두 값이 어긋난다.
  // prop에서 DOM 방향으로만 반영하고, 반대 방향은 close 이벤트로만 받는다.
  //
  // `!el.open` 검사는 필수다. 이미 열린 dialog에 showModal()을 부르면
  // InvalidStateError가 난다. effect를 두 번 실행하는 StrictMode에서는 이 검사가
  // 없으면 처음 열릴 때 바로 예외가 난다.
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);

  // Safari에는 closedby가 없다. 없는 브라우저에서는 바깥 클릭만 빠지므로 그만큼만
  // 직접 구현한다.
  //
  // event.target으로 판정하면 안 된다. dialog의 padding이나 자식 사이의 빈 곳을
  // 눌러도 target은 dialog 자신이라, 내용 위를 눌렀는데도 닫힌다. 포인터 좌표를
  // getBoundingClientRect()와 비교해야 바깥인지 알 수 있다.
  //
  // 누른 지점과 뗀 지점이 둘 다 바깥일 때만 닫는다. 내용에서 시작한 텍스트 드래그가
  // 바깥에서 끝났을 때 닫히면 선택한 텍스트가 사라진다.
  useEffect(() => {
    const el = dialogRef.current;
    if (!el || closedBy !== 'any') return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) el.close();
    };

    el.addEventListener('pointerdown', handlePointerDown);
    el.addEventListener('pointerup', handlePointerUp);
    return () => {
      el.removeEventListener('pointerdown', handlePointerDown);
      el.removeEventListener('pointerup', handlePointerUp);
    };
  }, [closedBy]);

  // boolean이 아니라 수를 센다. Title이 둘일 때 하나가 빠지면 boolean은 남은
  // 제목을 두고도 이름을 내려놓고, mount와 unmount를 번갈아 두 번 도는
  // StrictMode에서는 마지막 상태가 어긋난다. 수는 둘 다 자연히 맞는다.
  //
  // 두 콜백의 정체성은 고정한다. Title의 effect가 이 값을 dep으로 보므로,
  // 매 렌더 새 함수를 주면 effect가 다시 돌며 등록과 해제를 되풀이한다.
  const registerTitle = useCallback(() => setTitleCount((n) => n + 1), []);
  const unregisterTitle = useCallback(() => setTitleCount((n) => n - 1), []);

  // 닫는 경로를 close() 하나로 모은다. 여기서 onClose를 직접 부르면 Esc로 닫을
  // 때와 버튼으로 닫을 때가 다른 경로가 되고, 한쪽만 고치는 버그가 생긴다.
  const requestClose = useCallback(() => dialogRef.current?.close(), []);

  // 호출자가 open을 false로 내리면 위 effect가 close()를 부르고, 그 close 이벤트가
  // onClose를 한 번 더 호출한다. 호출자는 이미 false인 값을 다시 false로 두므로
  // 결과는 같다.
  return (
    <dialog
      {...props}
      ref={attachDialog}
      closedby={closedBy}
      aria-labelledby={titleCount > 0 ? titleId : props['aria-labelledby']}
      onClose={onClose}
    >
      {/*
       * 자손의 떠 있는 레이어를 이 dialog 안에 mount시킨다. showModal()로 연
       * dialog는 top layer에 올라가고, body에 mount된 레이어는 거기에 닿지
       * 못한다. 모달 안의 Select가 목록을 body에 띄우면 그 목록은 DOM에 있고
       * 크기도 있는데 모달에 완전히 가려, 눌리지도 보이지도 않는다.
       */}
      <PortalRootProvider value={dialogEl}>
        <ModalContext.Provider value={{ titleId, registerTitle, unregisterTitle, requestClose }}>
          {children}
        </ModalContext.Provider>
      </PortalRootProvider>
    </dialog>
  );
};

/**
 * 모달 제목
 *
 * `<h1>`으로 렌더링됩니다. 모달이 열리면 그 안쪽이 heading 스코프의 시작이라
 * 제목은 1단계입니다.
 *
 * mount될 때 루트에 알리고 unmount될 때 거둡니다. 살아 있는 Title이 하나라도
 * 있는 동안만 dialog에 `aria-labelledby`가 붙으므로, 조건부로 넣고 빼도 이름이
 * 사라진 요소를 가리키지 않습니다. Title이 없는 동안에는 호출자가 넘긴
 * `aria-labelledby`가 다시 쓰입니다.
 *
 * 한 Modal에 Title은 하나만 두세요. 둘을 두면 같은 id를 가진 요소가 둘이 됩니다.
 */
const Title = ({ children, ...props }: ModalTitleProps) => {
  const { titleId, registerTitle, unregisterTitle } = useModalContext();

  useEffect(() => {
    registerTitle();
    return () => unregisterTitle();
  }, [registerTitle, unregisterTitle]);

  return (
    <h1 {...props} id={titleId}>
      {children}
    </h1>
  );
};

/**
 * 모달을 닫는 버튼
 *
 * 네이티브 `<button type="button">`으로 렌더링됩니다. 직접 닫지 않고 dialog의
 * `close()`를 호출하므로, Esc나 바깥 클릭과 같은 경로로 `onClose`가 한 번
 * 호출됩니다.
 */
const Close = ({ children, onClick, ...props }: ModalCloseProps) => {
  const { requestClose } = useModalContext();

  return (
    <button
      {...props}
      type="button"
      onClick={(e) => {
        requestClose();
        onClick?.(e);
      }}
    >
      {children}
    </button>
  );
};

/**
 * Compound Modal 컴포넌트
 *
 * 네이티브 `<dialog>`를 `showModal()`로 엽니다. top layer 배치, 배경 inert 처리,
 * 포커스 가둠, `::backdrop`, Esc 키와 뒤로 가기 제스처, 닫은 뒤 포커스 복귀는
 * 모두 브라우저가 처리합니다. 그래서 이 컴포넌트에는 `role="dialog"`,
 * `aria-modal`, 포커스 트랩, `inert` 토글, Esc 키 핸들러가 없습니다. 직접 넣으면
 * 브라우저 동작과 충돌합니다.
 *
 * - 이름: `Modal.Title`을 넣으면 dialog에 `aria-labelledby`가 붙습니다.
 *   **Title을 두지 않는다면 `aria-label`을 직접 넘기세요.** 이름이 없는 모달은
 *   스크린 리더가 "dialog"로만 읽습니다.
 * - 첫 포커스: 원하는 요소에 `autoFocus`를 거세요. 삭제처럼 되돌릴 수 없는
 *   모달이면 취소 쪽에 겁니다.
 * - 배경 스크롤: CSS로 막습니다. `dialog:modal { overscroll-behavior: contain }`과
 *   `dialog::backdrop { overflow: hidden; overscroll-behavior: contain }`을 쓰세요.
 *   `html`이나 `body`에 `overflow: hidden`을 걸면 스크롤바가 사라지면서 페이지가
 *   가로로 흔들립니다.
 *
 * 사용 예시:
 *
 * @example
 * <Modal open={open} onClose={() => setOpen(false)} closedBy="any">
 *   <Modal.Title>삭제할까요?</Modal.Title>
 *   <p>되돌릴 수 없습니다.</p>
 *   <Modal.Close autoFocus>취소</Modal.Close>
 * </Modal>
 */
export const Modal = Object.assign(ModalContainer, {
  Title,
  Close,
});
