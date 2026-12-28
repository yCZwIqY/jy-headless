import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { TextInput } from '../Input';

import './material/index.css';

const meta = {
  title: 'Components/Input/TextInput',
  component: TextInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `텍스트를 입력할 때 글자 수와 형식을 검사하고, 입력이 끝난 뒤 공백을 정리할 수 있습니다.

**입력 제어** — \`value\`에 현재 문자열을 전달하고 \`onChange\`에서 \`event.target.value\`로 상태를 갱신하세요. 한글 조합 중에는 길이와 패턴 검사를 잠시 미룹니다.

**오류 처리** — \`validator\`가 \`false\`를 반환하면 입력을 거부합니다. 오류 메시지를 반환하면 입력은 유지하고 \`onValidate\`로 메시지를 전달합니다. 사용자가 입력을 마칠 때까지 기다려야 하는 검증에는 메시지를 사용하세요.

**공백 정리** — \`trimWhitespace\`는 포커스가 떠날 때 공백을 지우고 \`onChange\`를 다시 부릅니다. 지금은 \`leading\`이나 \`trailing\`을 지정해도 양쪽을 모두 지웁니다.`,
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
      description: '입력할 때마다 검사할 정규식 문자열입니다.',
    },
    disallowPattern: {
      control: 'object',
      description: '입력을 허용할 정규식입니다. 일치하지 않으면 변경을 무시합니다.',
    },
    trimWhitespace: {
      control: 'boolean',
      description: '포커스가 사라질 때 앞뒤 공백을 제거합니다.',
    },
    debounceMs: {
      control: 'number',
      description: '마지막 입력부터 콜백 실행까지 기다리는 시간(ms)',
    },
    throttleMs: {
      control: 'number',
      description: '콜백 실행 간격(ms)',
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
  name: '기본 입력',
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
  name: '글자 수 제한',
  parameters: {
    docs: {
      description: { story: '닉네임을 입력하면 현재 글자 수와 최대 길이가 함께 표시됩니다.' },
    },
  },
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
  name: '숫자만 허용하기',
  parameters: {
    docs: {
      description: {
        story:
          '`pattern`은 입력할 때마다 전체 문자열을 검사합니다. 내용을 모두 지울 수 있도록 빈 문자열도 허용하세요.',
      },
    },
  },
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
  name: '영문과 숫자만 허용하기',
  parameters: {
    docs: {
      description: {
        story:
          '`disallowPattern`에는 허용할 정규식을 전달합니다. 이 예제에서는 공백과 특수 문자를 입력할 수 없습니다.',
      },
    },
  },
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
  name: '앞뒤 공백 제거',
  parameters: {
    docs: {
      description: {
        story:
          '문장 앞뒤에 공백을 넣고 다른 곳을 클릭해 보세요. 현재는 `leading`이나 `trailing`을 지정해도 양쪽 공백을 모두 제거합니다.',
      },
    },
  },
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
  name: '입력이 끝난 뒤 검색하기',
  parameters: {
    docs: {
      description: {
        story:
          '마지막 입력 후 300ms가 지나면 `onDebouncedChange`가 실행됩니다. 입력을 이어 가면 대기 시간이 다시 시작됩니다.',
      },
    },
  },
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
            <div className='md-caption md-caption--accent'>Debounced (300ms): {debouncedValue}</div>
          </div>
        </div>
      </div>
    );
  },
};

// Throttle 적용
export const WithThrottle: Story = {
  name: '입력 중 주기적으로 갱신하기',
  parameters: {
    docs: {
      description: {
        story: '계속 입력하면서 즉시 반영되는 값과 500ms 간격으로 갱신되는 값을 비교해 보세요.',
      },
    },
  },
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
            <div className='md-caption md-caption--accent'>Throttled (500ms): {throttledValue}</div>
          </div>
        </div>
      </div>
    );
  },
};

// 복합 예제: 비밀번호 입력
export const PasswordInput: Story = {
  name: '비밀번호 조건 검사',
  parameters: {
    docs: {
      description: {
        story:
          '길이와 대소문자, 숫자 포함 여부를 검사합니다. 조건을 충족하지 않아도 입력을 이어 갈 수 있습니다.',
      },
    },
  },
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
    const tone =
      !isValid && error ? 'md-field--error' : isValid && value ? 'md-field--success' : '';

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
  name: '한글 조합 상태 확인',
  parameters: {
    docs: {
      description: { story: '한글을 입력하면서 조합 상태와 글자 수가 어떻게 바뀌는지 확인하세요.' },
    },
  },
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
