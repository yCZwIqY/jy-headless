import React, { ChangeEvent, FocusEvent, forwardRef, useMemo, useRef, useState } from 'react';
import { TextInputProps } from './TextInput.type.js';
import { useDebounce, useThrottle } from '../hooks/index.js';

function mergeRefs<T>(...refs: Array<React.Ref<T> | undefined>) {
  return (value: T) => {
    refs.forEach((ref) => {
      if (!ref) return;
      if (typeof ref === 'function') ref(value);
      else (ref as React.MutableRefObject<T>).current = value;
    });
  };
}

/**
 * validator 한 번의 결과를 **서로 다른 두 효과**로 나눈 것.
 *
 * 둘을 한 값으로 뭉치면 "유효하지 않다"와 "편집을 버린다"가 같은 뜻이 되고,
 * 그 순간 검증 메시지가 뜨는 입력란은 고치지도 지우지도 못하게 얼어붙는다.
 */
interface ValidationVerdict {
  /** `onValidate(isValid, error)`로 보고할 내용 */
  isValid: boolean;
  error?: string;
  /** 이 편집을 버리고 `onChange`를 건너뛸지 */
  rejectsEdit: boolean;
}

/**
 * validator의 세 가지 반환을 위 두 효과로 가른다.
 *
 * - `true` → 유효하고, 편집을 통과시킨다.
 * - `string` → 유효하지 않고 그 문자열이 이유다. **편집은 통과시킨다.**
 * - `false` → 유효하지 않고 이유는 없다. 편집을 거부한다.
 *
 * 문자열이 편집까지 막으면 안 된다. 막는 순간 메시지가 뜬 입력란에서
 * 백스페이스조차 거부되어 입력란이 얼어붙는다. 같은 결함을 이 저장소는
 * 이미 길이·패턴 가드에서 한 번 고쳤다 (`c862eba`).
 */
const readValidatorResult = (result: boolean | string): ValidationVerdict => {
  switch (result) {
    case true:
      return { isValid: true, rejectsEdit: false };
    case false:
      return { isValid: false, rejectsEdit: true };
    default:
      return { isValid: false, error: result, rejectsEdit: false };
  }
};

/**
 * 범용 TextInput 컴포넌트
 *
 * - maxLength: (조합 입력 중이 아닐 때) 최대 길이 제한
 * - pattern: 정규식 문자열(매 입력마다 test 통과해야 반영)
 * - disallowPattern: "허용" 정규식(현재 구현은 test가 false면 return)
 * - validator: 값 검증. `false`만 입력을 거부하고, 문자열은 거부 없이
 *   에러 메시지만 보고한다 (아래 5번 예제)
 * - trimWhitespace: blur 시 앞뒤 공백 제거 후 onChange 호출
 * - debounceMs / onDebouncedChange: 디바운스된 값 콜백
 * - throttleMs / onThrottledChange: 스로틀된 값 콜백
 *
 * @example
 * // 1) 기본 사용
 * <TextInput
 *   placeholder="이름을 입력하세요"
 *   onChange={(e) => console.log(e.target.value)}
 * />
 *
 * @example
 * // 2) maxLength + trimWhitespace (blur 시 공백 제거)
 * <TextInput
 *   maxLength={20}
 *   trimWhitespace
 *   placeholder="최대 20자, blur 시 공백 제거"
 *   onChange={(e) => console.log('change:', e.target.value)}
 * />
 *
 * @example
 * // 3) pattern(문자열)로 숫자만 허용
 * // - 입력값이 정규식에 매번 매칭되어야 반영됨
 * <TextInput
 *   pattern="^[0-9]*$"
 *   inputMode="numeric"
 *   placeholder="숫자만 입력"
 *   onChange={(e) => console.log(e.target.value)}
 * />
 *
 * @example
 * // 4) disallowPattern(정규식)로 "허용 규칙" 적용 (현재 구현 기준)
 * // - test가 false면 반영되지 않음
 * // - 예: 영문/숫자/언더스코어만 허용
 * <TextInput
 *   disallowPattern={/^[a-zA-Z0-9_]*$/}
 *   placeholder="영문/숫자/_ 만"
 *   onChange={(e) => console.log(e.target.value)}
 * />
 *
 * @example
 * // 5) validator + onValidate
 * // 반환값 세 가지가 서로 다른 두 가지 효과를 낸다.
 * //   true     → onValidate(true, undefined).  입력 반영됨
 * //   false    → onValidate(false, undefined). 입력 거부됨 (onChange 미호출)
 * //   "메시지" → onValidate(false, "메시지").  입력은 그대로 반영됨
 * // 즉 "유효하지 않다"고 보고하는 것과 "입력을 막는다"는 별개다.
 * // 문자열을 돌려주면서 입력까지 막고 싶은 경우는 없다 — 막으면 메시지가
 * // 뜬 상태에서 사용자가 값을 고칠 수도 지울 수도 없게 된다.
 * <TextInput
 *   placeholder="이메일"
 *   validator={(v) => {
 *     if (!v) return true; // 빈 값은 통과(원하면 false로 바꿔도 됨)
 *     const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
 *     return ok || '이메일 형식이 아니에요';
 *   }}
 *   onValidate={(isValid, error) => {
 *     console.log('valid:', isValid, 'error:', error);
 *   }}
 *   onChange={(e) => console.log(e.target.value)}
 * />
 *
 * @example
 * // 6) debounce: 입력은 즉시 반영(onChange), 서버검색/자동완성은 디바운스로 처리
 * <TextInput
 *   placeholder="검색어 입력"
 *   debounceMs={300}
 *   onDebouncedChange={(value) => {
 *     // fetch(`/api/search?q=${encodeURIComponent(value)}`)
 *     console.log('debounced:', value);
 *   }}
 *   onChange={(e) => console.log('immediate:', e.target.value)}
 * />
 *
 * @example
 * // 7) throttle: 스크롤/리사이즈처럼 자주 쏘는 이벤트에 유용한 패턴
 * <TextInput
 *   placeholder="입력값 로깅(최대 200ms에 1번)"
 *   throttleMs={200}
 *   onThrottledChange={(value) => console.log('throttled:', value)}
 *   onChange={(e) => console.log('immediate:', e.target.value)}
 * />
 *
 * @example
 * // 8) IME(한글/일본어) 조합 이벤트 처리 예시
 * <TextInput
 *   placeholder="한글 입력"
 *   maxLength={10}
 *   onCompositionStart={() => console.log('compose start')}
 *   onCompositionEnd={() => console.log('compose end')}
 *   onChange={(e) => console.log(e.target.value)}
 * />
 */

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  (
    {
      maxLength,
      onChange,
      pattern,
      onValidate,
      validator,
      onCompositionStart,
      onCompositionEnd,
      disallowPattern,
      trimWhitespace,
      debounceMs,
      throttleMs,
      onDebouncedChange,
      onThrottledChange,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const [isComposing, setIsComposing] = useState(false);
    const innerRef = useRef<HTMLInputElement>(null);

    /** 비제어로 쓸 때의 직전 값 */
    const previousValueRef = useRef<string>(
      typeof props.defaultValue === 'string' ? props.defaultValue : '',
    );

    const combinedRef = useMemo(
      () => mergeRefs<HTMLInputElement | null>(innerRef as any, ref as any),
      [ref],
    );

    const debouncedChange = useDebounce(
      (value: string) => onDebouncedChange?.(value),
      debounceMs || 0,
    );

    const throttledChange = useThrottle(
      (value: string) => onThrottledChange?.(value),
      throttleMs || 0,
    );

    const handleCompositionStart = (e: React.CompositionEvent<HTMLInputElement>) => {
      setIsComposing(true);
      onCompositionStart?.(e);
    };

    const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
      setIsComposing(false);
      onCompositionEnd?.(e);
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
      const nextValue = e.target.value;

      // 입력 가드는 "결과가 유효한가"만 보면 안 된다. 값이 이미 규칙을
      // 벗어난 상태라면 그 판정이 지우는 편집까지 함께 막아서 입력란이
      // 영구히 얼어붙는다. 값을 줄이는 편집은 언제나 통과시킨다.
      // onChange 시점에는 DOM 값이 이미 새 값이라 직전 값을 DOM에서 읽을 수
      // 없다. 제어 컴포넌트는 value prop이 진실이고, 비제어는 ref가 진실이다.
      const previousValue =
        typeof props.value === 'string' ? props.value : previousValueRef.current;
      const isShrinking = nextValue.length < previousValue.length;

      if (!isShrinking) {
        if (maxLength && !isComposing && nextValue.length > maxLength) return;

        if (pattern) {
          const regex = new RegExp(pattern);
          if (!regex.test(nextValue)) return;
        }

        if (disallowPattern && !disallowPattern.test(nextValue)) return;
      }

      previousValueRef.current = nextValue;

      if (debounceMs && onDebouncedChange) debouncedChange(e.target.value);
      if (throttleMs && onThrottledChange) throttledChange(e.target.value);

      if (validator) {
        const { isValid, error, rejectsEdit } = readValidatorResult(validator(e.target.value));
        onValidate?.(isValid, error);
        if (rejectsEdit) return;
      }

      onChange?.(e);
    };

    const handleBlur = (e: FocusEvent<HTMLInputElement>) => {
      if (trimWhitespace && innerRef.current) {
        const trimmedValue = e.target.value.trim();
        if (trimmedValue !== e.target.value) {
          innerRef.current.value = trimmedValue;
          previousValueRef.current = trimmedValue;

          const syntheticEvent = {
            ...e,
            target: innerRef.current,
            currentTarget: innerRef.current,
            type: 'change',
          } as any as ChangeEvent<HTMLInputElement>;

          onChange?.(syntheticEvent);
        }
      }

      onBlur?.(e);
    };

    return (
      <input
        ref={combinedRef as any}
        {...props}
        onBlur={handleBlur}
        onChange={handleChange}
        onCompositionStart={handleCompositionStart}
        onCompositionEnd={handleCompositionEnd}
      />
    );
  },
);

TextInput.displayName = 'TextInput';
