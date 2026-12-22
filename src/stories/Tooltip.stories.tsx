import { Meta, StoryObj } from '@storybook/react';
import { Tooltip } from '../Tooltip/Tooltip';

// 이 한 줄과 아래 className이 M3 스킨의 전부다. 라이브러리는 건드리지 않았다.
import './material/index.css';

// 같은 파일을 문서에 싣기 위한 원문. `?raw`라 적용되는 파일과 어긋날 수 없다.
import indexCss from './material/index.css?raw';
import tooltipCss from './material/tooltip.css?raw';
import { skinDocs } from './skin-docs';

const LEAD = `
이 페이지의 Material 룩은 CSS 파일 하나와 \`className\`이 전부다. \`src/Tooltip\`은 한 줄도
바뀌지 않았다.

스토리 맨 위의 \`import './material/index.css'\` 한 줄과 각 스토리의 **Show code**에 보이는
JSX, 이 두 쪽을 그대로 가져가면 같은 화면이 나온다. \`Tooltip\`은 \`className\`도 \`style\`도
받지 않아서, 스타일을 입힐 수 있는 표면은 \`popover\`로 넘기는 노드 하나뿐이다. 그래서 여기서는
문자열 대신 \`<span className="md-tooltip">\`을 넘긴다.

아래 블록은 \`?raw\`로 읽어 온 파일 원문이라 실제로 적용되는 스타일시트와 어긋날 수 없다.
색·타이포·모션 토큰(\`material/tokens.css\`)은 페이지마다 반복하지 않으려고 TextInput 문서에
한 번만 실었다.
`;

const meta: Meta<typeof Tooltip> = {
  title: 'Components/Tooltip',
  component: Tooltip,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: skinDocs(LEAD, [
          ['material/index.css', indexCss],
          ['material/tooltip.css', tooltipCss],
        ]),
      },
    },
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
