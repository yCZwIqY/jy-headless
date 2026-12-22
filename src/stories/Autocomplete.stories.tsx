import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Autocomplete } from '../Autocomplete';

// 이 한 줄과 아래 className이 M3 스킨의 전부다. 라이브러리는 건드리지 않았다.
import './material/index.css';

// 같은 파일을 문서에 싣기 위한 원문. `?raw`라 적용되는 파일과 어긋날 수 없다.
import indexCss from './material/index.css?raw';
import menuCss from './material/menu.css?raw';
import { skinDocs } from './skin-docs';

const LEAD = `
이 페이지의 Material 룩은 CSS 파일 하나와 \`className\`이 전부다. \`src/Autocomplete\`는 한
줄도 바뀌지 않았다.

스토리 맨 위의 \`import './material/index.css'\` 한 줄과 각 스토리의 **Show code**에 보이는
JSX, 이 두 쪽을 그대로 가져가면 같은 화면이 나온다. 활성 항목과 선택된 항목은 스토리가 들고
있는 state가 아니라 \`Autocomplete\`가 이미 내보내는 \`data-active\` / \`aria-selected\`를
CSS가 읽어서 칠한다.

아래 블록은 \`?raw\`로 읽어 온 파일 원문이라 실제로 적용되는 스타일시트와 어긋날 수 없다.
입력란을 감싼 테두리 상자는 TextInput과 같은 \`material/field.css\`이고, 색·타이포·모션
토큰(\`material/tokens.css\`)과 함께 TextInput 문서에 한 번만 실었다.
`;

const meta: Meta<typeof Autocomplete> = {
  title: 'Components/Autocomplete',
  component: Autocomplete,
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
type Story = StoryObj<typeof Autocomplete>;

const OPTIONS = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'orange', label: 'Orange' },
  { value: 'grape', label: 'Grape' },
  { value: 'peach', label: 'Peach' },
];

/*
 * The outlined box is field.css's `.md-field` / `.md-field__box`, the same
 * markup TextInput's stories write. Two combobox-only quirks are handled by
 * `.md-combobox` in menu.css rather than by anything here:
 *
 *   - the popover measures the <input>, not the box, so the box's padding has
 *     to move onto the input or the menu lands 16px inset;
 *   - Autocomplete.Input renders a Fragment (input + a hidden aria-live span),
 *     so the <label> below is the input's SECOND sibling and field.css's
 *     `input + label` float selector cannot reach it.
 */
export const Basic: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input className="md-field__input" placeholder="과일 검색..." />
              <label className="md-field__label">과일</label>
            </div>
          </div>
          <Autocomplete.Options className="md-menu__surface">
            {OPTIONS.map((o) => (
              <Autocomplete.Option
                key={o.value}
                className="md-menu__item"
                value={o.value}
                label={o.label}
              />
            ))}
          </Autocomplete.Options>
        </Autocomplete>
      </div>
    );
  },
};

export const ControlledInput: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>(null);
    const [input, setInput] = useState('');

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue} inputValue={input} onInputChange={setInput}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input className="md-field__input" placeholder="controlled input..." />
              <label className="md-field__label">검색어 제어</label>
            </div>
          </div>
          <Autocomplete.Options className="md-menu__surface">
            {OPTIONS.map((o) => (
              <Autocomplete.Option
                key={o.value}
                className="md-menu__item"
                value={o.value}
                label={o.label}
              />
            ))}
          </Autocomplete.Options>
        </Autocomplete>
        <p className="md-caption">입력값: {input || '(비어 있음)'}</p>
      </div>
    );
  },
};

/* Arbitrary children inside an option row, still on the Material item box. */
export const CustomStyled: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input className="md-field__input" placeholder="🍓 과일을 골라보세요" />
              <label className="md-field__label">과일</label>
            </div>
          </div>
          <Autocomplete.Options className="md-menu__surface">
            {OPTIONS.map((o) => (
              <Autocomplete.Option
                key={o.value}
                className="md-menu__item"
                value={o.value}
                label={o.label}
              >
                🍇 {o.label}
              </Autocomplete.Option>
            ))}
          </Autocomplete.Options>
        </Autocomplete>
      </div>
    );
  },
};

/* items 모드 (JSDoc이 권장하는 모드) */
export const ItemsMode: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input className="md-field__input" placeholder="items 모드 검색..." />
              <label className="md-field__label">과일</label>
            </div>
          </div>
          <Autocomplete.Options
            className="md-menu__surface"
            items={OPTIONS}
            renderItem={(item) => <div className="md-menu__item-inner">{item.label}</div>}
            itemHeight={48}
            maxVisibleItems={6}
          />
        </Autocomplete>
      </div>
    );
  },
};

/*
 * 60개 도시. items 모드의 가상화가 실제로 도는 유일한 스토리다.
 *
 * `renderItem`이 그리는 `.md-menu__item-inner`가 유일하게 칠할 수 있는 상자다.
 * 행 자체는 position/top/left/right/height/display/align-items를 인라인으로
 * 달고 나오고 className을 받지 않는다. 그래서 행의 height가 늘 이기고,
 * `itemHeight={48}`이 M3 메뉴 항목 높이를 정하는 자리가 된다.
 */
const CITIES = (
  'Seoul, Busan, Incheon, Daegu, Daejeon, Gwangju, Suwon, Ulsan, Jeonju, Jeju, ' +
  'Tokyo, Osaka, Kyoto, Sapporo, Fukuoka, Nagoya, Beijing, Shanghai, Shenzhen, ' +
  'Guangzhou, Chengdu, Hong Kong, Taipei, Singapore, Bangkok, Hanoi, Jakarta, ' +
  'Manila, Kuala Lumpur, Mumbai, Delhi, Bengaluru, Dubai, Doha, Istanbul, ' +
  'Tel Aviv, Cairo, Nairobi, Lagos, Cape Town, Moscow, Warsaw, Berlin, Munich, ' +
  'Vienna, Zurich, Milan, Rome, Barcelona, Madrid, Lisbon, Paris, Amsterdam, ' +
  'Copenhagen, Stockholm, Oslo, Helsinki, Dublin, London, Reykjavik, Toronto, ' +
  'Vancouver, New York, San Francisco, Seattle, Chicago, Austin, Mexico City, ' +
  'Bogota, Lima, Santiago, Buenos Aires, Sao Paulo, Sydney, Melbourne, Auckland'
)
  .split(', ')
  .map((name) => ({ value: name.toLowerCase().replace(/\s+/g, '-'), label: name }));

export const Virtualized: Story = {
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input className="md-field__input" placeholder="도시 검색..." />
              <label className="md-field__label">도시</label>
            </div>
          </div>
          <Autocomplete.Options
            className="md-menu__surface"
            items={CITIES}
            renderItem={(item) => <div className="md-menu__item-inner">{item.label}</div>}
            itemHeight={48}
            maxVisibleItems={6}
          />
        </Autocomplete>
        <p className="md-caption">선택된 값: {value ?? '(없음)'}</p>
      </div>
    );
  },
};
