import { InputHTMLAttributes, ReactNode } from 'react';

/**
 * BooleanInput 루트 컴포넌트 props
 *
 * variant가 커스터마이즈 prop의 모양을 결정한다. 체크박스인데 스위치
 * 치수나 트랙 class를 넘기거나, 스위치인데 checkboxInput을 넘기는 상태는
 * 표현되지 않는다.
 *
 * - checkbox: 기본 체크박스 형태
 * - switch: 토글 스위치 형태
 */
interface BooleanInputBaseProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /**
   * 라벨 텍스트
   */
  label?: string;
}

export interface BooleanInputCheckboxProps extends BooleanInputBaseProps {
  /** @default 'checkbox' */
  variant?: 'checkbox';

  /**
   * checkbox 커스텀 UI
   *
   * 값이 비어 있으면 기본 `<input type="checkbox" />`를 그대로 사용합니다.
   */
  checkboxInput?:
    | ReactNode
    | ((state: {
        checked: boolean;
        disabled: boolean;
      }) => ReactNode);
}

export interface BooleanInputSwitchProps extends BooleanInputBaseProps {
  variant: 'switch';

  /**
   * 스위치 트랙 너비(px)
   *
   * @default 40
   */
  switchWidth?: number;

  /**
   * 스위치 트랙 높이(px)
   *
   * @default 22
   */
  switchHeight?: number;

  /**
   * 스위치 thumb 크기(px)
   *
   * @default 18
   */
  thumbSize?: number;

  /**
   * 스위치 활성 상태 배경색
   *
   * @default '#5f5f5f'
   */
  switchActiveColor?: string;

  /**
   * 스위치 비활성 상태 배경색
   *
   * @default '#c3c3c3'
   */
  switchInactiveColor?: string;

  /**
   * 스위치 기본 thumb 색상
   *
   * `switchThumb`이 없을 때 사용됩니다.
   *
   * @default '#ffffff'
   */
  switchThumbColor?: string;

  /**
   * 스위치 thumb 커스텀 UI
   *
   * 값이 비어 있으면 기본 원형 thumb를 사용합니다.
   */
  switchThumb?:
    | ReactNode
    | ((state: {
        checked: boolean;
        disabled: boolean;
      }) => ReactNode);

  /**
   * 스위치 트랙에 붙는 class
   *
   * `className`은 숨겨진 `<input>`으로 가기 때문에, 눈에 보이는 트랙을
   * CSS 클래스로 꾸미려면 이 prop이 필요합니다.
   */
  trackClassName?: string;

  /**
   * 스위치 thumb에 붙는 class
   */
  thumbClassName?: string;
}

export type BooleanInputProps = BooleanInputCheckboxProps | BooleanInputSwitchProps;
