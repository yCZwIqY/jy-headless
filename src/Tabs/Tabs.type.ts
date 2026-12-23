import { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

/**
 * 탭 목록이 놓인 방향
 *
 * 방향이 곧 방향키다. `horizontal`은 ←→로, `vertical`은 ↑↓로 움직인다.
 */
export type TabsOrientation = 'horizontal' | 'vertical';

/**
 * 포커스가 옮겨 갈 때 선택까지 함께 바뀌는지
 *
 * `automatic`은 방향키로 포커스를 옮기는 즉시 그 탭을 선택한다.
 * `manual`은 포커스만 옮기고, Enter나 Space를 눌러야 선택이 바뀐다.
 * 패널을 그리는 비용이 큰 경우에 `manual`을 쓴다. 선택되지 않은 패널은
 * mount되지 않으므로, 방향키로 훑고 지나가는 동안 그 비용이 들지 않는다.
 */
export type TabsActivationMode = 'automatic' | 'manual';

/**
 * Tabs 루트 컴포넌트 props
 *
 * DOM을 만들지 않는다. Context만 내려주므로 바깥 레이아웃은 호출자가 정한다.
 */
export interface TabsProps {
  /**
   * 선택된 탭의 값
   *
   * `Tabs.Tab` 중 하나의 `value`와 같아야 한다. 어느 것과도 맞지 않으면
   * tab stop을 가진 탭이 없어 Tab 키로 목록에 들어갈 수 없다.
   */
  value: string;

  /** 선택이 바뀔 때 호출. 같은 값이 다시 선택되면 호출되지 않는다 */
  onChange: (value: string) => void;

  /** @default 'horizontal' */
  orientation?: TabsOrientation;

  /** @default 'automatic' */
  activationMode?: TabsActivationMode;

  /** Tabs.List / Tabs.Panel 등을 포함하는 children */
  children: ReactNode;
}

/**
 * 탭 목록 props
 *
 * `role="tablist"`에는 내용으로 붙는 이름이 없다. **호출자가 `aria-label`이나
 * `aria-labelledby`를 줘야 한다.**
 */
export interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  /** Tabs.Tab과 그 사이에 둘 임의의 내용 */
  children: ReactNode;
}

/**
 * 개별 탭 props
 */
export interface TabsTabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 이 탭의 값. 같은 값을 가진 Tabs.Panel과 짝이 된다 */
  value: string;

  /**
   * 고를 수 없는 탭으로 표시한다
   *
   * 네이티브 `disabled` 속성은 붙지 않고 `aria-disabled`가 붙는다. 네이티브
   * 속성을 쓰면 탭이 포커스를 받지 못해, 스크린 리더 사용자가 목록을 훑다가
   * 그 탭이 있다는 사실 자체를 모르게 된다.
   */
  disabled?: boolean;

  /** 탭에 표시할 내용 */
  children: ReactNode;
}

/**
 * 탭 패널 props
 */
export interface TabsPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** 이 패널을 여는 탭의 값 */
  value: string;

  /** 선택됐을 때 그릴 내용 */
  children: ReactNode;
}
