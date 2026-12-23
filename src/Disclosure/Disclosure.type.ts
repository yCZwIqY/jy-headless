import { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

/**
 * Disclosure 루트 컴포넌트 props
 *
 * DOM을 만들지 않는다. Context만 내려주므로 버튼과 패널을 어떻게 배치할지는
 * 호출자가 정한다.
 */
export interface DisclosureProps {
  /** 패널이 펼쳐져 있는지 */
  open: boolean;

  /**
   * 펼침 상태가 바뀔 때 호출. 인자는 바뀐 뒤의 값이다
   *
   * 버튼은 둘 다를 한 경로로 보내므로, 접을 때는 `false`가 온다.
   */
  onOpenChange: (open: boolean) => void;

  /** Disclosure.Button과 Disclosure.Panel을 포함하는 children */
  children: ReactNode;
}

/**
 * 펼침 버튼 props
 *
 * 네이티브 `<button type="button">`이라 `disabled`를 비롯한 button 속성이 그대로
 * 통한다.
 */
export interface DisclosureButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 버튼에 표시할 내용 */
  children: ReactNode;
}

/**
 * 패널 props
 *
 * 접혀 있어도 mount된 채로 남고 `hidden` 속성만 붙는다. 그래서 `children`은
 * 접힌 동안에도 계속 그려진다.
 */
export interface DisclosurePanelProps extends HTMLAttributes<HTMLDivElement> {
  /** 패널에 그릴 내용 */
  children: ReactNode;
}
