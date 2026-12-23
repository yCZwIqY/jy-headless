import { ReactNode } from 'react';
import { Direction } from '../hooks/index.js';

export interface TooltipProps {
  /** 툴팁을 띄울 대상 요소 */
  children: ReactNode;

  /** 툴팁에 표시될 내용 */
  popover: ReactNode;

  /**
   * 툴팁이 나타날 방향
   * @default 'top'
   */
  direction?: Direction;

  /**
   * 이 id의 요소에 포털을 mount 한다.
   *
   * 없거나 찾지 못하면 document.body로 떨어진다.
   */
  rootId?: string;

  /**
   * createPortal에 넘길 key.
   *
   * React의 예약 prop인 key와 다르다. key는 JSX에서 React가 가로채므로
   * 컴포넌트까지 도달하지 않는다.
   */
  portalKey?: string;

  /** 타겟과 툴팁 사이 간격(px) */
  gap?: number;

  /** 화면 밖으로 나가면 자동 반전 여부 */
  autoFlip?: boolean;
}
