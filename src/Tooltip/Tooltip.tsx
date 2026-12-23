import { TooltipProps } from './Tooltip.type.js';
import { useRef, useState } from 'react';
import { usePortal } from '../hooks/index.js';

/**
 * 범용 Tooltip 컴포넌트
 *
 * @example
 * <Tooltip popover="안녕하세요" direction="top">
 *   <button>Hover me</button>
 * </Tooltip>
 */
export const Tooltip = ({
  direction = 'top',
  popover,
  children,
  portalKey,
  rootId,
  gap = 0,
  autoFlip = true,
}: TooltipProps) => {
  const [visible, setVisible] = useState<boolean>(false);
  const targetRef = useRef<HTMLSpanElement>(null);

  const { render } = usePortal({
    targetRef,
    visible,
    direction,
    gap,
    autoFlip,
    rootId,
    portalKey,
  });

  const handleMouseEnter = () => {
    setVisible(true);
  };

  const handleMouseLeave = () => {
    setVisible(false);
  };

  return (
    <span onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave} ref={targetRef}>
      {children}
      {render(popover)}
    </span>
  );
};
