import type { Meta, StoryObj } from '@storybook/react';
import { useState, type CSSProperties } from 'react';
import { BooleanInput } from '../Input';
import type { BooleanInputCheckboxProps, BooleanInputSwitchProps } from '../Input';

// 스토리가 입는 Material Design 3 스킨. 라이브러리가 아니라 스토리 쪽 자산이다.
import './material/index.css';

/*
 * Dressed in Material Design 3 with no wrapper component. Every story below
 * renders BooleanInput itself and reaches the look through the props the
 * library already has: `className`, `trackClassName`, `thumbClassName`,
 * `style` and `checkboxInput`. The rest is in ./material/selection.css.
 *
 * The four Custom* stories at the bottom are deliberately left plain: their
 * whole job is to demonstrate `switchWidth`, `switchActiveColor`,
 * `switchThumbColor`, `switchThumb` and `checkboxInput`, and an M3 skin would
 * override the very props they exist to show.
 *
 * Every export name, every Korean string and every selector the verification
 * map in .claude/skills/verify-jy-headless/features/boolean-input.md pins is
 * kept.
 */

/*
 * The whole inline cost of an M3 switch, and it is static, so it lives here
 * rather than being rebuilt per render.
 *
 * BooleanInput writes background-color, opacity and transition onto the track
 * inline, and an inline style beats a stylesheet rule, so these three are the
 * only ones a class cannot win. Pointing background-color at a custom property
 * hands the checked x disabled colour matrix back to selection.css, which is
 * the only place that can express all four cells. `opacity: 1` drops
 * BooleanInput's blanket 0.55 dimming so the disabled look is M3's, not a
 * wash over the enabled one.
 */
const M3_TRACK: CSSProperties = {
  backgroundColor: 'var(--md-switch-track-bg)',
  opacity: 1,
  transition:
    'background-color var(--md-sys-motion-duration-short4) var(--md-sys-motion-easing-standard), box-shadow var(--md-sys-motion-duration-short4) var(--md-sys-motion-easing-standard)',
};

/*
 * The M3 checkbox visual. `checkboxInput` takes a plain node as well as a
 * function, and nothing here depends on checked or disabled -- selection.css
 * reads those off the hidden input -- so it is a constant, not a render prop.
 */
const M3_CHECKBOX = (
  <span className='md-checkbox__target'>
    <span className='md-checkbox__state-layer' />
    <span className='md-checkbox__box'>
      <svg className='md-checkbox__check' viewBox='0 0 18 18' aria-hidden focusable='false'>
        <path d='M6.9 13.4 2.7 9.2l1.5-1.5 2.7 2.7 7.1-7.1 1.5 1.5z' />
      </svg>
    </span>
  </span>
);

const meta = {
  title: 'Components/Input/BooleanInput',
  component: BooleanInput,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'radio',
      options: ['checkbox', 'switch'],
      description: '입력 UI 형태',
    },
    label: {
      control: 'text',
      description: '라벨 텍스트',
    },
    switchWidth: {
      control: 'number',
      description: '스위치 너비(px)',
    },
    switchHeight: {
      control: 'number',
      description: '스위치 높이(px)',
    },
    thumbSize: {
      control: 'number',
      description: 'thumb 크기(px)',
    },
    switchActiveColor: {
      control: 'color',
      description: '스위치 활성 배경색',
    },
    switchInactiveColor: {
      control: 'color',
      description: '스위치 비활성 배경색',
    },
    switchThumbColor: {
      control: 'color',
      description: '스위치 기본 thumb 색상',
    },
    disabled: {
      control: 'boolean',
      description: '비활성화 여부',
    },
  },
} satisfies Meta<typeof BooleanInput>;

export default meta;

/*
 * One story type per variant, because BooleanInputProps is a union
 * discriminated on `variant` and each branch owns different props. A single
 * `StoryObj<typeof meta>` hands `render` a union-typed `args`, so spreading it
 * and then adding `trackClassName` or `checkboxInput` cannot resolve to one
 * branch and fails to compile. Naming the branch per story is the same fact
 * the story already states in its `variant` arg, told to the type checker.
 */
type CheckboxStory = StoryObj<BooleanInputCheckboxProps>;
type SwitchStory = StoryObj<BooleanInputSwitchProps>;

export const Checkbox: CheckboxStory = {
  args: {
    variant: 'checkbox',
    label: '약관에 동의합니다',
  },
  render: (args) => (
    <span className='md-checkbox'>
      <BooleanInput {...args} className='md-checkbox__input' checkboxInput={M3_CHECKBOX} />
    </span>
  ),
};

/*
 * 52x32 track, 28x28 thumb box inset 2px: BooleanInput derives a 20px travel
 * from those, which lands the visible circle on x=16 and x=36, the M3
 * centres. Change one of the three and the circle slides off them.
 */
export const Switch: SwitchStory = {
  args: {
    variant: 'switch',
    label: '알림 받기',
  },
  render: (args) => (
    <span className='md-switch'>
      <BooleanInput
        {...args}
        className='md-switch__input'
        trackClassName='md-switch__track'
        thumbClassName='md-switch__thumb'
        style={M3_TRACK}
        switchWidth={52}
        switchHeight={32}
        thumbSize={28}
      />
    </span>
  ),
};

export const ControlledSwitch: SwitchStory = {
  render: (args) => {
    const [checked, setChecked] = useState(false);

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <span className='md-switch'>
            <BooleanInput
              {...args}
              variant='switch'
              label='다크모드'
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className='md-switch__input'
              trackClassName='md-switch__track'
              thumbClassName='md-switch__thumb'
              style={M3_TRACK}
              switchWidth={52}
              switchHeight={32}
              thumbSize={28}
            />
          </span>
          <span className='md-caption'>현재 상태: {checked ? 'ON' : 'OFF'}</span>
        </div>
      </div>
    );
  },
};

export const Disabled: SwitchStory = {
  args: {
    variant: 'switch',
    label: '비활성 스위치',
    disabled: true,
    defaultChecked: true,
  },
  render: (args) => (
    <span className='md-switch'>
      <BooleanInput
        {...args}
        className='md-switch__input'
        trackClassName='md-switch__track'
        thumbClassName='md-switch__thumb'
        style={M3_TRACK}
        switchWidth={52}
        switchHeight={32}
        thumbSize={28}
      />
    </span>
  ),
};

export const CustomSizeSwitch: SwitchStory = {
  args: {
    variant: 'switch',
    label: '커스텀 크기',
    switchWidth: 64,
    switchHeight: 34,
    thumbSize: 26,
  },
};

export const CustomSwitchColors: SwitchStory = {
  args: {
    variant: 'switch',
    label: '색상 커스텀',
    switchActiveColor: '#4a4a4a',
    switchInactiveColor: '#d6d6d6',
  },
};

export const CustomSwitchThumbColor: SwitchStory = {
  args: {
    variant: 'switch',
    label: 'thumb 색상 커스텀',
    switchThumbColor: '#1f1f1f',
  },
};

export const CustomSwitchThumb: SwitchStory = {
  render: (args) => {
    const [checked, setChecked] = useState(false);

    return (
      <BooleanInput
        {...args}
        variant='switch'
        label='thumb 대체'
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
        switchWidth={56}
        switchHeight={30}
        thumbSize={26}
        switchThumb={({ checked: isChecked }) => (
          <span
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              backgroundColor: isChecked ? '#151515' : '#f5f5f5',
              color: isChecked ? '#ffffff' : '#5f5f5f',
              border: '1px solid #c9c9c9',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              lineHeight: 1,
              userSelect: 'none',
            }}
          >
            {isChecked ? 'ON' : 'OFF'}
          </span>
        )}
      />
    );
  },
};

export const CustomCheckboxInput: CheckboxStory = {
  render: (args) => {
    const [checked, setChecked] = useState(false);

    return (
      <BooleanInput
        {...args}
        variant='checkbox'
        label='커스텀 체크박스'
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
        checkboxInput={({ checked: isChecked, disabled }) => (
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: 4,
              border: `1px solid ${disabled ? '#bababa' : '#777'}`,
              backgroundColor: isChecked ? '#585858' : '#ffffff',
              color: '#ffffff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              lineHeight: 1,
              transition: 'all 0.2s ease',
            }}
          >
            {isChecked ? '✓' : ''}
          </span>
        )}
      />
    );
  },
};
