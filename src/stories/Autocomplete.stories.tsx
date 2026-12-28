import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Autocomplete } from '../Autocomplete';

import './material/index.css';

const meta: Meta<typeof Autocomplete> = {
  title: 'Components/Autocomplete',
  component: Autocomplete,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `검색어에 맞는 항목을 보여 주고, 사용자가 고른 값을 저장합니다.

**검색어와 선택값** — \`value\`는 선택한 항목의 값이며 처음에는 \`null\`로 둡니다. 입력 중인 문자열은 \`inputValue\`와 \`onInputChange\`로 별도 관리할 수 있습니다.

**키보드 조작** — \`Autocomplete.Input\`에 접근 가능한 이름을 지정하세요. 방향키로 결과를 탐색하고 Enter로 선택하거나 Esc로 닫습니다. 한글을 조합하는 동안에는 Enter로 항목을 선택하지 않습니다. Home과 End는 입력란에 글자가 있으면 캐럿을 옮기고, 입력이 비었을 때만 목록의 양 끝으로 갑니다.

**스타일과 안내** — 선택된 항목에는 \`aria-selected="true"\`가, 방향키가 가리키는 항목에는 \`data-active\`가 붙습니다. 검색 결과 수는 \`aria-live\`로 스크린 리더에 알립니다.

**목록이 서는 자리** — \`Autocomplete.Options\`가 \`direction\`과 \`gap\`과 \`autoFlip\`을 받습니다. 기본값은 입력란 바로 아래 4px이고 자리가 모자라면 위로 뒤집습니다. 값의 뜻은 \`Select.Options\`의 "여는 방향과 간격" 스토리에서 눈으로 볼 수 있습니다. 두 컴포넌트가 같은 배치 모델을 씁니다.`,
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

export const Basic: Story = {
  name: '과일 검색',
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input
                aria-label="과일"
                className="md-field__input"
                placeholder="과일 검색..."
              />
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
  name: '검색어를 직접 관리하기',
  parameters: {
    docs: {
      description: {
        story:
          '글자를 입력하거나 항목을 선택하면 입력란 아래에서 현재 검색어를 확인할 수 있습니다.',
      },
    },
  },
  render: () => {
    const [value, setValue] = useState<string | null>(null);
    const [input, setInput] = useState('');

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue} inputValue={input} onInputChange={setInput}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input
                aria-label="과일"
                className="md-field__input"
                placeholder="과일 이름을 입력하세요"
              />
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

/*
 * 뒤집기는 화면 경계에 닿아야만 보인다. layout을 fullscreen으로 바꾸고 입력란을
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
        '목록이 입력란 아래에 다 들어가지 않으면 위로 뒤집습니다. 끄면 자리가 모자라도 아래에 그대로 두어 화면 밖으로 잘립니다.',
      control: 'boolean',
    },
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        story:
          '입력란을 화면 맨 아래에 두었습니다. 기본값에서는 목록이 위로 열리고, `autoFlip`을 끄면 아래로 열려 잘리는 것을 확인할 수 있습니다.',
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
        <div className="md-combobox">
          <Autocomplete value={value} onChange={setValue}>
            <div className="md-field">
              <div className="md-field__box">
                <Autocomplete.Input
                  aria-label="과일"
                  className="md-field__input"
                  placeholder="과일 검색..."
                />
                <label className="md-field__label">과일</label>
              </div>
            </div>
            <Autocomplete.Options className="md-menu__surface" autoFlip={autoFlip}>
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
      </div>
    );
  },
};

export const CustomStyled: Story = {
  name: '검색 결과 꾸미기',
  parameters: {
    docs: {
      description: {
        story:
          '검색에 사용할 `label`과 화면에 표시할 내용을 분리하면 항목에 아이콘을 넣을 수 있습니다.',
      },
    },
  },
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input
                aria-label="과일"
                className="md-field__input"
                placeholder="🍓 과일을 골라보세요"
              />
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
  name: '배열로 목록 만들기',
  parameters: {
    docs: {
      description: {
        story:
          '`Autocomplete.Options`에 `items`와 `renderItem`을 전달합니다. 각 항목의 `value`는 저장할 값이고 `label`은 검색에 사용할 이름입니다.',
      },
    },
  },
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input
                aria-label="과일"
                className="md-field__input"
                placeholder="과일 검색..."
              />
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
  name: '긴 목록 가상화',
  parameters: {
    docs: {
      description: {
        story:
          '도시 목록을 스크롤해 보세요. `itemHeight`를 실제 행 높이인 48px에 맞추고 `maxVisibleItems`로 한 번에 보이는 항목을 6개로 제한했습니다.',
      },
    },
  },
  render: () => {
    const [value, setValue] = useState<string | null>(null);

    return (
      <div className="md-combobox">
        <Autocomplete value={value} onChange={setValue}>
          <div className="md-field">
            <div className="md-field__box">
              <Autocomplete.Input
                aria-label="도시"
                className="md-field__input"
                placeholder="도시 검색..."
              />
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
