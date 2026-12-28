import { HTMLAttributes, ReactNode } from 'react';
import { Direction } from '../hooks/usePortal.js';

/**
 * Select 루트 컴포넌트 props
 *
 * multiple 여부가 value와 onChange의 모양을 결정한다. 단일 선택인데
 * 배열을 다루거나, 다중 선택인데 값 하나만 받는 상태는 표현되지 않는다.
 */
interface SelectBaseProps {
  /** Select.Trigger / Select.Options 등을 포함하는 children */
  children: ReactNode;
}

export interface SelectSingleProps extends SelectBaseProps {
  /** @default false */
  multiple?: false;

  /** 선택된 값. 아직 고르지 않았으면 null */
  value: string | null;

  /** 값이 바뀔 때 호출 */
  onChange: (value: string) => void;
}

export interface SelectMultipleProps extends SelectBaseProps {
  multiple: true;

  /** 선택된 값 목록 */
  value: string[];

  /** 값이 바뀔 때 호출 */
  onChange: (value: string[]) => void;
}

export type SelectProps = SelectSingleProps | SelectMultipleProps;

/**
 * Options 컨테이너 props
 */
export interface SelectOptionsProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * 목록이 트리거의 어느 쪽에 설지 정합니다.
   *
   * `bottom`과 `top`은 가로로 트리거 가운데에 맞춥니다. 끝을 맞추려면
   * `bottom-left`처럼 끝을 붙인 값을 쓰세요.
   *
   * @default 'bottom'
   */
  direction?: Direction;

  /**
   * 트리거와 목록 사이의 거리입니다. 단위는 픽셀입니다.
   *
   * 어느 방향이든 목록을 트리거에서 밀어내고, 가운데 정렬에는 끼어들지 않습니다.
   *
   * @default 4
   */
  gap?: number;

  /**
   * 목록이 트리거 아래에 다 들어가지 않으면 위로 뒤집습니다.
   *
   * 뒤집어도 화면을 벗어나면 원래 방향에 그대로 둡니다. 열리는 방향에 맞춰
   * 애니메이션이나 화살표를 직접 그린다면, 방향이 말없이 바뀌지 않도록
   * 꺼 두세요.
   *
   * @default true
   */
  autoFlip?: boolean;
}

/**
 * 개별 Option props
 */
export interface SelectOptionProps extends HTMLAttributes<HTMLDivElement> {
  /** 옵션의 실제 값 */
  value: string;

  /** 비활성화 여부 */
  disabled?: boolean;

  /** 표시될 내용 */
  children: ReactNode;
}

/**
 * Trigger 버튼 props
 */
export interface SelectTriggerProps extends HTMLAttributes<HTMLDivElement> {}
