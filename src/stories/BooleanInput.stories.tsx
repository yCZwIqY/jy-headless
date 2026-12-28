import type { Meta, StoryObj } from '@storybook/react';
import { useState, type CSSProperties } from 'react';
import { BooleanInput } from '../Input';
import type { BooleanInputCheckboxProps, BooleanInputSwitchProps } from '../Input';

import './material/index.css';

const TRACK_STYLE: CSSProperties = {
  backgroundColor: 'var(--md-switch-track-bg)',
  opacity: 1,
  transition: 'background-color 160ms ease',
};

const CHECKBOX_ICON = (
  <span className='md-checkbox__target'>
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
    docs: {
      description: {
        component: `동의 여부를 표시할 때는 체크박스를, 설정을 바로 켜거나 끌 때는 스위치를 사용하세요.

**상태 관리** — 초기 상태만 지정하려면 \`defaultChecked\`를 사용합니다. 다른 UI와 상태를 공유하려면 \`checked\`를 전달하고 \`onChange\`에서 \`event.target.checked\`를 읽으세요.

**키보드 조작** — Tab으로 이동하고 스페이스바로 상태를 바꿀 수 있습니다. \`label\`에는 무엇을 선택하는지 알 수 있는 이름을 적어 주세요.

**스타일** — \`className\`은 숨겨진 입력 요소에 붙습니다. 스위치의 모양은 \`trackClassName\`과 \`thumbClassName\`으로 바꾸고, 손잡이 안에 직접 내용을 넣으려면 \`switchThumb\`을 쓰세요.`,
      },
    },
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
      description: '손잡이 크기(px)',
    },
    switchActiveColor: {
      control: 'color',
      description: '스위치가 켜져 있을 때의 배경색',
    },
    switchInactiveColor: {
      control: 'color',
      description: '스위치가 꺼져 있을 때의 배경색',
    },
    switchThumbColor: {
      control: 'color',
      description: '기본 손잡이 색상',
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
  name: '체크박스',
  args: {
    variant: 'checkbox',
    label: '약관에 동의합니다',
  },
  render: (args) => (
    <span className='md-checkbox'>
      <BooleanInput {...args} className='md-checkbox__input' checkboxInput={CHECKBOX_ICON} />
    </span>
  ),
};

export const Switch: SwitchStory = {
  name: '스위치',
  parameters: {
    docs: {
      description: { story: '`variant="switch"`로 설정하면 켜짐과 꺼짐을 전환할 수 있습니다.' },
    },
  },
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
        style={TRACK_STYLE}
        switchWidth={40}
        switchHeight={24}
        thumbSize={18}
      />
    </span>
  ),
};

export const ControlledSwitch: SwitchStory = {
  name: '상태를 직접 관리하는 스위치',
  parameters: {
    docs: { description: { story: '스위치를 누르면 `checked`와 아래 상태 표시가 함께 바뀝니다.' } },
  },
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
              style={TRACK_STYLE}
              switchWidth={40}
              switchHeight={24}
              thumbSize={18}
            />
          </span>
          <span className='md-caption'>현재 상태: {checked ? 'ON' : 'OFF'}</span>
        </div>
      </div>
    );
  },
};

export const Disabled: SwitchStory = {
  name: '비활성 상태',
  parameters: {
    docs: { description: { story: '`disabled`를 적용하면 사용자가 값을 변경할 수 없습니다.' } },
  },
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
        style={TRACK_STYLE}
        switchWidth={40}
        switchHeight={24}
        thumbSize={18}
      />
    </span>
  ),
};

export const CustomSizeSwitch: SwitchStory = {
  name: '스위치 크기 조절',
  parameters: {
    docs: { description: { story: '배경의 너비와 높이, 손잡이 크기를 픽셀 단위로 지정합니다.' } },
  },
  args: {
    variant: 'switch',
    label: '커스텀 크기',
    switchWidth: 64,
    switchHeight: 34,
    thumbSize: 26,
  },
};

export const CustomSwitchColors: SwitchStory = {
  name: '상태별 배경색',
  parameters: {
    docs: { description: { story: '스위치를 켜고 끄면서 두 상태의 배경색을 비교하세요.' } },
  },
  args: {
    variant: 'switch',
    label: '배경색 변경',
    switchActiveColor: '#08775b',
    switchInactiveColor: '#cbd0dd',
  },
};

export const CustomSwitchThumbColor: SwitchStory = {
  name: '손잡이 색상',
  parameters: {
    docs: { description: { story: '`switchThumbColor`로 기본 손잡이의 색상을 지정합니다.' } },
  },
  args: {
    variant: 'switch',
    label: '손잡이 색상',
    switchThumbColor: '#5229bd',
  },
};

export const CustomSwitchThumb: SwitchStory = {
  name: '손잡이에 문구 표시',
  parameters: {
    docs: {
      description: { story: '`switchThumb`으로 현재 상태에 따라 ON 또는 OFF를 표시합니다.' },
    },
  },
  render: (args) => {
    const [checked, setChecked] = useState(false);

    return (
      <BooleanInput
        {...args}
        variant='switch'
        label='상태 표시'
        switchActiveColor='#cbbafb'
        switchInactiveColor='#d6d9e3'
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
              backgroundColor: isChecked ? '#5229bd' : '#f5f5f5',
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
  name: '체크 표시 바꾸기',
  parameters: {
    docs: {
      description: { story: '`checkboxInput`에 직접 만든 요소를 전달해 선택 상태를 표현합니다.' },
    },
  },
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
              backgroundColor: isChecked ? '#6941d9' : '#ffffff',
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
