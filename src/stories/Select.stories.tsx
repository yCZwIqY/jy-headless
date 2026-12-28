import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import type { Direction } from '../hooks';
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

**키보드 조작** — 버튼에 \`aria-label\`로 이름을 지정하세요. 방향키로 이동하고 Enter로 선택합니다. Home과 End로 처음과 끝으로 이동하고 Esc로 목록을 닫습니다. 목록이 열려 있어도 포커스는 버튼에 머물고, \`aria-activedescendant\`가 지금 가리키는 항목을 알립니다.

**스타일** — 선택된 항목에는 \`aria-selected="true"\`가, 방향키가 가리키는 항목에는 \`data-focused\`가 붙습니다. 두 상태는 겹칠 수 있으므로 각각 다른 선택자로 꾸미세요.`,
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
 * 뒤집기는 화면 경계에 닿아야만 보인다. layout을 fullscreen으로 바꾸고 트리거를
 * 바닥에 붙여, 목록이 아래로 펼칠 자리가 없는 상황을 만든다. 가운데 정렬인
 * 기본 layout에서는 어느 쪽으로도 자리가 남아 아무 일도 일어나지 않는다.
 */
type AutoFlipArgs = { autoFlip: boolean };

export const AutoFlip: StoryObj<AutoFlipArgs> = {
  name: '공간이 부족할 때 위로 열기',
  args: { autoFlip: true },
  argTypes: {
    autoFlip: {
      description:
        '목록이 트리거 아래에 다 들어가지 않으면 위로 뒤집습니다. 끄면 자리가 모자라도 아래에 그대로 두어 화면 밖으로 잘립니다.',
      control: 'boolean',
    },
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        story:
          '트리거를 화면 맨 아래에 두었습니다. 기본값에서는 목록이 위로 열리고, `autoFlip`을 끄면 아래로 열려 잘리는 것을 확인할 수 있습니다.',
      },
    },
  },
  render: function Demo({ autoFlip }) {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div
        style={{
          boxSizing: 'border-box',
          height: '100vh',
          display: 'flex',
          alignItems: 'flex-end',
          padding: 16,
        }}
      >
        <div className="md-menu">
          <Select value={value} onChange={setValue}>
            <Select.Trigger className="md-menu__trigger" aria-label="과일">
              <span className={`md-menu__value${value ? '' : ' md-menu__value--placeholder'}`}>
                {value ?? '과일을 선택하세요'}
              </span>
            </Select.Trigger>
            <Select.Options className="md-menu__surface" autoFlip={autoFlip}>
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
      </div>
    );
  },
};

/*
 * 방향과 간격은 둘 다 눈으로만 가려진다. 컨트롤 두 개를 붙여 바꿔 가며 보게
 * 한다. autoFlip은 꺼 둔다. 켜 두면 고른 방향이 자리가 모자랄 때 말없이
 * 뒤집혀, 컨트롤이 하는 일과 화면이 어긋나 보인다.
 */
type PlacementArgs = { direction: Direction; gap: number };

export const Placement: StoryObj<PlacementArgs> = {
  name: '여는 방향과 간격',
  args: { direction: 'bottom', gap: 4 },
  argTypes: {
    direction: {
      description:
        '목록이 트리거의 어느 쪽에 설지 정합니다. `bottom`과 `top`은 가로로 트리거 가운데에 맞추고, 끝을 붙인 값은 그 끝에 맞춥니다.',
      control: 'select',
      options: [
        'top',
        'top-left',
        'top-center',
        'top-right',
        'left',
        'right',
        'bottom',
        'bottom-left',
        'bottom-center',
        'bottom-right',
      ],
      table: { defaultValue: { summary: 'bottom' } },
    },
    gap: {
      description: '트리거와 목록 사이의 거리입니다. 단위는 픽셀입니다.',
      control: { type: 'range', min: 0, max: 40, step: 2 },
      table: { defaultValue: { summary: '4' } },
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          '`direction`을 바꾸면 목록이 서는 쪽이, `gap`을 올리면 트리거와의 거리가 달라집니다. 기본값은 `bottom`과 `4`라서, 아무것도 주지 않으면 지금까지와 똑같이 트리거 바로 아래에 붙습니다.',
      },
    },
  },
  render: function Demo({ direction, gap }) {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-menu" style={{ margin: '120px 0' }}>
        <Select value={value} onChange={setValue}>
          <Select.Trigger className="md-menu__trigger" aria-label="과일">
            <span className={`md-menu__value${value ? '' : ' md-menu__value--placeholder'}`}>
              {value ?? '과일을 선택하세요'}
            </span>
          </Select.Trigger>
          <Select.Options
            className="md-menu__surface"
            direction={direction}
            gap={gap}
            autoFlip={false}
          >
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
