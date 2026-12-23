import { ChangeEvent, CompositionEvent, InputHTMLAttributes } from 'react';

/**
 * 고급 기능을 제공하는 TextInput 컴포넌트 props
 *
 * 기능:
 * - validation
 * - formatting/parsing
 * - debounce/throttle
 * - IME(한글 입력) 대응
 * - 공백 제어
 */
export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  /**
   * 입력값 검증 함수
   *
   * 반환값 세 가지가 **서로 다른 두 효과**를 낸다. "유효하지 않다"고
   * 보고하는 것과 "이 입력을 거부한다"는 별개다.
   *
   * | return | onValidate | 입력 반영 |
   * | --- | --- | --- |
   * | `true` | `(true, undefined)` | 반영됨 |
   * | `false` | `(false, undefined)` | **거부됨** (`onChange` 미호출) |
   * | `string` | `(false, string)` | 반영됨 |
   *
   * 입력을 막는 것은 `false`뿐이다. 문자열은 "유효하지 않고 이유는 이것"이라는
   * 뜻이며, 입력 자체는 통과시킨다 — 막아버리면 메시지가 뜬 순간부터 사용자가
   * 값을 고치지도 지우지도 못하고 입력란이 얼어붙는다.
   *
   * @example
   * validator={(v) => v.length > 3 || "최소 3자 이상"}
   */
  validator?: (value: string) => boolean | string;

  /**
   * 검증 결과 콜백
   *
   * `isValid`는 validator가 `true`를 돌려줬을 때만 `true`다. 문자열 반환은
   * `(false, 그 문자열)`로 도착하므로 `!isValid && error`로 에러 UI를 그릴 수
   * 있다. 입력이 거부됐는지와는 무관하다 — 위 `validator` 표를 본다.
   */
  onValidate?: (isValid: boolean, error?: string) => void;

  /**
   * 표시용 값 포맷팅
   *
   * ex) 숫자 천단위 콤마
   */
  format?: (value: string) => string;

  /**
   * 실제 값으로 변환
   *
   * ex) 콤마 제거
   */
  parse?: (value: string) => string;

  /**
   * 입력을 막을 패턴
   *
   * @example 숫자만 허용
   * disallowPattern={/[^0-9]/g}
   */
  disallowPattern?: RegExp;

  /**
   * 공백 제거 방식
   *
   * - true → 전체 trim
   * - 'leading' → 앞 공백만
   * - 'trailing' → 뒤 공백만
   * - 'both' → 양쪽
   */
  trimWhitespace?: boolean | 'leading' | 'trailing' | 'both';

  /**
   * IME 입력 시작 이벤트
   *
   * 한글/중국어 입력 시 중요
   */
  onCompositionStart?: (e: CompositionEvent<HTMLInputElement>) => void;

  /**
   * IME 입력 종료 이벤트
   */
  onCompositionEnd?: (e: CompositionEvent<HTMLInputElement>) => void;

  /**
   * IME 입력 중 이벤트
   */
  onCompositionUpdate?: (e: CompositionEvent<HTMLInputElement>) => void;

  /**
   * debounce 지연(ms)
   *
   * @example 300
   */
  debounceMs?: number;

  /**
   * throttle 지연(ms)
   */
  throttleMs?: number;

  /**
   * debounce 후 값 변경 콜백
   */
  onDebouncedChange?: (value: string) => void;

  /**
   * throttle 후 값 변경 콜백
   */
  onThrottledChange?: (value: string) => void;

  /**
   * 기본 onChange override
   *
   * 일반 HTML onChange와 계약이 같다.
   */
  onChange?: (value: ChangeEvent<HTMLInputElement>) => void;
}
