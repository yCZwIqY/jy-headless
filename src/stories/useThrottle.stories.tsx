import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { useThrottle } from '../hooks';
import './material/hooks.css';

type Args = { delay: number };

const meta = {
  title: 'Hooks/useThrottle',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `클릭이나 스크롤이 이어질 때 콜백의 실행 빈도를 제한합니다.

\`useThrottle(callback, delay)\`가 반환한 함수를 연속으로 호출하면 남은 대기 시간이 끝날 때 가장 최근 인자로 콜백이 실행됩니다. 마운트 직후 첫 호출도 지연될 수 있습니다. 컴포넌트가 사라지면 예약된 실행은 취소됩니다.

버튼을 빠르게 여러 번 눌러 클릭 횟수와 콜백 실행 횟수를 비교해 보세요.`,
      },
    },
  },
  args: { delay: 1000 },
  argTypes: {
    delay: {
      description: '콜백 실행 간격(ms)',
      control: { type: 'range', min: 100, max: 2000, step: 100 },
    },
  },
} satisfies Meta<Args>;

export default meta;

export const Clicks: StoryObj<Args> = {
  name: '연속 클릭',
  render: function Demo({ delay }) {
    const [clicks, setClicks] = useState(0);
    const [runs, setRuns] = useState(0);
    const count = useThrottle(() => setRuns((n) => n + 1), delay);

    return (
      <div className="jyh-hook-demo">
        <button
          type="button"
          onClick={() => {
            setClicks((n) => n + 1);
            count();
          }}
        >
          연속으로 클릭하기
        </button>
        <output>
          클릭 {clicks}회 · 실행 {runs}회
        </output>
        <small>실행 간격은 {delay}ms입니다.</small>
      </div>
    );
  },
};
