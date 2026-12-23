import { CSSProperties, ChangeEvent, forwardRef, useEffect, useMemo, useState } from 'react';
import {
  BooleanInputCheckboxProps,
  BooleanInputProps,
  BooleanInputSwitchProps,
} from './BooleanInput.type.js';

/**
 * 구현 하나가 보는 모양. 공개 유니온의 두 갈래를 합친 것이다.
 *
 * 호출자에게는 variant가 쓸 수 있는 prop을 결정하지만, 안에서는 한 함수가
 * 두 갈래를 모두 그리므로 양쪽 prop을 다 꺼낼 수 있어야 한다. 두 갈래에서
 * 파생시켜 두면 prop이 하나 늘어도 여기가 따로 밀리지 않는다.
 */
type BooleanInputAllProps = Omit<BooleanInputCheckboxProps, 'variant'> &
  Omit<BooleanInputSwitchProps, 'variant'> & {
    variant?: 'checkbox' | 'switch';
  };

const DEFAULT_SWITCH_WIDTH = 40;
const DEFAULT_SWITCH_HEIGHT = 22;
const DEFAULT_THUMB_SIZE = 18;
const DEFAULT_SWITCH_PADDING = 2;
const DEFAULT_SWITCH_ACTIVE_COLOR = '#5f5f5f';
const DEFAULT_SWITCH_INACTIVE_COLOR = '#c3c3c3';
const DEFAULT_SWITCH_THUMB_COLOR = '#ffffff';

const HIDDEN_INPUT_STYLE: CSSProperties = {
  position: 'absolute',
  inset: 0,
  margin: 0,
  opacity: 0,
  width: '100%',
  height: '100%',
};

export const BooleanInput = forwardRef<HTMLInputElement, BooleanInputProps>(
  (
    {
      variant = 'checkbox',
      switchWidth = DEFAULT_SWITCH_WIDTH,
      switchHeight = DEFAULT_SWITCH_HEIGHT,
      thumbSize = DEFAULT_THUMB_SIZE,
      switchActiveColor = DEFAULT_SWITCH_ACTIVE_COLOR,
      switchInactiveColor = DEFAULT_SWITCH_INACTIVE_COLOR,
      switchThumbColor = DEFAULT_SWITCH_THUMB_COLOR,
      switchThumb,
      trackClassName,
      thumbClassName,
      label,
      checkboxInput,
      checked,
      defaultChecked,
      disabled,
      onChange,
      style,
      ...props
    }: BooleanInputAllProps,
    ref,
  ) => {
    const isSwitch = variant === 'switch';
    const isControlled = typeof checked === 'boolean';
    const [innerChecked, setInnerChecked] = useState(Boolean(defaultChecked));

    useEffect(() => {
      if (isControlled) {
        setInnerChecked(Boolean(checked));
      }
    }, [checked, isControlled]);

    const effectiveChecked = isControlled ? Boolean(checked) : innerChecked;

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) {
        setInnerChecked(e.target.checked);
      }
      onChange?.(e);
    };

    const customCheckboxNode = useMemo(() => {
      if (typeof checkboxInput === 'function') {
        return checkboxInput({
          checked: effectiveChecked,
          disabled: Boolean(disabled),
        });
      }
      return checkboxInput;
    }, [checkboxInput, disabled, effectiveChecked]);

    const customSwitchThumbNode = useMemo(() => {
      if (typeof switchThumb === 'function') {
        return switchThumb({
          checked: effectiveChecked,
          disabled: Boolean(disabled),
        });
      }
      return switchThumb;
    }, [disabled, effectiveChecked, switchThumb]);

    const switchStyle = useMemo(() => {
      const safeWidth = Math.max(thumbSize + DEFAULT_SWITCH_PADDING * 2, switchWidth);
      const safeHeight = Math.max(thumbSize + DEFAULT_SWITCH_PADDING * 2, switchHeight);
      const travelDistance = safeWidth - thumbSize - DEFAULT_SWITCH_PADDING * 2;

      return {
        root: {
          position: 'relative',
          width: safeWidth,
          height: safeHeight,
          borderRadius: safeHeight,
          backgroundColor: effectiveChecked ? switchActiveColor : switchInactiveColor,
          opacity: disabled ? 0.55 : 1,
          transition: 'background-color 0.2s ease',
          flexShrink: 0,
          ...style,
        } as CSSProperties,
        thumb: {
          position: 'absolute',
          top: DEFAULT_SWITCH_PADDING,
          left: DEFAULT_SWITCH_PADDING,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: thumbSize,
          height: thumbSize,
          transform: effectiveChecked ? `translateX(${travelDistance}px)` : 'translateX(0)',
          transition: 'transform 0.2s ease',
        } as CSSProperties,
        defaultThumbInner: {
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          backgroundColor: switchThumbColor,
          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
        } as CSSProperties,
      };
    }, [
      disabled,
      effectiveChecked,
      style,
      switchActiveColor,
      switchHeight,
      switchInactiveColor,
      switchThumbColor,
      switchWidth,
      thumbSize,
    ]);

    if (!isSwitch) {
      if (customCheckboxNode) {
        return (
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              cursor: disabled ? 'not-allowed' : 'pointer',
            }}
          >
            <span style={{ position: 'relative', display: 'inline-flex', ...style }}>
              <input
                ref={ref}
                type='checkbox'
                checked={checked}
                defaultChecked={defaultChecked}
                disabled={disabled}
                onChange={handleChange}
                style={HIDDEN_INPUT_STYLE}
                {...props}
              />
              <span aria-hidden>{customCheckboxNode}</span>
            </span>
            {label && <span>{label}</span>}
          </label>
        );
      }

      return (
        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: disabled ? 'not-allowed' : 'pointer',
          }}
        >
          <input
            ref={ref}
            type='checkbox'
            checked={checked}
            defaultChecked={defaultChecked}
            disabled={disabled}
            onChange={handleChange}
            style={style}
            {...props}
          />
          {label && <span>{label}</span>}
        </label>
      );
    }

    return (
      <label
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      >
        <span className={trackClassName} style={switchStyle.root}>
          <input
            ref={ref}
            type='checkbox'
            role='switch'
            checked={checked}
            defaultChecked={defaultChecked}
            disabled={disabled}
            onChange={handleChange}
            style={{
              ...HIDDEN_INPUT_STYLE,
              cursor: disabled ? 'not-allowed' : 'pointer',
            }}
            {...props}
          />
          <span aria-hidden className={thumbClassName} style={switchStyle.thumb}>
            {customSwitchThumbNode ? (
              <span
                style={{
                  display: 'inline-flex',
                  width: '100%',
                  height: '100%',
                }}
              >
                {customSwitchThumbNode}
              </span>
            ) : (
              <span style={switchStyle.defaultThumbInner} />
            )}
          </span>
        </span>
        {label && <span>{label}</span>}
      </label>
    );
  },
);

BooleanInput.displayName = 'BooleanInput';
