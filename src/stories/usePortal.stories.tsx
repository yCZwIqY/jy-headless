import type { Meta, StoryObj } from '@storybook/react';
import { useRef, useState } from 'react';
import { usePortal, type UsePortalOptions } from '../hooks';
import './material/hooks.css';

type Args = Pick<UsePortalOptions, 'direction' | 'gap' | 'autoFlip'>;

const meta = {
  title: 'Hooks/usePortal',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `버튼 옆에 메뉴나 안내 문구를 띄울 때 사용합니다. 기준 요소의 ref를 \`targetRef\`에 전달하고, 반환된 \`render\` 함수에 표시할 JSX를 넣으세요.

**표시 위치** — 기본적으로 document.body에 렌더링합니다. 다른 요소를 사용하려면 \`rootId\`를 지정하세요. 해당 요소가 없고 \`fallbackToBody\`가 false이면 아무것도 표시하지 않습니다.

**열기와 닫기** — \`visible\`로 표시 여부를 제어합니다. 아래 버튼으로 안내 문구를 열고 방향과 간격을 바꿔 보세요. 버튼에 포커스가 있을 때 Esc를 누르면 닫힙니다.

**스크롤되는 컨테이너** — \`rootId\`가 \`position: relative\`인 요소를 가리키면 그 요소의 padding box가 기준이 됩니다. 컨테이너를 스크롤해도 안내 문구는 버튼에 붙어 있습니다.`,
      },
    },
  },
  args: { direction: 'bottom-center', gap: 12, autoFlip: true },
  argTypes: {
    direction: {
      description: '기준 요소에서 바라본 방향',
      control: 'select',
      options: [
        'top-left',
        'top-center',
        'top-right',
        'left',
        'right',
        'bottom-left',
        'bottom-center',
        'bottom-right',
      ],
    },
    gap: { description: '기준 요소와의 간격(px)', control: { type: 'range', min: 0, max: 32 } },
    autoFlip: { description: '공간이 부족하면 반대 방향을 시도합니다.', control: 'boolean' },
  },
} satisfies Meta<Args>;

export default meta;

export const Placement: StoryObj<Args> = {
  name: '버튼 옆에 안내 문구 표시하기',
  render: function Demo(options) {
    const targetRef = useRef<HTMLButtonElement>(null);
    const [visible, setVisible] = useState(false);
    const { render } = usePortal({ ...options, targetRef, visible });

    return (
      <div className="jyh-hook-demo jyh-portal-demo">
        <button
          type="button"
          ref={targetRef}
          aria-expanded={visible}
          onClick={() => setVisible((open) => !open)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setVisible(false);
          }}
        >
          안내 {visible ? '닫기' : '열기'}
        </button>
        {render(
          <span className="jyh-portal-message" role="status">
            저장 완료
          </span>,
        )}
      </div>
    );
  },
};

const SCROLL_ROOT_ID = 'jyh-portal-scroll-root';

export const ScrollableRoot: StoryObj<Args> = {
  name: '스크롤되는 컨테이너 안에 띄우기',
  args: { direction: 'bottom-center', gap: 12, autoFlip: false },
  render: function Demo(options) {
    const targetRef = useRef<HTMLButtonElement>(null);
    const [visible, setVisible] = useState(false);
    const { render } = usePortal({ ...options, targetRef, visible, rootId: SCROLL_ROOT_ID });

    return (
      <div className="jyh-hook-demo">
        <div className="jyh-portal-scroll-root" id={SCROLL_ROOT_ID}>
          <div className="jyh-portal-filler" />
          <button
            type="button"
            className="jyh-portal-trigger"
            ref={targetRef}
            aria-expanded={visible}
            onClick={() => setVisible((open) => !open)}
          >
            안내 {visible ? '닫기' : '열기'}
          </button>
          <div className="jyh-portal-filler" />
        </div>
        {render(
          <span className="jyh-portal-message" role="status">
            저장 완료
          </span>,
        )}
        <small>컨테이너를 스크롤해도 안내 문구가 버튼을 따라갑니다.</small>
      </div>
    );
  },
};
