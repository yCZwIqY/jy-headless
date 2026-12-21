import { HTMLAttributes, ReactNode } from 'react';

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
export interface SelectOptionsProps extends HTMLAttributes<HTMLDivElement> {}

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
