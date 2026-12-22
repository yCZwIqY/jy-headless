import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Select } from '../Select';

import './material/index.css';

const meta: Meta<typeof Select> = {
  title: 'Components/Select',
  component: Select,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `정해진 목록에서 하나 또는 여러 항목을 선택합니다. 검색어로 목록을 좁혀야 한다면 Autocomplete를 사용하세요.

**구성** — \`Select.Trigger\`에는 현재 선택한 항목을 표시하고, \`Select.Options\` 안에 \`Select.Option\`을 배치합니다. 단일 선택의 초기값은 \`null\`입니다. 항목을 고르면 \`onChange\`에 해당 항목의 문자열 값이 전달됩니다.

**키보드 조작** — 버튼에 \`aria-label\`로 이름을 지정하세요. 방향키로 이동하고 Enter로 선택합니다. Home과 End로 처음과 끝으로 이동하고 Esc로 목록을 닫습니다.`,
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Select>;

export const Single: Story = {
  name: '단일 선택',
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-menu">
        <Select value={value} onChange={setValue}>
          <Select.Trigger className="md-menu__trigger" aria-label="과일">
            <span className={`md-menu__value${value ? '' : ' md-menu__value--placeholder'}`}>
              {value ?? '과일을 선택하세요'}
            </span>
          </Select.Trigger>
          <Select.Options className="md-menu__surface">
            <Select.Option className="md-menu__item" value="apple">
              Apple
            </Select.Option>
            <Select.Option className="md-menu__item" value="banana">
              Banana
            </Select.Option>
            <Select.Option className="md-menu__item" value="orange">
              Orange
            </Select.Option>
          </Select.Options>
        </Select>
      </div>
    );
  },
};

export const Multiple: Story = {
  name: '여러 항목 선택',
  parameters: {
    docs: {
      description: {
        story:
          '`multiple`을 켜고 `value`에 문자열 배열을 전달하세요. 선택한 항목을 다시 누르면 배열에서 빠집니다.',
      },
    },
  },
  render: () => {
    const [value, setValue] = useState<string[]>([]);

    return (
      <div className="md-menu">
        <Select value={value} onChange={setValue} multiple>
          <Select.Trigger className="md-menu__trigger" aria-label="과일 여러 개">
            <span className={`md-menu__value${value.length ? '' : ' md-menu__value--placeholder'}`}>
              {value.length ? value.join(', ') : '여러 개 선택'}
            </span>
          </Select.Trigger>
          <Select.Options className="md-menu__surface">
            <Select.Option className="md-menu__item" value="apple">
              Apple
            </Select.Option>
            <Select.Option className="md-menu__item" value="banana">
              Banana
            </Select.Option>
            <Select.Option className="md-menu__item" value="orange">
              Orange
            </Select.Option>
            <Select.Option className="md-menu__item" value="grape">
              Grape
            </Select.Option>
          </Select.Options>
        </Select>
      </div>
    );
  },
};

/*
 * Custom markup lives INSIDE Select.Trigger and Select.Option, never between
 * Select.Options and its options: that div is the role=listbox itself, so a
 * wrapper there would leave the listbox with no option children.
 */
export const CustomStyled: Story = {
  name: '버튼과 항목 꾸미기',
  parameters: {
    docs: {
      description: {
        story:
          '버튼과 각 항목 안에 아이콘을 추가했습니다. `Select.Option`의 `value`는 화면에 표시하는 내용과 별도로 지정합니다.',
      },
    },
  },
  render: () => {
    const [value, setValue] = useState<string[]>([]);

    return (
      <div className="md-menu">
        <Select value={value} onChange={setValue} multiple>
          <Select.Trigger className="md-menu__trigger" aria-label="커스텀 트리거">
            <span aria-hidden>🧺</span>
            <span className={`md-menu__value${value.length ? '' : ' md-menu__value--placeholder'}`}>
              {value.length ? value.join(', ') : 'Custom Trigger'}
            </span>
          </Select.Trigger>
          <Select.Options className="md-menu__surface">
            <Select.Option className="md-menu__item" value="apple">
              🍎 Apple
            </Select.Option>
            <Select.Option className="md-menu__item" value="banana">
              🍌 Banana
            </Select.Option>
            <Select.Option className="md-menu__item" value="orange">
              🍊 Orange
            </Select.Option>
          </Select.Options>
        </Select>
      </div>
    );
  },
};
