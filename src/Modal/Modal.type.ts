import { ButtonHTMLAttributes, DialogHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

/**
 * 모달을 닫을 수 있는 조작. 네이티브 `closedby` 속성에 그대로 들어갑니다.
 *
 * - `closerequest`: Esc 키와 모바일 뒤로 가기 제스처로 닫힙니다. 모달의 기본값입니다.
 * - `any`: 위에 더해 모달 바깥을 눌러도 닫힙니다.
 * - `none`: `open`을 false로 내릴 때만 닫힙니다.
 */
export type ModalClosedBy = 'any' | 'closerequest' | 'none';

/**
 * Modal 루트 props
 *
 * `DialogHTMLAttributes`를 확장하되 네 가지는 받지 않습니다.
 *
 * - `open` 속성: 이 속성으로 연 dialog는 `showModal()`을 거치지 않아 top layer,
 *   배경 inert, 포커스 가둠, `::backdrop`이 모두 빠집니다. 아래 `open` prop을 쓰세요.
 * - `onClose` 이벤트: 아래 `onClose`가 같은 자리를 씁니다.
 * - `closedby` 속성: 아래 `closedBy`가 같은 속성에 씁니다.
 * - `title`: HTML `title`은 툴팁이고 `Modal.Title`과 이름이 겹칩니다.
 */
export interface ModalProps extends Omit<
  DialogHTMLAttributes<HTMLDialogElement>,
  'open' | 'onClose' | 'title' | 'closedby'
> {
  /** 열림 여부. true면 `showModal()`, false면 `close()`로 번역됩니다 */
  open: boolean;

  /**
   * 모달이 닫혔을 때 호출됩니다.
   *
   * Esc 키, 바깥 클릭, `Modal.Close`, 뒤로 가기 제스처가 모두 네이티브 close
   * 이벤트 하나를 거쳐 여기로 옵니다.
   *
   * 여기서 `open`을 false로 내리세요. 내리지 않으면 화면은 닫혔는데 prop만 열린
   * 상태로 남습니다.
   */
  onClose: () => void;

  /**
   * 모달을 닫을 수 있는 조작
   * @default 'closerequest'
   */
  closedBy?: ModalClosedBy;

  /** `Modal.Title`, `Modal.Close`를 포함하는 모달 내용 */
  children: ReactNode;
}

/**
 * Modal.Title props
 *
 * `id`는 받지 않습니다. dialog의 `aria-labelledby`가 가리킬 id는 Modal 루트가
 * `useId`로 만들어 지정합니다. 호출자가 덮으면 이름 연결이 끊어집니다.
 */
export interface ModalTitleProps extends Omit<HTMLAttributes<HTMLHeadingElement>, 'id'> {
  /** 제목으로 표시할 내용 */
  children: ReactNode;
}

/**
 * Modal.Close props
 *
 * `type`은 받지 않습니다. 항상 `button`입니다. 모달 안에 폼이 있을 때 `submit`이면
 * 닫으려는 클릭이 폼을 제출합니다.
 */
export interface ModalCloseProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** 버튼에 표시할 내용 */
  children: ReactNode;
}
