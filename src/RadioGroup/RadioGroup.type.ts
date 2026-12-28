import { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

/**
 * 항목이 놓인 방향
 *
 * 방향이 곧 방향키다. `vertical`은 ↑↓로, `horizontal`은 ←→로 움직인다.
 */
export type RadioGroupOrientation = 'vertical' | 'horizontal';

/**
 * RadioGroup 루트 props
 *
 * `role="radiogroup"`인 `<div>`를 직접 그린다. 그 div에는 내용으로 붙는 이름이
 * 없으므로 **호출자가 `aria-label`이나 `aria-labelledby`를 줘야 한다.**
 *
 * DOM의 `onChange`는 이름이 겹쳐서 뺐다. 여기서 `onChange`는 고른 값을 받는
 * 콜백이지 form 이벤트 핸들러가 아니다.
 */
export interface RadioGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /**
   * 체크된 항목의 값. 아무것도 고르지 않았으면 `null`
   *
   * `RadioGroup.Item` 중 하나의 `value`와 같거나 `null`이어야 한다. `null`이
   * 아니면서 어느 항목과도 맞지 않으면 tab stop을 가진 항목이 없어 Tab 키로
   * 그룹에 들어갈 수 없다.
   */
  value: string | null;

  /** 체크가 바뀔 때 호출. 같은 값이 다시 선택되면 호출되지 않는다 */
  onChange: (value: string) => void;

  /**
   * 라디오 목록은 세로로 쌓이는 쪽이 흔하므로 기본값이 `vertical`이다.
   * 기본값이 `horizontal`인 `Tabs`와 반대다.
   *
   * @default 'vertical'
   */
  orientation?: RadioGroupOrientation;

  /** RadioGroup.Item과 그 사이에 둘 임의의 내용 */
  children: ReactNode;
}

/**
 * 개별 라디오 props
 */
export interface RadioGroupItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 이 항목의 값. 체크되면 이 값이 `onChange`로 간다 */
  value: string;

  /**
   * 고를 수 없는 항목으로 표시한다
   *
   * 네이티브 `disabled` 속성은 붙지 않고 `aria-disabled`가 붙는다. 네이티브
   * 속성을 쓰면 항목이 포커스를 받지 못해, 스크린 리더 사용자가 목록을 훑다가
   * 그 선택지가 있다는 사실 자체를 모르게 된다.
   */
  disabled?: boolean;

  /** 항목에 표시할 내용 */
  children: ReactNode;
}
