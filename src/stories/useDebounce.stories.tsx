import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { useDebounce } from '../hooks';
import './material/hooks.css';

type Args = { delay: number };

const meta = {
  title: 'Hooks/useDebounce',
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `검색어 입력이 멈춘 뒤 한 번만 검색하고 싶을 때 사용합니다.

\`useDebounce(callback, delay)\`가 반환한 함수를 호출할 때마다 대기 시간이 다시 시작됩니다. 마지막 호출에서 전달한 값으로 콜백이 실행됩니다. 컴포넌트가 사라지면 예약된 실행은 취소됩니다.

검색어를 빠르게 입력한 다음 잠시 멈춰 보세요. 아래에는 마지막으로 검색한 단어가 표시됩니다.`,
      },
    },
  },
  args: { delay: 400 },
  argTypes: {
    delay: {
      description: '마지막 입력 후 기다리는 시간(ms)',
      control: { type: 'range', min: 100, max: 2000, step: 100 },
    },
  },
} satisfies Meta<Args>;

export default meta;

export const Search: StoryObj<Args> = {
  name: '검색어 입력',
  render: function Demo({ delay }) {
    const [query, setQuery] = useState('');
    const [result, setResult] = useState('');
    const search = useDebounce(setResult, delay);

    return (
      <div className="jyh-hook-demo">
        <label>
          검색어
          <input
            type="search"
            value={query}
            placeholder="검색어를 입력하세요"
            onChange={(event) => {
              setQuery(event.target.value);
              search(event.target.value);
            }}
          />
        </label>
        <output>마지막 검색어 · {result || '없음'}</output>
        <small>입력을 멈추면 {delay}ms 후에 검색합니다.</small>
      </div>
    );
  },
};
