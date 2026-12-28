import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Disclosure } from '../Disclosure';

import './material/index.css';

const Chevron = () => (
  <svg className="md-disclosure__chevron" width="14" height="14" viewBox="0 0 24 24" aria-hidden>
    <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const meta: Meta<typeof Disclosure> = {
  title: 'Components/Disclosure',
  component: Disclosure,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `버튼 하나로 영역 하나를 펴고 접습니다. 자주 쓰지 않는 설정이나 긴 설명처럼, 평소에는 자리를 차지하지 않다가 필요할 때 펼쳐 보면 되는 내용에 사용하세요.

**구성** — \`Disclosure.Button\`과 \`Disclosure.Panel\`을 둡니다. 버튼에는 \`aria-expanded\`와 \`aria-controls\`가, 패널에는 그 \`aria-controls\`가 가리키는 id가 붙습니다. 버튼의 이름은 children이 만들므로 \`aria-label\`을 따로 주지 않아도 됩니다.

**접혀도 mount는 유지됩니다** — \`Tabs.Panel\`이 선택되지 않은 패널을 unmount하는 것과 반대입니다. 패널이 하나뿐이라 전부 mount하는 비용이 없고, 접힌 내용은 "여전히 거기 있는 것"으로 읽히기 때문입니다. 패널 안 입력란의 값은 접었다 펴도 그대로 남습니다.

**아코디언은 포함하지 않습니다** — \`Disclosure\`를 여러 개 두고 열린 하나를 호출자가 기억하면 그것이 아코디언입니다. 여는 애니메이션도 없습니다. \`hidden\`이 붙고 떨어지는 것이 전부이므로, 높이를 움직이고 싶으면 패널에 직접 전환을 거세요.`,
      },
    },
  },
  argTypes: {
    open: {
      description: '패널이 펼쳐져 있는지입니다.',
      control: false,
    },
    onOpenChange: {
      description: '펼침 상태가 바뀔 때 호출됩니다. 인자는 바뀐 뒤의 값이라 접을 때는 false입니다.',
    },
    children: {
      description: 'Disclosure.Button과 Disclosure.Panel을 포함하는 내용입니다.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Disclosure>;

export const Default: Story = {
  name: '기본',
  render: () => {
    const [open, setOpen] = useState(false);

    return (
      <div className="md-disclosure">
        <Disclosure open={open} onOpenChange={setOpen}>
          <Disclosure.Button className="md-disclosure__button">
            배송은 얼마나 걸리나요
            <Chevron />
          </Disclosure.Button>
          <Disclosure.Panel className="md-disclosure__panel">
            <p className="md-caption">결제한 날로부터 2~3일 걸립니다.</p>
            <p className="md-caption md-caption--accent">지금 값: {String(open)}</p>
          </Disclosure.Panel>
        </Disclosure>
      </div>
    );
  },
};

export const KeepsPanelState: Story = {
  name: '접어도 남는 입력',
  parameters: {
    docs: {
      description: {
        story:
          '패널은 접혀도 mount된 채로 남고 `hidden` 속성만 붙습니다. 아래 입력란에 뭔가 적고 접었다 다시 펴면 적은 내용이 그대로 있습니다. 같은 일을 `Tabs.Panel`에서 하면 패널이 unmount돼 값이 사라집니다.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(true);
    const [memo, setMemo] = useState('');

    return (
      <div className="md-disclosure">
        <Disclosure open={open} onOpenChange={setOpen}>
          <Disclosure.Button className="md-disclosure__button">
            배송 메모
            <Chevron />
          </Disclosure.Button>
          <Disclosure.Panel className="md-disclosure__panel">
            <input
              className="md-field__input"
              aria-label="배송 메모"
              placeholder="문 앞에 두세요"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
            <p className="md-caption md-caption--accent">지금 값: {memo || '(비어 있음)'}</p>
          </Disclosure.Panel>
        </Disclosure>
      </div>
    );
  },
};

/*
 * 아코디언은 컴포넌트가 아니라 배치다. 열린 하나를 호출자가 기억하면 그것으로
 * 끝이고, 여러 개를 동시에 열고 싶으면 Set 하나로 바뀐다.
 */
export const Accordion: Story = {
  name: '직접 만드는 아코디언',
  parameters: {
    docs: {
      description: {
        story:
          '`Disclosure` 셋을 나란히 두고 열린 하나를 호출자가 state로 기억합니다. 어느 것을 열면 나머지가 닫힙니다. 라이브러리가 `Disclosure.Group`을 따로 두지 않는 이유가 이 몇 줄입니다.',
      },
    },
  },
  render: () => {
    const [openId, setOpenId] = useState<string | null>('refund');
    const items = [
      { id: 'refund', title: '환불이 되나요', body: '받은 날로부터 7일 안에는 됩니다.' },
      { id: 'exchange', title: '교환은 어떻게 하나요', body: '고객센터로 사진과 함께 보내주세요.' },
      { id: 'receipt', title: '영수증을 다시 받을 수 있나요', body: '주문 내역에서 다시 받습니다.' },
    ];

    return (
      <div>
        {items.map((item) => (
          <div className="md-disclosure" key={item.id}>
            <Disclosure
              open={openId === item.id}
              onOpenChange={(next) => setOpenId(next ? item.id : null)}
            >
              <Disclosure.Button className="md-disclosure__button">
                {item.title}
                <Chevron />
              </Disclosure.Button>
              <Disclosure.Panel className="md-disclosure__panel">
                <p className="md-caption">{item.body}</p>
              </Disclosure.Panel>
            </Disclosure>
          </div>
        ))}
      </div>
    );
  },
};

export const CustomButton: Story = {
  name: '버튼에 임의의 내용 두기',
  parameters: {
    docs: {
      description: {
        story:
          '버튼 안에는 무엇이든 둘 수 있고, 꺾쇠는 예제 CSS가 `aria-expanded`를 보고 돌립니다. 호출자가 준 `onClick`은 내부 동작을 덮지 않고 그 뒤에 함께 실행됩니다.',
      },
    },
  },
  render: () => {
    const [open, setOpen] = useState(false);
    const [clicks, setClicks] = useState(0);

    return (
      <div className="md-disclosure">
        <Disclosure open={open} onOpenChange={setOpen}>
          <Disclosure.Button
            className="md-disclosure__button"
            onClick={() => setClicks((n) => n + 1)}
          >
            <span>
              <span aria-hidden>🧾</span> 주문 상세
            </span>
            <Chevron />
          </Disclosure.Button>
          <Disclosure.Panel className="md-disclosure__panel">
            <p className="md-caption">머그컵 1개, 원두 2봉. 결제 금액 24,000원.</p>
            <p className="md-caption md-caption--accent">버튼을 누른 횟수: {clicks}</p>
          </Disclosure.Panel>
        </Disclosure>
      </div>
    );
  },
};
