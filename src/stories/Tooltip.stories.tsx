import { Meta, StoryObj } from '@storybook/react';
import { Tooltip } from '../Tooltip/Tooltip';

import './material/index.css';

const meta: Meta<typeof Tooltip> = {
  title: 'Components/Tooltip',
  component: Tooltip,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `버튼이나 아이콘에 마우스를 올리면 짧은 설명을 표시합니다. 아래 화살표에 마우스를 올려 여덟 가지 배치를 비교해 보세요.

**배치** — 기준 요소를 자식으로 넣고 \`popover\`에 설명을 전달합니다. \`direction\`으로 방향을, \`gap\`으로 간격을 지정합니다. 공간이 부족하면 기본적으로 반대 방향을 시도합니다.

**접근성** — 현재 키보드 포커스만으로는 열리지 않으며 \`aria-describedby\`도 자동으로 연결되지 않습니다. 필수 정보는 화면에 항상 표시하세요.

**스타일** — 떠 있는 요소를 이 컴포넌트가 직접 그리지 않습니다. \`popover\`에 넘기는 요소에 스타일을 직접 지정하세요.`,
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    direction: {
      description: '툴팁가 표시될 방향을 지정합니다.',
      control: 'select',
      options: [
        'top-left',
        'top-center',
        'top',
        'top-right',
        'left',
        'right',
        'bottom-left',
        'bottom',
        'bottom-center',
        'bottom-right',
      ],
    },
    children: {
      description: '마우스를 올리면 툴팁이 열리는 기준 요소입니다.',
    },
    popover: {
      description: '툴팁에 표시될 콘텐츠입니다.',
    },
    gap: {
      description: '기준 요소와 툴팁 사이의 간격(px)입니다.',
      control: 'number',
    },
    portalKey: {
      description: '포털의 고유 식별자입니다. 여러 툴팁를 구분할 때 사용합니다.',
    },
    rootId: {
      description: '포털을 표시할 요소의 ID입니다. 요소를 찾지 못하면 document.body를 사용합니다.',
      control: 'text',
    },
  },
};

export default meta;

type Story = StoryObj<typeof Tooltip>;

export const Direction: Story = {
  name: '방향별 배치',

  render: (args) => (
    <div className="md-tooltip-grid">
      {(
        [
          ['top-left', '↖'],
          ['top-center', '↑'],
          ['top-right', '↗'],
          ['left', '←'],
          ['right', '→'],
          ['bottom-left', '↙'],
          ['bottom-center', '↓'],
          ['bottom-right', '↘'],
        ] as const
      ).map(([direction, arrow]) => (
        <Tooltip
          key={direction}
          {...args}
          direction={direction}
          popover={<span className="md-tooltip">{direction}</span>}
        >
          <span className="md-tooltip-target" aria-label={direction}>
            {arrow}
          </span>
        </Tooltip>
      ))}
    </div>
  ),
};

export const Rich: Story = {
  name: '제목과 본문이 있는 툴팁',
  parameters: {
    docs: {
      description: {
        story:
          '`popover`에 JSX를 전달하면 제목과 본문을 나누어 표시할 수 있습니다. 이 예제는 안내 문구 아래에 8px 간격을 둡니다.',
      },
    },
  },

  render: () => (
    <Tooltip
      direction="bottom-center"
      gap={8}
      popover={
        <span className="md-tooltip md-tooltip--rich">
          <span className="md-tooltip__title">자동 저장</span>
          오후 2시 14분에 저장했습니다. 편집을 멈추면 30초 뒤에 다시 저장합니다.
        </span>
      }
    >
      <span className="md-tooltip-target">자동 저장 켜짐</span>
    </Tooltip>
  ),
};
