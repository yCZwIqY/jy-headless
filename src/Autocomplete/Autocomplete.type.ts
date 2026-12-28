import { HTMLAttributes, ReactNode } from 'react';
import { Direction } from '../hooks/usePortal.js';
import { TextInputProps } from '../Input/TextInput.type.js';

export type AutocompleteItem = {
  value: string;
  label: string;
  disabled?: boolean;
};

export interface AutocompleteProps {
  value: string | null;
  onChange: (v: string | null) => void;

  inputValue?: string;
  onInputChange?: (v: string) => void;

  disabled?: boolean;

  /** 옵션 필터 커스터마이즈 */
  filterFn?: (item: AutocompleteItem, query: string) => boolean;

  children: ReactNode;
}

export interface AutocompleteInputProps extends TextInputProps {
  /** label 연결용 (없으면 aria-label 필수) */
  'aria-label'?: string;
}

interface AutocompleteOptionsBaseProps extends HTMLAttributes<HTMLDivElement> {
  /** virtualization 옵션 */
  itemHeight?: number; // px
  maxVisibleItems?: number; // 화면에 최대 몇 개 보여줄지
  overscan?: number; // 위/아래 여분 렌더 수

  /**
   * 목록이 입력란의 어느 쪽에 설지 정합니다.
   *
   * `bottom`과 `top`은 가로로 입력란 가운데에 맞춥니다. 끝을 맞추려면
   * `bottom-left`처럼 끝을 붙인 값을 쓰세요.
   *
   * @default 'bottom'
   */
  direction?: Direction;

  /**
   * 입력란과 목록 사이의 거리입니다. 단위는 픽셀입니다.
   *
   * 어느 방향이든 목록을 입력란에서 밀어내고, 가운데 정렬에는 끼어들지 않습니다.
   *
   * @default 4
   */
  gap?: number;

  /**
   * 목록이 입력란 아래에 다 들어가지 않으면 위로 뒤집습니다.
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
 * items 모드. 데이터를 넘기고 렌더를 위임한다. 가상화가 적용된다.
 *
 * items만 넘기고 renderItem을 빠뜨리면 아무것도 그려지지 않으므로
 * 둘을 함께 요구한다.
 */
export interface AutocompleteItemsOptionsProps extends AutocompleteOptionsBaseProps {
  items: AutocompleteItem[];
  renderItem: (item: AutocompleteItem) => ReactNode;
  children?: never;
}

/** children 모드. Autocomplete.Option을 직접 나열한다. 소규모 목록용이다. */
export interface AutocompleteChildrenOptionsProps extends AutocompleteOptionsBaseProps {
  items?: never;
  renderItem?: never;
  children: ReactNode;
}

export type AutocompleteOptionsProps =
  | AutocompleteItemsOptionsProps
  | AutocompleteChildrenOptionsProps;

export interface AutocompleteOptionProps extends HTMLAttributes<HTMLDivElement> {
  /** children 모드(비가상화) */
  value: string;
  label: string;
  disabled?: boolean;
}
