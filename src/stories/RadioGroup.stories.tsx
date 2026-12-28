import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { RadioGroup } from '../RadioGroup';

import './material/index.css';

const Dot = () => <span className="md-radio-group__dot" aria-hidden />;

const meta: Meta<typeof RadioGroup> = {
  title: 'Components/RadioGroup',
  component: RadioGroup,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `여러 선택지 중 하나를 고릅니다. 요금제나 배송 방법처럼 선택지가 한눈에 다 보여야 하고, 고른 하나가 나머지를 밀어내는 경우에 사용하세요. 선택지가 많아 접어 두어야 한다면 \`Select\`가 맞습니다.

**구성** — \`RadioGroup\` 안에 \`RadioGroup.Item\`을 나열합니다. 그룹은 \`role="radiogroup"\`인 \`<div>\`를 직접 그리고, 그 div에는 내용으로 붙는 이름이 없으므로 \`aria-label\`이나 \`aria-labelledby\`를 주어야 합니다.

**키보드 조작** — 그룹 전체가 Tab 한 번에 들어오고 나가는 한 자리입니다. 안에서는 방향키로 옮기고, 세로 그룹은 ↑↓, 가로 그룹은 ←→를 받습니다. 양 끝에서 반대쪽으로 넘어가고 Home과 End는 처음과 끝으로 갑니다. 방향키는 포커스와 체크를 함께 옮기므로, 화살표로 훑는 것만으로 값이 바뀝니다.

**form과는 이어지지 않습니다** — 숨은 \`<input>\`을 그리지 않으므로 \`<form>\` 안에 두어도 이 값은 제출되지 않습니다. 제출이 필요하면 같은 값을 들고 있는 \`<input type="hidden">\`을 직접 두세요.`,
      },
    },
  },
  argTypes: {
    value: {
      description:
        '체크된 항목의 값입니다. RadioGroup.Item 중 하나의 value와 같거나, 아무것도 고르지 않았으면 null입니다.',
      control: false,
    },
    onChange: {
      description: '체크가 바뀔 때 고른 값을 받습니다. 같은 항목을 다시 골라도 호출되지 않습니다.',
    },
    orientation: {
      description:
        '항목이 놓인 방향입니다. 방향이 곧 방향키라, 가로 그룹은 ←→로 움직입니다. 라디오 목록은 세로로 쌓이는 쪽이 흔해서 기본값이 vertical입니다.',
      control: 'inline-radio',
      options: ['vertical', 'horizontal'],
      table: { defaultValue: { summary: 'vertical' } },
    },
    children: {
      description: 'RadioGroup.Item과 그 사이에 둘 임의의 내용입니다.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof RadioGroup>;

export const Default: Story = {
  name: '기본',
  args: { orientation: 'vertical' },
  render: ({ orientation }) => {
    const [plan, setPlan] = useState<string | null>('free');

    return (
      <div className="md-radio-group">
        <p className="md-radio-group__legend" id="plan-legend">
          요금제
        </p>
        <RadioGroup
          className="md-radio-group__list"
          value={plan}
          onChange={setPlan}
          orientation={orientation}
          aria-labelledby="plan-legend"
        >
          <RadioGroup.Item className="md-radio-group__item" value="free">
            <Dot />
            <span className="md-radio-group__label">
              무료
              <span className="md-radio-group__hint">프로젝트 1개</span>
            </span>
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="pro">
            <Dot />
            <span className="md-radio-group__label">
              프로
              <span className="md-radio-group__hint">월 9,900원</span>
            </span>
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="team">
            <Dot />
            <span className="md-radio-group__label">
              팀
              <span className="md-radio-group__hint">월 29,000원</span>
            </span>
          </RadioGroup.Item>
        </RadioGroup>
        <p className="md-caption md-caption--accent">지금 값: {plan ?? '(없음)'}</p>
      </div>
    );
  },
};

export const Horizontal: Story = {
  name: '가로 그룹',
  parameters: {
    docs: {
      description: {
        story:
          '`orientation`을 `horizontal`로 두면 그룹에 `aria-orientation="horizontal"`이 붙고 ←→로 움직입니다. ↑↓는 그룹이 가져가지 않으므로 그대로 페이지를 스크롤합니다. 가로 배치는 예제 CSS가 그 속성을 보고 합니다.',
      },
    },
  },
  render: () => {
    const [size, setSize] = useState<string | null>('m');

    return (
      <div className="md-radio-group">
        <p className="md-radio-group__legend" id="size-legend">
          사이즈
        </p>
        <RadioGroup
          className="md-radio-group__list"
          value={size}
          onChange={setSize}
          orientation="horizontal"
          aria-labelledby="size-legend"
        >
          <RadioGroup.Item className="md-radio-group__item" value="s">
            <Dot />S
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="m">
            <Dot />M
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="l">
            <Dot />L
          </RadioGroup.Item>
        </RadioGroup>
        <p className="md-caption md-caption--accent">지금 값: {size ?? '(없음)'}</p>
      </div>
    );
  },
};

export const NothingChecked: Story = {
  name: '아무것도 고르지 않은 그룹',
  parameters: {
    docs: {
      description: {
        story:
          '`value`가 `null`이면 체크된 항목이 없습니다. 그래도 Tab 키로 그룹에 들어올 수 있어야 하므로 첫 번째 고를 수 있는 항목이 그 자리를 맡습니다. 위 버튼에서 Tab을 눌러 어디에 서는지 보세요. 포커스가 서는 것과 체크되는 것은 다른 일이라, 들어온 것만으로는 값이 정해지지 않습니다.',
      },
    },
  },
  render: () => {
    const [method, setMethod] = useState<string | null>(null);

    return (
      <div className="md-radio-group">
        <button type="button" className="md-radio-group__aside">
          여기서 Tab
        </button>
        <p className="md-radio-group__legend" id="method-legend">
          받는 방법
        </p>
        <RadioGroup
          className="md-radio-group__list"
          value={method}
          onChange={setMethod}
          aria-labelledby="method-legend"
        >
          <RadioGroup.Item className="md-radio-group__item" value="delivery">
            <Dot />
            택배로 받기
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="pickup">
            <Dot />
            매장에서 찾기
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="quick">
            <Dot />
            퀵으로 받기
          </RadioGroup.Item>
        </RadioGroup>
        <p className="md-caption md-caption--accent">지금 값: {method ?? '(없음)'}</p>
      </div>
    );
  },
};

export const DisabledItem: Story = {
  name: '고를 수 없는 항목',
  parameters: {
    docs: {
      description: {
        story:
          '`disabled`를 준 항목은 방향키가 건너뛰고 눌러도 체크되지 않습니다. 네이티브 `disabled` 속성 대신 `aria-disabled`가 붙으므로, 스크린 리더 사용자도 그 선택지가 거기 있고 지금은 쓸 수 없다는 것을 알 수 있습니다. ↑↓로 한 바퀴 돌려 보세요.',
      },
    },
  },
  render: () => {
    const [seat, setSeat] = useState<string | null>('standard');

    return (
      <div className="md-radio-group">
        <p className="md-radio-group__legend" id="seat-legend">
          좌석
        </p>
        <RadioGroup
          className="md-radio-group__list"
          value={seat}
          onChange={setSeat}
          aria-labelledby="seat-legend"
        >
          <RadioGroup.Item className="md-radio-group__item" value="standard">
            <Dot />
            일반석
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="window" disabled>
            <Dot />
            <span className="md-radio-group__label">
              창가석
              <span className="md-radio-group__hint">남은 자리 없음</span>
            </span>
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="aisle">
            <Dot />
            통로석
          </RadioGroup.Item>
        </RadioGroup>
        <p className="md-caption md-caption--accent">지금 값: {seat ?? '(없음)'}</p>
      </div>
    );
  },
};

/*
 * 그룹은 항목만 담는 자리가 아니다. 항목 안에도, 항목 사이에도 호출자가 원하는
 * 것을 둘 수 있다. 그룹이 받는 방향키와 Space는 항목에서 올라온 것만 가져가므로,
 * 끝에 둔 버튼은 Space로 그대로 눌린다.
 */
export const CustomContent: Story = {
  name: '항목 안팎에 임의의 내용 두기',
  parameters: {
    docs: {
      description: {
        story:
          '항목 안에 아이콘과 설명을 넣고, 목록 끝에 항목이 아닌 버튼을 두었습니다. 방향키는 그 버튼을 건너뛰고, 버튼에 포커스가 있을 때의 Space는 그룹이 가져가지 않습니다.',
      },
    },
  },
  render: () => {
    const [pay, setPay] = useState<string | null>('card');
    const [added, setAdded] = useState(0);

    return (
      <div className="md-radio-group">
        <p className="md-radio-group__legend" id="pay-legend">
          결제 수단
        </p>
        <RadioGroup
          className="md-radio-group__list"
          value={pay}
          onChange={setPay}
          aria-labelledby="pay-legend"
        >
          <RadioGroup.Item className="md-radio-group__item" value="card">
            <Dot />
            <span aria-hidden>💳</span>
            <span className="md-radio-group__label">
              신용카드
              <span className="md-radio-group__hint">등록된 카드 {1 + added}장</span>
            </span>
          </RadioGroup.Item>
          <RadioGroup.Item className="md-radio-group__item" value="transfer">
            <Dot />
            <span aria-hidden>🏦</span>
            계좌이체
          </RadioGroup.Item>
          <button
            type="button"
            className="md-radio-group__aside"
            onClick={() => setAdded((n) => n + 1)}
          >
            카드 추가
          </button>
        </RadioGroup>
        <p className="md-caption md-caption--accent">지금 값: {pay ?? '(없음)'}</p>
      </div>
    );
  },
};
