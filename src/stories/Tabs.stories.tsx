import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Tabs } from '../Tabs';

import './material/index.css';

const meta: Meta<typeof Tabs> = {
  title: 'Components/Tabs',
  component: Tabs,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `한 자리에 여러 화면을 겹쳐 두고 하나씩 보여줍니다. 설정 화면이나 상세 정보처럼 내용이 서로 대등하고, 한 번에 하나만 보면 되는 경우에 사용하세요.

**구성** — \`Tabs.List\` 안에 \`Tabs.Tab\`을 나열하고, 같은 \`value\`를 가진 \`Tabs.Panel\`을 짝으로 둡니다. 선택된 패널 하나만 그려지고 나머지는 mount되지 않으므로, 탭을 옮기면 패널 안의 입력 상태는 사라집니다. 남겨야 하는 값은 Tabs 바깥에 두세요.

**키보드 조작** — \`Tabs.List\`에 \`aria-label\`로 이름을 지정하세요. 가로 목록은 ←→, 세로 목록은 ↑↓로 이동하고 양 끝에서 반대쪽으로 넘어갑니다. Home과 End로 처음과 끝으로 갑니다. 목록 안에서 Tab 키는 하나의 탭에만 멈추고, 다시 들어오면 지금 보고 있는 패널의 탭에 섭니다.`,
      },
    },
  },
  argTypes: {
    value: {
      description: '선택된 탭의 값입니다. Tabs.Tab 중 하나의 value와 같아야 합니다.',
      control: false,
    },
    onChange: {
      description: '선택이 바뀔 때 호출됩니다. 같은 탭을 다시 선택하면 호출되지 않습니다.',
    },
    orientation: {
      description: '탭 목록이 놓인 방향입니다. 방향이 곧 방향키라, 세로 목록은 ↑↓로 움직입니다.',
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
      table: { defaultValue: { summary: 'horizontal' } },
    },
    activationMode: {
      description:
        'automatic은 방향키로 포커스를 옮기는 즉시 선택까지 바꿉니다. manual은 포커스만 옮기고 Enter나 Space를 눌러야 선택이 바뀝니다.',
      control: 'inline-radio',
      options: ['automatic', 'manual'],
      table: { defaultValue: { summary: 'automatic' } },
    },
    children: {
      description: 'Tabs.List와 Tabs.Panel을 포함하는 내용입니다.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Tabs>;

export const Default: Story = {
  name: '기본',
  args: { orientation: 'horizontal', activationMode: 'automatic' },
  render: ({ orientation, activationMode }) => {
    const [tab, setTab] = useState('profile');

    return (
      <div className={`md-tabs${orientation === 'vertical' ? ' md-tabs--vertical' : ''}`}>
        <Tabs
          value={tab}
          onChange={setTab}
          orientation={orientation}
          activationMode={activationMode}
        >
          <Tabs.List className="md-tabs__list" aria-label="계정 설정">
            <Tabs.Tab className="md-tabs__tab" value="profile">
              프로필
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="notification">
              알림
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="security">
              보안
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel className="md-tabs__panel" value="profile">
            <p className="md-caption">이름과 사진을 바꿉니다.</p>
            <p className="md-caption md-caption--accent">지금 값: {tab}</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="notification">
            <p className="md-caption">어떤 알림을 받을지 고릅니다.</p>
            <p className="md-caption md-caption--accent">지금 값: {tab}</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="security">
            <p className="md-caption">비밀번호와 로그인 기록을 봅니다.</p>
            <p className="md-caption md-caption--accent">지금 값: {tab}</p>
          </Tabs.Panel>
        </Tabs>
      </div>
    );
  },
};

export const ManualActivation: Story = {
  name: '방향키로 훑고 Enter로 고르기',
  parameters: {
    docs: {
      description: {
        story: `\`activationMode\`를 \`manual\`로 두면 방향키는 포커스만 옮기고 선택은 그대로입니다. Enter나 Space를 눌러야 바뀝니다.

선택되지 않은 패널은 mount되지 않습니다. 패널을 그리는 비용이 큰 경우, \`manual\`은 방향키로 훑고 지나가는 동안 그 비용을 치르지 않게 합니다. 아래 입력란에 뭔가 적고 다른 탭에 갔다 오면, 패널이 새로 mount되면서 적은 내용이 사라지는 것을 볼 수 있습니다.`,
      },
    },
  },
  render: () => {
    const [tab, setTab] = useState('summary');

    return (
      <div className="md-tabs">
        <Tabs value={tab} onChange={setTab} activationMode="manual">
          <Tabs.List className="md-tabs__list" aria-label="주문">
            <Tabs.Tab className="md-tabs__tab" value="summary">
              요약
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="items">
              상품
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="memo">
              메모
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel className="md-tabs__panel" value="summary">
            <p className="md-caption">결제 금액 24,000원</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="items">
            <p className="md-caption">머그컵 1개, 원두 2봉</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="memo">
            <input
              className="md-field__input"
              aria-label="주문 메모"
              placeholder="문 앞에 두세요"
            />
            <p className="md-caption">탭을 옮겼다가 돌아오면 이 입력은 비어 있습니다.</p>
          </Tabs.Panel>
        </Tabs>
      </div>
    );
  },
};

export const Vertical: Story = {
  name: '세로 목록',
  parameters: {
    docs: {
      description: {
        story:
          '`orientation`을 `vertical`로 두면 목록에 `aria-orientation="vertical"`이 붙고 ↑↓로 움직입니다. 가로 배치는 예제 CSS가 그 속성을 보고 합니다.',
      },
    },
  },
  render: () => {
    const [tab, setTab] = useState('general');

    return (
      <div className="md-tabs md-tabs--vertical">
        <Tabs value={tab} onChange={setTab} orientation="vertical">
          <Tabs.List className="md-tabs__list" aria-label="문서 설정">
            <Tabs.Tab className="md-tabs__tab" value="general">
              일반
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="sharing">
              공유
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="history">
              기록
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel className="md-tabs__panel" value="general">
            <p className="md-caption">제목과 설명을 바꿉니다.</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="sharing">
            <p className="md-caption">링크를 아는 사람은 볼 수 있습니다.</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="history">
            <p className="md-caption">마지막 수정 3분 전.</p>
          </Tabs.Panel>
        </Tabs>
      </div>
    );
  },
};

export const DisabledTab: Story = {
  name: '고를 수 없는 탭',
  parameters: {
    docs: {
      description: {
        story:
          '`disabled`를 준 탭은 방향키가 건너뛰고 눌러도 선택되지 않습니다. 네이티브 `disabled` 속성 대신 `aria-disabled`가 붙으므로, 스크린 리더 사용자도 그 탭이 거기 있고 지금은 쓸 수 없다는 것을 알 수 있습니다. ←→로 끝까지 눌러 보세요.',
      },
    },
  },
  render: () => {
    const [tab, setTab] = useState('plan');

    return (
      <div className="md-tabs">
        <Tabs value={tab} onChange={setTab}>
          <Tabs.List className="md-tabs__list" aria-label="요금제">
            <Tabs.Tab className="md-tabs__tab" value="plan">
              요금제
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="invoice" disabled>
              청구서
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="usage">
              사용량
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel className="md-tabs__panel" value="plan">
            <p className="md-caption">무료 요금제를 쓰고 있습니다.</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="invoice">
            <p className="md-caption">유료 요금제부터 청구서가 나옵니다.</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="usage">
            <p className="md-caption">이번 달 1,204건.</p>
          </Tabs.Panel>
        </Tabs>
      </div>
    );
  },
};

/*
 * 탭 목록은 탭만 담는 자리가 아니다. 탭 안에도, 탭 사이에도 호출자가 원하는
 * 것을 둘 수 있다. 목록이 받는 방향키와 Enter는 탭에서 올라온 것만 가져가므로,
 * 옆에 둔 버튼은 Space로 그대로 눌린다.
 */
export const CustomContent: Story = {
  name: '탭 안팎에 임의의 내용 두기',
  parameters: {
    docs: {
      description: {
        story:
          '탭 안에 아이콘과 배지를 넣고, 목록 끝에 탭이 아닌 버튼을 두었습니다. 방향키는 그 버튼을 건너뛰고, 버튼에 포커스가 있을 때의 Space는 목록이 가져가지 않습니다.',
      },
    },
  },
  render: () => {
    const [tab, setTab] = useState('inbox');
    const [added, setAdded] = useState(0);

    return (
      <div className="md-tabs">
        <Tabs value={tab} onChange={setTab}>
          <Tabs.List className="md-tabs__list" aria-label="메일함">
            <Tabs.Tab className="md-tabs__tab" value="inbox">
              <span aria-hidden>📥</span>
              받은 메일
              <span className="md-tabs__badge">12</span>
            </Tabs.Tab>
            <Tabs.Tab className="md-tabs__tab" value="sent">
              <span aria-hidden>📤</span>
              보낸 메일
            </Tabs.Tab>
            <button type="button" className="md-tabs__adder" onClick={() => setAdded((n) => n + 1)}>
              메일함 추가
            </button>
          </Tabs.List>

          <Tabs.Panel className="md-tabs__panel" value="inbox">
            <p className="md-caption">읽지 않은 메일 12통.</p>
            <p className="md-caption">추가 버튼을 누른 횟수: {added}</p>
          </Tabs.Panel>
          <Tabs.Panel className="md-tabs__panel" value="sent">
            <p className="md-caption">어제 보낸 메일 3통.</p>
            <p className="md-caption">추가 버튼을 누른 횟수: {added}</p>
          </Tabs.Panel>
        </Tabs>
      </div>
    );
  },
};
