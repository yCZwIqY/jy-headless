import type { Meta, StoryObj } from '@storybook/react';
import { ChangeEvent, useState, type CSSProperties } from 'react';
import { NumberInput } from '../Input';

// 이 한 줄과 아래 className이 M3 스킨의 전부다. 라이브러리는 건드리지 않았다.
import './material/index.css';

// 같은 파일을 문서에 싣기 위한 원문. `?raw`라 적용되는 파일과 어긋날 수 없다.
import indexCss from './material/index.css?raw';
import fieldCss from './material/field.css?raw';
import { skinDocs } from './skin-docs';

/*
 * Dressed in Material Design 3 with no wrapper component, exactly like
 * TextInput.stories.tsx: NumberInput itself takes `className`, and the four
 * lines of markup around it are written inline by each story.
 *
 * The floating label is pure CSS. Every input carries a placeholder so
 * `:placeholder-shown` can tell empty from filled; QuantityInput has nothing
 * real to say, so it passes a single space.
 *
 * Every export name and every readout string the verification map in
 * .claude/skills/verify-jy-headless/features/number-input.md quotes is kept.
 */

/*
 * A field sitting on a container surface rather than the page surface. The
 * floated label paints its own background to punch a notch through the
 * outline, so it has to be told what it is sitting on.
 */
const ON_CONTAINER = {
  '--md-field-notch-bg': 'var(--md-sys-color-surface-container-low)',
} as CSSProperties;

/*
 * The near-the-limit warning. M3 has no warning role, so this borrows the
 * tertiary colour by overriding the two custom properties .md-field already
 * reads, which is cheaper than a whole tone class for one story.
 */
const NEAR_MAX = {
  '--md-field-outline': 'var(--md-sys-color-tertiary)',
  '--md-field-accent': 'var(--md-sys-color-tertiary)',
  '--md-field-support': 'var(--md-sys-color-tertiary)',
} as CSSProperties;

const LEAD = `
이 페이지의 Material 룩은 CSS 파일 하나와 \`className\`이 전부다. \`src/Input\`은 한 줄도
바뀌지 않았다.

스토리 맨 위의 \`import './material/index.css'\` 한 줄과 각 스토리의 **Show code**에 보이는
JSX, 이 두 쪽을 그대로 가져가면 같은 화면이 나온다. 경고 톤이나 컨테이너 배경처럼 스토리마다
다른 값은 \`field.css\`가 이미 읽고 있는 custom property를 \`style\`로 덮어쓴 것이고, 새
클래스를 만들지 않았다.

아래 블록은 \`?raw\`로 읽어 온 파일 원문이라 실제로 적용되는 스타일시트와 어긋날 수 없다.
색·타이포·모션 토큰(\`material/tokens.css\`)은 페이지마다 반복하지 않으려고 TextInput 문서에
한 번만 실었다.
`;

const meta = {
  title: 'Components/Input/NumberInput',
  component: NumberInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: skinDocs(LEAD, [
          ['material/index.css', indexCss],
          ['material/field.css', fieldCss],
        ]),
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
      description: '천 단위 콤마 구분자 사용 여부',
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
              {numericValue > 0 ? `총 ${value}원` : '금액을 입력해주세요'}
            </div>
          </div>
        </div>
      </div>
    );
  },
};

// 계산기 스타일
export const CalculatorStyle: Story = {
  render: () => {
    const [num1, setNum1] = useState('');
    const [num2, setNum2] = useState('');
    const result =
      num1 && num2
        ? (
          Number(num1.replace(/,/g, '')) + Number(num2.replace(/,/g, ''))
        ).toLocaleString()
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
          <div className='md-field' style={ON_CONTAINER}>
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
          <div className='md-field' style={ON_CONTAINER}>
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
            {/*
              No placeholder text to show, but `:placeholder-shown` is what
              floats the label, so the attribute still has to be there. A
              single space is a placeholder; an empty string is not.
            */}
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
  render: () => {
    const [value, setValue] = useState('');
    const numericValue = value ? Number(value.replace(/,/g, '')) : 0;

    const formatBytes = (bytes: number) => {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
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
