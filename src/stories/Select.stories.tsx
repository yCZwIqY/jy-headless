import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Select } from '../Select';

// 이 한 줄과 아래 className이 M3 스킨의 전부다. 라이브러리는 건드리지 않았다.
import './material/index.css';

// 같은 파일을 문서에 싣기 위한 원문. `?raw`라 적용되는 파일과 어긋날 수 없다.
import indexCss from './material/index.css?raw';
import menuCss from './material/menu.css?raw';
import { skinDocs } from './skin-docs';

const LEAD = `
이 페이지의 Material 룩은 CSS 파일 하나와 \`className\`이 전부다. \`src/Select\`는 한 줄도
바뀌지 않았다.

스토리 맨 위의 \`import './material/index.css'\` 한 줄과 각 스토리의 **Show code**에 보이는
JSX, 이 두 쪽을 그대로 가져가면 같은 화면이 나온다. hover·키보드 포커스·선택은 스토리가
들고 있는 state가 아니라 \`Select\`가 이미 내보내는 \`data-focused\` / \`aria-selected\`를
CSS가 읽어서 칠한다.

아래 블록은 \`?raw\`로 읽어 온 파일 원문이라 실제로 적용되는 스타일시트와 어긋날 수 없다.
색·타이포·모션 토큰(\`material/tokens.css\`)은 페이지마다 반복하지 않으려고 TextInput 문서에
한 번만 실었다.
`;

const meta: Meta<typeof Select> = {
  title: 'Components/Select',
  component: Select,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: skinDocs(LEAD, [
          ['material/index.css', indexCss],
          ['material/menu.css', menuCss],
        ]),
      },
    },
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
