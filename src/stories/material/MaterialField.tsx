import {
  type ChangeEvent,
  type FocusEvent,
  type ReactNode,
  useId,
  useState,
} from 'react';
import {
  NumberInput,
  TextInput,
  type NumberInputProps,
  type TextInputProps,
} from '../../Input';

/**
 * Supporting text under the field.
 *
 * A tone always carries its message: `{ tone: 'error' }` with nothing to say
 * is not representable, and neither is a bare red outline with no explanation.
 */
export type MaterialFieldMessage =
  | { tone?: undefined; text: ReactNode }
  | { tone: 'error' | 'success'; text: ReactNode };

/** `12 / 20`, right aligned under the field. */
export type MaterialFieldCounter = { value: number; max: number };

type MaterialFieldOwnProps = {
  /** The floating label. Required: an outlined M3 field without one is not one. */
  label: string;
  message?: MaterialFieldMessage;
  counter?: MaterialFieldCounter;
  /** Width of the whole field, label notch and supporting row included. */
  width?: number | string;
  /** Extra classes on the outer `.md-field`, not on the input. */
  className?: string;
};

/**
 * `variant` picks which headless input is wrapped, and picks the prop set with
 * it. `useThousandsSeparator` on a text field is a compile error, not a
 * silently ignored prop.
 */
export type MaterialFieldProps =
  | (MaterialFieldOwnProps & { variant?: 'text' } & Omit<TextInputProps, 'className'>)
  | (MaterialFieldOwnProps & { variant: 'number' } & Omit<NumberInputProps, 'className'>);

/**
 * M3 outlined text field drawn entirely from the consumer side.
 *
 * Nothing in `src/Input` knows this exists. The label float is driven from
 * here because no component emits a "has value" or "is focused" attribute, and
 * the error tone is driven from here because none of them emit `aria-invalid`.
 */
export const MaterialField = (props: MaterialFieldProps) => {
  const {
    label,
    message,
    counter,
    width,
    className,
    variant = 'text',
    id,
    value,
    defaultValue,
    onChange,
    onFocus,
    onBlur,
    disabled,
    ...rest
  } = props as MaterialFieldOwnProps &
    NumberInputProps & { variant?: 'text' | 'number' };

  const generatedId = useId();
  const inputId = id ?? generatedId;

  const [focused, setFocused] = useState(false);
  // Uncontrolled fields have no value prop to read, so the emptiness of the
  // field is tracked here from the events the input actually fires.
  const [typed, setTyped] = useState(() => String(defaultValue ?? '') !== '');

  const filled = value === undefined ? typed : String(value) !== '';
  const float = focused || filled;

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setTyped(e.target.value !== '');
    onChange?.(e);
  };

  const handleFocus = (e: FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    onBlur?.(e);
  };

  const rootClassName = [
    'md-field',
    float ? 'md-field--float' : '',
    message?.tone ? `md-field--${message.tone}` : '',
    disabled ? 'md-field--disabled' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  const shared = {
    ...rest,
    id: inputId,
    className: 'md-field__input',
    value,
    defaultValue,
    disabled,
    onChange: handleChange,
    onFocus: handleFocus,
    onBlur: handleBlur,
  };

  return (
    <div
      className={rootClassName}
      style={width === undefined ? undefined : { ['--md-field-width' as string]: typeof width === 'number' ? `${width}px` : width }}
    >
      <div className='md-field__box'>
        {variant === 'number' ? <NumberInput {...shared} /> : <TextInput {...shared} />}
        <label className='md-field__label' htmlFor={inputId}>
          {label}
        </label>
      </div>
      {(message || counter) && (
        <div className='md-field__support'>
          {message && <span className='md-field__supporting-text'>{message.text}</span>}
          {counter && (
            <span className='md-field__counter'>
              {counter.value} / {counter.max}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
