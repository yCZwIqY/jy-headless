import { BooleanInput, type BooleanInputProps } from '../../Input';

export type MaterialCheckboxProps = Omit<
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
  /** Extra classes on the `.md-checkbox` wrapper, not on the hidden input. */
  className?: string;
};

/**
 * M3 checkbox.
 *
 * `style` is intentionally absent from the prop type: on the `checkboxInput`
 * branch BooleanInput destructures `style` (BooleanInput.tsx:38) and never
 * re-applies it, so accepting one here would hand the caller a prop that does
 * nothing. The whole visual is drawn inside the render prop and reached by
 * class instead.
 */
export const MaterialCheckbox = ({ className, ...props }: MaterialCheckboxProps) => (
  <span className={className ? `md-checkbox ${className}` : 'md-checkbox'}>
    <BooleanInput
      {...props}
      variant='checkbox'
      // className reaches the hidden input, which is stretched over the whole
      // 40px target and drives :focus-visible / :disabled in selection.css.
      className='md-checkbox__input'
      checkboxInput={({ checked, disabled }) => {
        const flags = {
          ...(checked ? { 'data-checked': '' } : {}),
          ...(disabled ? { 'data-disabled': '' } : {}),
        };
        return (
          <span className='md-checkbox__target' {...flags}>
            <span className='md-checkbox__state-layer' />
            <span className='md-checkbox__box' {...flags}>
              <svg className='md-checkbox__check' viewBox='0 0 18 18' aria-hidden focusable='false'>
                <path d='M6.9 13.4 2.7 9.2l1.5-1.5 2.7 2.7 7.1-7.1 1.5 1.5z' />
              </svg>
            </span>
          </span>
        );
      }}
    />
  </span>
);
