import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Autocomplete } from '../Autocomplete';

// 스토리가 입는 Material Design 3 스킨. 라이브러리가 아니라 스토리 쪽 자산이다.
import './material/index.css';

const meta: Meta<typeof Autocomplete> = {
  title: 'Components/Autocomplete',
  component: Autocomplete,
  parameters: {
    layout: 'centered',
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
