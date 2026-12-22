import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Select } from '../Select';

// 스토리가 입는 Material Design 3 스킨. 라이브러리가 아니라 스토리 쪽 자산이다.
import './material/index.css';

const meta: Meta<typeof Select> = {
  title: 'Components/Select',
  component: Select,
  parameters: {
    layout: 'centered',
  },
};

export default meta;
type Story = StoryObj<typeof Select>;

/*
 * The Material look is className plus the story's own markup. Nothing below
 * wraps the library.
 *
 * `.md-menu` is the story's wrapper div. Select's root renders zero DOM, so
 * this is the only element that can be position:relative and the only honest
 * :focus-within signal.
 *
 * `aria-label` on the trigger is not decoration. role=combobox is
 * nameFrom:author, so the trigger's own text never names it and axe reports
 * aria-input-field-name without one.
 */
export const Single: Story = {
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
