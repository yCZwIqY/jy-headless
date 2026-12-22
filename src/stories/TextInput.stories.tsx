import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { TextInput } from '../Input';

// 이 한 줄과 아래 className이 M3 스킨의 전부다. 라이브러리는 건드리지 않았다.
import './material/index.css';

// 같은 파일을 문서에 싣기 위한 원문. `?raw`라 적용되는 파일과 어긋날 수 없다.
import indexCss from './material/index.css?raw';
import tokensCss from './material/tokens.css?raw';
import fieldCss from './material/field.css?raw';
import { skinDocs } from './skin-docs';

/*
 * Dressed in Material Design 3 with no wrapper component. Every story renders
 * TextInput itself, hands it `className='md-field__input'`, and surrounds it
 * with four lines of plain markup the story writes inline. The look is in
 * ./material/field.css; nothing in src/Input changed.
 *
 * The floating label needs no JavaScript at all. `:placeholder-shown` is false
 * exactly when the input holds a value, so "filled" and "focused" are both
 * readable from the DOM and no story holds label state. That is why every
 * input below carries a placeholder: a single space when it has nothing real
 * to say.
 *
 * The error tone and the character counter are the story's own markup and the
 * story's own state, which is honest -- no component in this library emits
 * `aria-invalid`, so the tone was always the consumer's call.
 *
 * Every export name, and every readout string the verification map in
 * .claude/skills/verify-jy-headless/features/text-input.md quotes, is kept.
 */

const LEAD = `
이 페이지의 Material 룩은 CSS 파일 하나와 \`className\`이 전부다. \`src/Input\`은 한 줄도
바뀌지 않았다.

스토리 맨 위의 \`import './material/index.css'\` 한 줄과 각 스토리의 **Show code**에 보이는
JSX, 이 두 쪽을 그대로 가져가면 같은 화면이 나온다. 떠오르는 라벨에는 JavaScript가 한 줄도
들어가지 않는다. \`:placeholder-shown\`이 비어 있음과 채워짐을 이미 구분해 주기 때문에
CSS만으로 충분하다.

아래 블록은 \`?raw\`로 읽어 온 파일 원문이라 실제로 적용되는 스타일시트와 어긋날 수 없다.
\`tokens.css\`는 여섯 컴포넌트가 함께 읽는 색·타이포·모션 값이고, 페이지마다 반복하지
않으려고 이 문서에 한 번만 싣는다.
`;

const meta = {
  title: 'Components/Input/TextInput',
  component: TextInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: skinDocs(LEAD, [
          ['material/index.css', indexCss],
          ['material/tokens.css', tokensCss],
          ['material/field.css', fieldCss],
        ]),
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    maxLength: {
      control: 'number',
      description: '입력 가능한 최대 문자 수',
    },
    pattern: {
      control: 'text',
      description: '입력 값을 검증할 정규식 패턴',
    },
    disallowPattern: {
      control: 'object',
      description: '허용하지 않을 문자 패턴',
    },
    trimWhitespace: {
      control: 'boolean',
      description: 'blur 시 공백 제거 여부',
    },
    debounceMs: {
      control: 'number',
      description: 'debounce 지연 시간 (ms)',
    },
    throttleMs: {
      control: 'number',
      description: 'throttle 지연 시간 (ms)',
    },
    placeholder: {
      control: 'text',
      description: '플레이스홀더 텍스트',
    },
  },
} satisfies Meta<typeof TextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

// 기본 텍스트 입력
export const Default: Story = {
  args: {
    placeholder: '텍스트를 입력하세요',
  },
  render: (args) => (
    <div className='md-stage'>
      <div className='md-field'>
        <div className='md-field__box'>
          <TextInput {...args} id='ti-default' className='md-field__input' />
          <label className='md-field__label' htmlFor='ti-default'>
            텍스트
          </label>
        </div>
      </div>
    </div>
  ),
};

// 최대 길이 제한
export const WithMaxLength: Story = {
  args: {
    placeholder: '최대 10자까지 입력 가능',
    maxLength: 10,
  },
  render: (args) => {
    const [value, setValue] = useState('');
    return (
      <div className='md-stage'>
        <div className='md-field'>
          <div className='md-field__box'>
            <TextInput
              {...args}
              id='ti-nickname'
              className='md-field__input'
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <label className='md-field__label' htmlFor='ti-nickname'>
              닉네임
            </label>
          </div>
          <div className='md-field__support'>
            <span className='md-field__counter'>
              {value.length} / {args.maxLength}
            </span>
          </div>
        </div>
      </div>
    );
  },
};

// 숫자만 입력
export const NumbersOnly: Story = {
  args: {
    placeholder: '숫자만 입력 가능',
    pattern: '^[0-9]*$',
  },
  render: (args) => {
    const [value, setValue] = useState('');
    return (
      <div className='md-stage'>
        <div className='md-field'>
          <div className='md-field__box'>
            <TextInput
              {...args}
              id='ti-numbers'
              className='md-field__input'
              inputMode='numeric'
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <label className='md-field__label' htmlFor='ti-numbers'>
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

// 특수문자 불허
export const DisallowSpecialCharacters: Story = {
  args: {
    placeholder: '영문과 숫자만 입력 가능',
    disallowPattern: /^[a-zA-Z0-9]*$/,
  },
  render: (args) => {
    const [value, setValue] = useState('');
    return (
      <div className='md-stage'>
        <div className='md-field'>
          <div className='md-field__box'>
            <TextInput
              {...args}
              id='ti-userid'
              className='md-field__input'
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <label className='md-field__label' htmlFor='ti-userid'>
              아이디
            </label>
          </div>
          <div className='md-field__support'>
            <span className='md-field__supporting-text'>특수문자는 입력할 수 없습니다</span>
          </div>
        </div>
      </div>
    );
  },
};

// 공백 자동 제거
export const TrimWhitespace: Story = {
  args: {
    placeholder: 'blur 시 앞뒤 공백이 제거됩니다',
    trimWhitespace: true,
  },
  render: (args) => {
    const [value, setValue] = useState('');
    return (
      <div className='md-stage'>
        <div className='md-field'>
          <div className='md-field__box'>
            <TextInput
              {...args}
              id='ti-trim'
              className='md-field__input'
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <label className='md-field__label' htmlFor='ti-trim'>
              공백 정리
            </label>
          </div>
          <div className='md-field__support'>
            <span className='md-field__supporting-text'>
              입력 후 포커스를 해제하면 공백이 제거됩니다
            </span>
          </div>
        </div>
      </div>
    );
  },
};

// Debounce 적용
export const WithDebounce: Story = {
  args: {
    placeholder: '입력 후 300ms 후 반영됩니다',
    debounceMs: 300,
  },
  render: (args) => {
    const [value, setValue] = useState('');
    const [debouncedValue, setDebouncedValue] = useState('');

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className='md-field'>
            <div className='md-field__box'>
              <TextInput
                {...args}
                id='ti-debounce'
                className='md-field__input'
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onDebouncedChange={setDebouncedValue}
              />
              <label className='md-field__label' htmlFor='ti-debounce'>
                검색어
              </label>
            </div>
          </div>
          <div className='md-readout'>
            <div className='md-caption'>즉시 반영: {value}</div>
            <div className='md-caption md-caption--accent'>
              Debounced (300ms): {debouncedValue}
            </div>
          </div>
        </div>
      </div>
    );
  },
};

// Throttle 적용
export const WithThrottle: Story = {
  args: {
    placeholder: '500ms마다 한 번씩만 반영됩니다',
    throttleMs: 500,
  },
  render: (args) => {
    const [value, setValue] = useState('');
    const [throttledValue, setThrottledValue] = useState('');

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className='md-field'>
            <div className='md-field__box'>
              <TextInput
                {...args}
                id='ti-throttle'
                className='md-field__input'
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onThrottledChange={setThrottledValue}
              />
              <label className='md-field__label' htmlFor='ti-throttle'>
                검색어
              </label>
            </div>
          </div>
          <div className='md-readout'>
            <div className='md-caption'>즉시 반영: {value}</div>
            <div className='md-caption md-caption--accent'>
              Throttled (500ms): {throttledValue}
            </div>
          </div>
        </div>
      </div>
    );
  },
};

// 복합 예제: 비밀번호 입력
export const PasswordInput: Story = {
  render: () => {
    const [value, setValue] = useState('');
    const [isValid, setIsValid] = useState(true);
    const [error, setError] = useState<string>();

    const passwordValidator = (val: string) => {
      if (!val) return true;
      if (val.length < 8) {
        return '비밀번호는 최소 8자 이상이어야 합니다';
      }
      if (!/[A-Z]/.test(val)) {
        return '대문자를 최소 1개 포함해야 합니다';
      }
      if (!/[a-z]/.test(val)) {
        return '소문자를 최소 1개 포함해야 합니다';
      }
      if (!/[0-9]/.test(val)) {
        return '숫자를 최소 1개 포함해야 합니다';
      }
      return true;
    };

    // No component emits aria-invalid, so the tone is a class this story picks
    // and puts on its own wrapper. `md-field--error` / `--success` swap the
    // outline, the label and the supporting text in one go.
    const tone = !isValid && error ? 'md-field--error' : isValid && value ? 'md-field--success' : '';

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className={`md-field ${tone}`}>
            <div className='md-field__box'>
              <TextInput
                id='ti-password'
                className='md-field__input'
                type='password'
                placeholder='비밀번호를 입력하세요'
                value={value}
                onChange={(e) => setValue(e.target.value)}
                validator={passwordValidator}
                onValidate={(valid, err) => {
                  setIsValid(valid);
                  setError(err);
                }}
                maxLength={20}
              />
              <label className='md-field__label' htmlFor='ti-password'>
                비밀번호
              </label>
            </div>
            <div className='md-field__support'>
              <span className='md-field__supporting-text'>
                {!isValid && error ? error : isValid && value ? '유효한 비밀번호입니다' : ''}
              </span>
              <span className='md-field__counter'>{value.length} / 20</span>
            </div>
          </div>
          <ul className='md-hint'>
            <li>• 8자 이상 20자 이하</li>
            <li>• 대문자, 소문자, 숫자 각 1개 이상 포함</li>
          </ul>
        </div>
      </div>
    );
  },
};

// 한글 입력 (Composition 이벤트)
export const KoreanInput: Story = {
  render: () => {
    const [value, setValue] = useState('');
    const [isComposing, setIsComposing] = useState(false);

    return (
      <div className='md-stage'>
        <div className='md-stack'>
          <div className='md-field'>
            <div className='md-field__box'>
              <TextInput
                id='ti-korean'
                className='md-field__input'
                placeholder='한글을 입력해보세요'
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onCompositionStart={() => setIsComposing(true)}
                onCompositionEnd={() => setIsComposing(false)}
                maxLength={20}
              />
              <label className='md-field__label' htmlFor='ti-korean'>
                이름
              </label>
            </div>
          </div>
          <div className='md-readout'>
            <div className='md-caption'>입력 중: {isComposing ? '예' : '아니오'}</div>
            <div className='md-caption'>문자 수: {value.length} / 20</div>
          </div>
        </div>
      </div>
    );
  },
};
