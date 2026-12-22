import type { CSSProperties } from 'react';
import { BooleanInput, type BooleanInputProps } from '../../Input';

/**
 * M3 switch geometry.
 *
 * BooleanInput derives everything from these three numbers:
 *   safeWidth     = max(28 + 4, 52) = 52
 *   safeHeight    = max(28 + 4, 32) = 32
 *   travel        = 52 - 28 - 4     = 20
 *   thumb box     = 28x28 at top 2, left 2, translated by `travel` when on
 * which puts the thumb box centre at x=16 unchecked and x=36 checked, the M3
 * numbers. The visible circle is drawn inside that box by `switchThumb`.
 *
 * Changing any of these three silently moves the circle off the M3 centres,
 * which is why they are not props.
 */
const M3_SWITCH_GEOMETRY = {
  switchWidth: 52,
  switchHeight: 32,
  thumbSize: 28,
} as const;

/*
 * `style` is merged into the track last (BooleanInput.tsx:97), so the consumer
 * wins. An inset box-shadow rather than a border for the unchecked outline:
 * a real border would shift the absolutely positioned thumb inward by 2px and
 * break the centres above.
 */
const TRACK_STYLE: CSSProperties = {
  boxSizing: 'border-box',
  borderRadius: 'var(--md-sys-shape-corner-full)',
  backgroundColor: 'var(--md-switch-track-bg)',
  boxShadow: 'var(--md-switch-track-ring)',
  transition:
    'background-color var(--md-sys-motion-duration-short4) var(--md-sys-motion-easing-standard), box-shadow var(--md-sys-motion-duration-short4) var(--md-sys-motion-easing-standard)',
};

export type MaterialSwitchProps = Omit<
  BooleanInputProps,
  | 'variant'
  | 'checkboxInput'
  | 'switchWidth'
  | 'switchHeight'
  | 'thumbSize'
  | 'switchThumb'
  | 'switchActiveColor'
  | 'switchInactiveColor'
  | 'switchThumbColor'
  | 'style'
  | 'className'
> & {
  /** Extra classes on the `.md-switch` wrapper, not on the hidden input. */
  className?: string;
};

export const MaterialSwitch = ({ className, ...props }: MaterialSwitchProps) => (
  <span className={className ? `md-switch ${className}` : 'md-switch'}>
    <BooleanInput
      {...props}
      {...M3_SWITCH_GEOMETRY}
      variant='switch'
      // className reaches the hidden input, which is what the :focus-visible
      // and :disabled rules in selection.css hang off.
      className='md-switch__input'
      style={TRACK_STYLE}
      switchThumb={({ checked }) => (
        <span className='md-switch__thumb' {...(checked ? { 'data-checked': '' } : {})}>
          <span className='md-switch__state-layer' />
          <span className='md-switch__handle' />
        </span>
      )}
    />
  </span>
);
