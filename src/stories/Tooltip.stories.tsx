import { Meta, StoryObj } from '@storybook/react';
import { Tooltip } from '../Tooltip/Tooltip';

// 이 한 줄과 아래 className이 M3 스킨의 전부다. 라이브러리는 건드리지 않았다.
import './material/index.css';

const meta: Meta<typeof Tooltip> = {
  title: 'Components/Tooltip',
  component: Tooltip,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    direction: {
      description: '팝오버가 표시될 방향을 지정합니다.',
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
      description: '팝오버를 트리거할 타겟 요소입니다.',
    },
    popover: {
      description: '팝오버에 표시될 콘텐츠입니다.',
    },
    gap: {
      description: '타겟 요소와 팝오버 사이의 간격(px)입니다.',
      control: 'number',
    },
    portalKey: {
      description: 'Portal의 고유 식별자입니다. 여러 팝오버를 구분할 때 사용합니다.',
    },
    rootId: {
      description: '포털을 mount 할 요소의 id입니다. 없으면 document.body로 떨어집니다.',
      control: 'text',
    },
  },
};

export default meta;

type Story = StoryObj<typeof Tooltip>;

export const Direction: Story = {
  name: '방향별 배치',
  parameters: {
    docs: {
      description: {
        story: '팝오버를 8가지 방향으로 배치한 예시입니다. 각 버튼에 마우스를 올려보세요.',
      },
    },
  },
  args: {
    children: (
      <div
        style={{
          padding: '4px',
          border: '1px solid black',
          textAlign: 'center',
          borderRadius: '8px',
        }}
      >
        팝오버 테스트
      </div>
    ),
  },
  /*
   * Tooltip exposes no className, no style and no rest spread: the `popover`
   * ReactNode is the ONLY stylable surface it has. So the Material treatment
   * is to hand it an element the story owns. A raw string reaches nothing.
   *
   * nth-child(6) is handed a rich tooltip instead of a plain one, to show the
   * node can be arbitrary markup rather than a line of text. The grid itself
   * is unchanged: 9 cells, cell 5 still an empty <span/>.
   */
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
      <Tooltip
        {...args}
        popover={<span className="md-tooltip">top-left</span>}
        direction="top-left"
      />
      <Tooltip
        {...args}
        popover={<span className="md-tooltip">top-center / top</span>}
        direction="top-center"
      />
      <Tooltip
        {...args}
        popover={<span className="md-tooltip">top-right</span>}
        direction="top-right"
      />
      <Tooltip {...args} popover={<span className="md-tooltip">left</span>} direction="left" />
      <span />
      <Tooltip
        {...args}
        direction="right"
        popover={
          <span className="md-tooltip md-tooltip--rich">
            <span className="md-tooltip__title">right</span>
            말풍선은 문자열이 아니라 노드라서, 제목과 본문이 있는 rich tooltip도 그대로 들어간다.
          </span>
        }
      />
      <Tooltip
        {...args}
        popover={<span className="md-tooltip">bottom-left</span>}
        direction="bottom-left"
      />
      <Tooltip
        {...args}
        popover={<span className="md-tooltip">bottom-center / bottom</span>}
        direction="bottom-center"
      />
      <Tooltip
        {...args}
        popover={<span className="md-tooltip">bottom-right</span>}
        direction="bottom-right"
      />
    </div>
  ),
};
