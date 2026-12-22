import type { Meta, StoryObj } from '@storybook/react';
import { ChangeEvent, useState, type CSSProperties } from 'react';
import { NumberInput } from '../Input';

import './material/index.css';

const NEAR_MAX = {
  '--md-field-outline': 'var(--md-sys-color-tertiary)',
  '--md-field-accent': 'var(--md-sys-color-tertiary)',
  '--md-field-support': 'var(--md-sys-color-tertiary)',
} as CSSProperties;

const meta = {
  title: 'Components/Input/NumberInput',
  component: NumberInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `금액이나 수량을 입력할 때 최댓값을 제한하고 천 단위 구분자를 표시합니다.

**값 읽기** — \`event.target.value\`는 문자열입니다. \`useThousandsSeparator\`를 켜면 표시 형식이 그대로 전달됩니다. 예를 들어 \`"12,000"\`을 계산에 쓰려면 먼저 쉼표를 제거하세요. 빈 문자열은 0과 구분해 처리하세요.

**입력 범위** — \`max\`를 초과하면 최댓값으로 보정합니다. 현재 \`max={0}\`은 제한으로 적용되지 않습니다.`,
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    max: {
      control: 'number',
      description: '입력 가능한 최대 숫자',
    },
    useThousandsSeparator: {
      control: 'boolean',
      description: '천 단위 구분자를 표시합니다. 변경 이벤트에도 구분자가 포함됩니다.',
    },
    placeholder: {
      control: 'text',
      description: '플레이스홀더 텍스트',
    },
  },
} satisfies Meta<typeof NumberInput>;

export default meta;
type Story = StoryObj<typeof meta>;

// 기본 숫자 입력
export const Default: Story = {
  name: '기본 입력',
  args: {
    placeholder: '숫자를 입력하세요',
  },
  render: (args) => {
    const [value, setValue] = useState('');
    return (
      <div className='md-stage'>
        <div className='md-field'>
          <div className='md-field__box'>
            <NumberInput
              {...args}
              id='ni-default'
              className='md-field__input'
              value={value}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
            />
            <label className='md-field__label' htmlFor='ni-default'>
              숫자
            </label>
          </div>
          <div className='md-field__support'>
            <span className='md-field__supporting-text'>입력된 값: {value || '없음'}</span>
          </div>
        </div>
      </div>
    );
  },
};

// 천 단위 콤마 구분
export const WithThousandsSeparator: Story = {
  name: '천 단위 구분자',
  parameters: {
    docs: {
      description: { story: '12345를 입력하고 화면에 표시된 값과 쉼표를 제거한 값을 비교하세요.' },
    },
  },
  args: {
    placeholder: '금액을 입력하세요',
    useThousandsSeparator: true,
  },
  render: (args) => {
    const [value, setValue] = useState('');
    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className='md-field'>
            <div className='md-field__box'>
              <NumberInput
                {...args}
                id='ni-amount'
                className='md-field__input'
                value={value}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
              />
              <label className='md-field__label' htmlFor='ni-amount'>
                금액
              </label>
            </div>
          </div>
          <div className='md-readout'>
            <div className='md-caption'>표시 값: {value || '없음'}</div>
            <div className='md-caption md-caption--accent'>
              실제 값: {value ? value.replace(/,/g, '') : '없음'}
            </div>
          </div>
        </div>
      </div>
    );
  },
};

// 최대값 제한
export const WithMaxValue: Story = {
  name: '최댓값 제한',
  parameters: {
    docs: { description: { story: '100보다 큰 수를 입력하면 값이 100으로 바뀝니다.' } },
  },
  args: {
    placeholder: '최대 100까지 입력 가능',
    max: 100,
  },
  render: (args) => {
    const [value, setValue] = useState('');
    return (
      <div className='md-stage'>
        <div className='md-field'>
          <div className='md-field__box'>
            <NumberInput
              {...args}
              id='ni-max'
              className='md-field__input'
              value={value}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
            />
            <label className='md-field__label' htmlFor='ni-max'>
              점수
            </label>
          </div>
          <div className='md-field__support'>
            <span className='md-field__supporting-text'>
              최대값: {args.max} (현재: {value || 0})
            </span>
          </div>
        </div>
      </div>
    );
  },
};

// 최대값 + 천 단위 구분
export const WithMaxAndSeparator: Story = {
  name: '금액 상한과 표시 형식',
  parameters: {
    docs: {
      description: {
        story:
          '최대 1,000,000까지 입력할 수 있습니다. 상한을 적용한 뒤 천 단위 구분자를 표시합니다.',
      },
    },
  },
  args: {
    placeholder: '최대 1,000,000까지 입력',
    max: 1000000,
    useThousandsSeparator: true,
  },
  render: (args) => {
    const [value, setValue] = useState('');
    const numericValue = value ? Number(value.replace(/,/g, '')) : 0;
    const isNearMax = numericValue > (args.max || 0) * 0.9;

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className='md-field' style={isNearMax ? NEAR_MAX : undefined}>
            <div className='md-field__box'>
              <NumberInput
                {...args}
                id='ni-budget'
                className='md-field__input'
                value={value}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
              />
              <label className='md-field__label' htmlFor='ni-budget'>
                예산
              </label>
            </div>
            <div className='md-field__support'>
              <span className='md-field__supporting-text'>
                {numericValue.toLocaleString()} / {args.max?.toLocaleString()}
              </span>
            </div>
          </div>
          {isNearMax && (
            <div className='md-caption' style={NEAR_MAX}>
              ⚠️ 최대값에 가까워지고 있습니다
            </div>
          )}
        </div>
      </div>
    );
  },
};

// 가격 입력 예제
export const PriceInput: Story = {
  name: '원화 금액 입력',
  parameters: {
    docs: { description: { story: '단위는 입력란 밖에 표시하고 금액만 상태에 저장합니다.' } },
  },
  render: () => {
    const [value, setValue] = useState('');
    const numericValue = value ? Number(value.replace(/,/g, '')) : 0;

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className='md-stack md-stack--row'>
            <div className='md-field'>
              <div className='md-field__box'>
                <NumberInput
                  id='ni-price'
                  className='md-field__input'
                  placeholder='0'
                  value={value}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
                  useThousandsSeparator
                  style={{ textAlign: 'right' }}
                />
                <label className='md-field__label' htmlFor='ni-price'>
                  가격
                </label>
              </div>
            </div>
            <span>원</span>
          </div>
          <div className='md-readout'>
            <div className='md-caption'>
              {numericValue > 0 ? `총 ${value}원` : '금액을 입력해 주세요'}
            </div>
          </div>
        </div>
      </div>
    );
  },
};

// 계산기 스타일
export const CalculatorStyle: Story = {
  name: '두 수 더하기',
  parameters: {
    docs: {
      description: { story: '두 입력값에서 쉼표를 제거하고 숫자로 변환한 뒤 합계를 계산합니다.' },
    },
  },
  render: () => {
    const [num1, setNum1] = useState('');
    const [num2, setNum2] = useState('');
    const result =
      num1 && num2
        ? (Number(num1.replace(/,/g, '')) + Number(num2.replace(/,/g, ''))).toLocaleString()
        : '0';

    return (
      <div className='md-stage'>
        <div
          className='md-stack'
          style={{
            padding: 16,
            borderRadius: 'var(--md-sys-shape-corner-medium)',
            backgroundColor: 'var(--md-sys-color-surface-container-low)',
          }}
        >
          <strong>간단한 계산기</strong>
          <div className='md-field'>
            <div className='md-field__box'>
              <NumberInput
                id='ni-calc-1'
                className='md-field__input'
                placeholder='첫 번째 숫자'
                value={num1}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNum1(e.target.value)}
                useThousandsSeparator
              />
              <label className='md-field__label' htmlFor='ni-calc-1'>
                첫 번째 값
              </label>
            </div>
          </div>
          <div className='md-caption' style={{ textAlign: 'center' }}>
            +
          </div>
          <div className='md-field'>
            <div className='md-field__box'>
              <NumberInput
                id='ni-calc-2'
                className='md-field__input'
                placeholder='두 번째 숫자'
                value={num2}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNum2(e.target.value)}
                useThousandsSeparator
              />
              <label className='md-field__label' htmlFor='ni-calc-2'>
                두 번째 값
              </label>
            </div>
          </div>
          <div className='md-readout' style={{ textAlign: 'center' }}>
            <strong>= {result}</strong>
          </div>
        </div>
      </div>
    );
  },
};

// 수량 입력 (최대값 있음)
export const QuantityInput: Story = {
  name: '주문 수량 선택',
  parameters: {
    docs: {
      description: {
        story: '버튼과 입력란이 같은 수량을 공유합니다. 최대 주문 수량은 99개입니다.',
      },
    },
  },
  render: () => {
    const [quantity, setQuantity] = useState('1');
    const max = 99;
    const numericValue = quantity ? Number(quantity.replace(/,/g, '')) : 0;

    const increment = () => {
      if (numericValue < max) {
        setQuantity(String(numericValue + 1));
      }
    };

    const decrement = () => {
      if (numericValue > 1) {
        setQuantity(String(numericValue - 1));
      }
    };

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className='md-stack md-stack--row'>
            <button onClick={decrement} disabled={numericValue <= 1}>
              -
            </button>
            <div className='md-field' style={{ '--md-field-width': '96px' } as CSSProperties}>
              <div className='md-field__box'>
                <NumberInput
                  id='ni-quantity'
                  className='md-field__input'
                  placeholder=' '
                  value={quantity}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setQuantity(e.target.value)}
                  max={max}
                  style={{ textAlign: 'center' }}
                />
                <label className='md-field__label' htmlFor='ni-quantity'>
                  수량
                </label>
              </div>
            </div>
            <button onClick={increment} disabled={numericValue >= max}>
              +
            </button>
          </div>
          <div className='md-caption'>
            수량: {quantity} (최대 {max}개)
          </div>
        </div>
      </div>
    );
  },
};

// 대용량 숫자 입력
export const LargeNumberInput: Story = {
  name: '파일 크기 환산',
  parameters: {
    docs: {
      description: {
        story: '바이트 단위로 값을 입력하면 다른 단위로 환산한 결과를 볼 수 있습니다.',
      },
    },
  },
  render: () => {
    const [value, setValue] = useState('');
    const numericValue = value ? Number(value.replace(/,/g, '')) : 0;

    const formatBytes = (bytes: number) => {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
    };

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className='md-field'>
            <div className='md-field__box'>
              <NumberInput
                id='ni-bytes'
                className='md-field__input'
                placeholder='바이트 수를 입력하세요'
                value={value}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
                useThousandsSeparator
                max={999999999999}
              />
              <label className='md-field__label' htmlFor='ni-bytes'>
                바이트
              </label>
            </div>
          </div>
          <div className='md-readout'>
            <div className='md-caption'>입력된 바이트: {value || '0'}</div>
            <div className='md-caption md-caption--accent'>
              변환된 크기: {formatBytes(numericValue)}
            </div>
          </div>
        </div>
      </div>
    );
  },
};

// 전화번호 스타일 (숫자만, 구분자 없음)
export const PhoneNumberStyle: Story = {
  name: '전화번호 표시',
  parameters: {
    docs: {
      description: {
        story:
          '앞자리 0을 유지하기 위해 숫자 문자열을 저장하고, 아래 미리보기에만 하이픈을 추가합니다.',
      },
    },
  },
  render: () => {
    const [value, setValue] = useState('');

    const formatPhoneNumber = (val: string) => {
      const cleaned = val.replace(/\D/g, '');
      if (cleaned.length <= 3) return cleaned;
      if (cleaned.length <= 7) return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 7)}-${cleaned.slice(7, 11)}`;
    };

    return (
      <div className='md-stage'>
        <div className='md-field'>
          <div className='md-field__box'>
            <NumberInput
              id='ni-phone'
              className='md-field__input'
              placeholder='전화번호 (숫자만)'
              value={value}
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                const cleaned = e.target.value.replace(/\D/g, '');
                if (cleaned.length <= 11) {
                  setValue(cleaned);
                }
              }}
              max={99999999999}
            />
            <label className='md-field__label' htmlFor='ni-phone'>
              전화번호
            </label>
          </div>
          <div className='md-field__support'>
            <span className='md-field__supporting-text'>
              포맷된 번호: {value ? formatPhoneNumber(value) : '-'}
            </span>
          </div>
        </div>
      </div>
    );
  },
};
