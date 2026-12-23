import '@testing-library/jest-dom';

/**
 * 테스트 환경 전용 <dialog> 보강. 라이브러리가 배포하는 polyfill이 아니므로
 * 이 코드를 src/로 옮기지 않는다. 브라우저에는 모두 네이티브로 있다.
 *
 * jest-environment-jsdom 30의 HTMLDialogElement.prototype에는 constructor와
 * open만 있다. showModal, show, close가 없어서 네이티브 <dialog>를 쓰는
 * 컴포넌트는 "showModal is not a function"으로 실패한다.
 *
 * 재현하는 범위는 open 토글, close 이벤트, 그리고 이미 열린 dialog에
 * showModal()을 부를 때의 InvalidStateError까지다. 마지막 항목이 없으면
 * 컴포넌트의 `!el.open` 검사가 테스트에서 검증되지 않는다.
 *
 * top layer, inert, 포커스 가둠, ::backdrop, Esc는 재현하지 않는다. 그 동작들은
 * 실제 브라우저에서 확인한다.
 */
const dialogPrototype = globalThis.HTMLDialogElement?.prototype;

if (dialogPrototype) {
  if (typeof dialogPrototype.showModal !== 'function') {
    dialogPrototype.showModal = function showModal(this: HTMLDialogElement) {
      if (this.open) {
        throw new DOMException(
          "Failed to execute 'showModal' on 'HTMLDialogElement': The element already has an 'open' attribute, and therefore cannot be opened modally.",
          'InvalidStateError',
        );
      }
      this.open = true;
    };
  }

  if (typeof dialogPrototype.show !== 'function') {
    dialogPrototype.show = function show(this: HTMLDialogElement) {
      this.open = true;
    };
  }

  if (typeof dialogPrototype.close !== 'function') {
    dialogPrototype.close = function close(this: HTMLDialogElement, returnValue?: string) {
      if (!this.open) return;
      if (returnValue !== undefined) this.returnValue = returnValue;
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  }
}

Object.defineProperty(self, 'crypto', {
  value: {
    randomUUID: () =>
      'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      })
  },
});

