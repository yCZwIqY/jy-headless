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
   * All eight popovers are the same plain tooltip on purpose. This grid exists
   * to compare placements against identical targets, and one cell drawn three
   * times wider than its siblings compares nothing. The rich variant has its
   * own story below. 9 cells, cell 5 still an empty <span/>.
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
      <Tooltip {...args} direction="right" popover={<span className="md-tooltip">right</span>} />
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

/*
 * The rich tooltip, standing on its own because it cannot stand in the grid:
 * at 312px it is three times a plain tooltip's width, and a placement
 * comparison needs eight popovers of the same size or it compares nothing.
 *
 * This is the one story that passes `gap`. A 312px card sitting flush against
 * its anchor reads as a layout mistake, and M3 offsets rich tooltips anyway.
 * The grid above stays at the default 0: its verification map pins exact
 * `popover.left == target.right` style equalities, and those are worth more
 * than a few px of air.
 */
export const Rich: Story = {
  name: '리치 툴팁',
  parameters: {
    docs: {
      description: {
        story:
          '`popover`는 문자열이 아니라 ReactNode다. 그래서 제목과 본문이 있는 M3 rich tooltip도 그대로 넘어간다.',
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
          마지막 저장 오후 2:14. 편집을 멈추면 30초 뒤에 자동으로 다시 저장됩니다.
        </span>
      }
    >
      <span
        style={{
          display: 'inline-block',
          padding: '4px 12px',
          border: '1px solid black',
          borderRadius: '8px',
        }}
      >
        자동 저장 켜짐
      </span>
    </Tooltip>
  ),
};
