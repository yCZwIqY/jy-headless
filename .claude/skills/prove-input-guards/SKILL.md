---
name: prove-input-guards
description: Formally check the TextInput guard chain (maxLength / pattern / disallowPattern and their interaction with IME composition) by exhaustively exploring every reachable input state in a bound, with the real component producing each transition. Use before merging any change to src/Input/TextInput.tsx handleChange, the composition handlers, or anything built on TextInput (NumberInput).
---

# Prove the TextInput input guards

`TextInput`의 입력 가드가 **경계 안의 모든 이벤트 순서**에 대해 약속을 지키는지 검사한다. 테스트는 누군가 떠올린 경우만 확인하지만, 이 검사는 정해진 경계 안의 모든 경우를 확인한다.

## 검사하는 성질

**P1 — 사용자는 평범한 키 입력만으로 항상 입력란을 비울 수 있어야 한다.**
깨지면: 입력란이 얼어붙는다. 타이핑도 거부되고 백스페이스도 거부되어서, 사용자가 안에 든 값을 고치지도 지우지도 못한다.

**P2 — IME 조합이 없으면 어떤 가드도 우회될 수 없다.**
깨지면: 컴포넌트가 거부하겠다고 약속한 값이 소비자의 `onChange`까지 도달해서, 앱이 UI에서 막았다고 믿는 데이터를 저장한다.

## 현재 결과

**P1은 현재 코드에서 성립한다.** `known-findings.ts`의 두 목록이 모두 비어 있고, 검사기가 `no trapped states`로 끝난다.

아래는 **고쳐지기 전** 기록이다. 지우지 않는 이유는 이 검증이 무엇을 잡아낼 수 있는지를 보여주는 유일한 증거이기 때문이다. 회귀가 나면 이 모양으로 다시 나타난다.

반례 (검사기가 출력했던 그대로, 최단 경로):

```
starting from an empty field:
  1. type "a"
  2. type "a"
  3. start an IME composition (e.g. switch to Korean and begin a syllable)
  4. type "a"
  5. type "a"
  6. finish the IME composition
  => the field now holds "aaaa", and no amount of typing or backspacing can empty it again.
```

`maxLength=2`인데 조합 중에는 길이 제한이 적용되지 않아(`TextInput.tsx:220`의 `!isComposing`) 4글자가 들어간다. 조합이 끝난 뒤 백스페이스를 누르면 결과 값이 3글자이고 `3 > 2`라서 가드가 **삭제를 거부한다.** 길이가 `maxLength + 2` 이상이면 한 글자 지우기로는 절대 제한 아래로 못 내려가므로 영구히 갇힌다 (`maxLength + 1`에서는 한 번에 제한까지 내려가므로 갇히지 않는다).

같은 뿌리에서 나온 두 번째 발견: `pattern="^[0-9]*$"`인 입력란에 부모가 `"aa"`를 미리 채워두면(서버에서 받은 폼 값) 타이핑도 삭제도 전부 거부되어 처음부터 갇혀 있다.

뿌리 원인 하나: **가드가 "이 편집이 상황을 개선하는가"가 아니라 "편집 결과가 유효한가"로만 판단한다.** 그래서 값을 줄이는 편집까지 같이 막는다.

고친 방법은 `c862eba`다. 가드가 "편집 결과가 유효한가"만 보지 않고 **값을 줄이는 편집은 언제나 통과시킨다** (`TextInput.tsx:219`의 `isShrinking`). 그래서 어떤 값에서 출발하든 지워서 빠져나올 수 있다.

`verification/textinput-guards/known-findings.ts`는 두 목록을 빈 채로 유지한다. 비어 있는 것이 정상이고, 항목이 다시 생기면 그게 회귀다. 검사기는 이 목록과 대조해서 새 회귀와 이미 보고된 것을 구분한다.

## 실행

```bash
pnpm exec jest verification/textinput-guards
```

약 2초. 게이트는 `guards.verify.test.tsx`이고, `findings-report.test.tsx`는 항상 통과하면서 현재 발견을 평문으로 출력하는 읽기용이다. 발견만 읽고 싶으면:

```bash
pnpm exec jest verification/textinput-guards/findings-report
```

## 결과 읽는 법

| 출력 | 뜻 | 할 일 |
| --- | --- | --- |
| 전부 통과 | 경계 안에서 P1·P2가 기록된 발견 그대로다 | 없음 |
| `NEW trapped states ...` | **새 회귀.** 평문 반례가 함께 나온다 | 코드를 고친다. 성질이나 경계를 약하게 만들지 않는다 |
| `These recorded findings no longer reproduce` | 기록된 버그가 사라졌다 | 의도한 수정이면 해당 항목을 `known-findings.ts`에서 지우고 아래 sync commit을 옮긴다 |
| P2 실패 (값 목록) | 조합 없이도 가드가 뚫렸다 | 거의 확실히 진짜 버그다. 모델링 오류가 아니다 — P2는 실제 컴포넌트가 실제로 커밋한 값만 본다 |

**진짜 버그와 모델링 오류를 가르는 기준:** 이 검사기는 설계를 손으로 모델링하지 않는다. 모든 전이는 `src/Input/TextInput.tsx`를 실제로 mount 하고 진짜 DOM 이벤트를 쏴서 얻는다(`explore.tsx`의 `step`). 따라서 "모델이 틀렸다"로 결과를 기각할 수 있는 경우는 **아래 Assumptions 중 하나가 깨졌을 때뿐이다.** 가정이 그대로라면 실패는 코드의 사실이다.

## 왜 이 도구인가

이건 이벤트 **순서**에 대한 질문이고, 보통은 TLA+ 같은 모델 체커가 정답이다. 하지만 이 기계에 **Java가 없어서 TLC를 돌릴 수 없고**, React 컴포넌트 라이브러리 저장소에 JDK를 요구하는 것은 "개발자가 설치하고 돌릴 수 있는 도구"가 아니다.

그래서 **실제 코드를 전이 관계로 쓰는 명시적 상태 탐색(bounded exhaustive explicit-state exploration)**을 택했다. 이미 devDependency에 있는 Jest + Testing Library + jsdom만 쓰고, 새 의존성이 없다. 손으로 쓴 모델보다 오히려 코드에 더 충실하다 — 모델이 실제 구현이기 때문이다. 대가는 경계가 작다는 것이다. 아래 Bounds를 읽는다.

TLA+ 모델이 아니므로 `/statechart`는 이 검사에 해당하지 않는다. Java가 설치되면 같은 성질을 TLA+로 다시 쓸 가치가 있고, 그때는 결과를 `/statechart`로 읽는다.

## Bounds

검증된 범위는 다음 경계 **안**이다. 통과는 경계를 덮지 시스템 전체를 덮지 않는다.

- 알파벳 2글자 `{a, 1}`. `a`는 패턴 위반 문자, `1`은 허용 문자를 대표한다.
- 값 길이 최대 4자 (`maxLength=2` 설정), 패턴 설정은 최대 3자.
- 이벤트: 끝에 한 글자 입력, 마지막 한 글자 삭제, `compositionstart`, `compositionend`.
- 설정 2종: `maxLength=2`, `pattern="^[0-9]*$"`.
- 탐색 규모: 62 상태 / 246 전이 (maxLength 설정).

## Assumptions

- **컴포넌트의 내부 상태는 `isComposing` 하나뿐이다** (`TextInput.tsx:174`). 조합 핸들러(`:197-205`)만 그것을 바꾼다. `innerRef`는 상태가 아니고, debounce/throttle 타이머는 `debounceMs`/`throttleMs`를 넘기지 않으면 작동하지 않으며 이 탐색은 넘기지 않는다. 그래서 `(값, 조합중)` 쌍이 상태 전부이고, 상태 복원은 "그 값으로 mount + 필요하면 `compositionstart` 한 번"으로 충분하다. **이 전제가 깨지면(예: 새 `useState` 추가) 탐색이 더 이상 완전하지 않다.**
- 제어 컴포넌트(controlled)로 쓰인다고 본다. 가드가 거부하면 부모 state가 안 바뀌고 React가 DOM 값을 되돌리므로, `input.value`를 읽으면 커밋된 값이다.
- P1의 "탈출 수단"은 **조합 중이 아닐 때의 평범한 키 입력(한 글자 입력 / 한 글자 삭제)**로 한정한다. 조합 중 삭제는 제외했다 — 실제 브라우저에서 그건 커밋된 텍스트가 아니라 조합 버퍼를 지우는 동작이고, jsdom은 그 차이를 재현하지 못한다.
- jsdom에서 `fireEvent`는 각 이벤트를 즉시 flush 한다. 실제 브라우저에서 `compositionstart`와 그 직후 `change`가 **같은 배치**로 도착해 `isComposing`이 아직 `false`인 경우는 이 탐색이 다루지 못한다.

## 다루지 않는 것

- `validator` / `onValidate` 경로, `trimWhitespace`의 blur 보정, `debounceMs`/`throttleMs` 타이머.
- 한 번에 여러 글자가 바뀌는 편집(붙여넣기, 전체 선택 후 교체, 가운데 글자 삭제). 전체 선택 후 교체는 실제로 갇힌 상태에서 빠져나오는 **유일한** 탈출구다 — P1은 그것을 탈출로 치지 않는다. 평범한 키 입력으로 못 빠져나오는 것 자체가 결함이기 때문이다.
- `disallowPattern` (코드 경로는 `violations()`가 지원하지만 설정에 포함하지 않았다).
- `Select`, `Autocomplete`, `Tooltip`, `BooleanInput`.
- 실제 브라우저의 IME 동작. 동작을 눈으로 확인하려면 `verify-jy-headless` 스킬을 쓴다 — 단 그 스킬의 맵에 적힌 대로 **Playwright로는 composition 이벤트를 만들 수 없다.** 이 형식 검증이 그 공백을 메우는 자리다.

## 검사기가 실패할 수 있다는 증거

한 번도 실패하는 걸 본 적 없는 검사는 아무것도 증명하지 못한다. 두 성질 모두 실제 코드를 고의로 망가뜨려 실패를 확인했다. 의심되면 직접 재현한다 — 끝나면 반드시 `git checkout -- src/Input/TextInput.tsx`.

**P2가 잡는 것.** `TextInput.tsx:220`의 maxLength 가드 줄을 지우고 돌린다. P2가 조합 없이 도달한 위반 값 26개를 길이와 함께 나열하며 실패한다 (`"aaa" — length 3 exceeds maxLength 2` …).

**P1이 공허하지 않다는 것.** `:220`을 "값을 줄이는 편집은 통과"로 바꾼다:

```ts
const currentValue = typeof (props as any).value === 'string' ? ((props as any).value as string) : '';
if (maxLength && !isComposing && e.target.value.length > maxLength && e.target.value.length >= currentValue.length) return;
```

갇힌 상태가 **전부 사라지고**(`no trapped states`), 게이트는 "기록된 발견이 재현되지 않는다"로 실패한다. 즉 P1은 깨진 코드와 고쳐진 코드를 구분한다. 이것이 발견을 고치고 싶을 때의 수정 방향이기도 하다 — 다만 **제품 코드는 사용자가 요청할 때만 고친다.**

## Coverage record

| 덮는 대상 | 파일 |
| --- | --- |
| `handleChange`의 maxLength / pattern / disallowPattern 가드 | `src/Input/TextInput.tsx:207-227` |
| `isComposing` 상태와 조합 핸들러 | `src/Input/TextInput.tsx:174, 197-205` |
| 위를 그대로 물려받는 컴포넌트 | `src/Input/NumberInput.tsx` (TextInput 위에 얹혀 있다) |

검사기 자체: `verification/textinput-guards/` (`explore.tsx`, `guards.verify.test.tsx`, `findings-report.test.tsx`, `known-findings.ts`).

**Sync commit: `7f8f947`** — 이 커밋에서 위 코드가 이 검증이 설명하는 그대로임을 확인했다.

직전 sync는 `1415af8`이었다. 그 사이 `TextInput.tsx`를 바꾼 커밋은 둘이고, 둘 다 확인했다.

- `c862eba` — 값을 줄이는 편집을 언제나 통과시킨다. 이것이 P1을 고쳤고 `known-findings.ts`의 두 목록을 비웠다. 성질도 경계도 바꾸지 않았다.
- `7f8f947` — `validator`의 문자열 반환이 `onValidate(true, …)`를 보내던 것을 고쳤다. **다루지 않는 것**에 `validator` 경로가 명시되어 있어 이 검증의 범위 밖이고, `useState`를 추가하지 않으므로 Assumptions 첫 항목도 그대로다.

위 파일들이 이 커밋 이후에 바뀌었다면 (`git log 7f8f947..HEAD -- src/Input/TextInput.tsx`), 검증이 아직 코드를 제대로 설명하는지 다시 봐야 한다. 특히 `TextInput`에 `useState`가 추가되었다면 Assumptions의 첫 항목이 깨진 것이므로 `explore.tsx`의 상태 표현부터 고친다. 확인을 마친 뒤에만 이 줄의 커밋을 앞으로 옮긴다. 검사가 통과했다는 이유만으로 옮기지 않는다.

변경이 의도된 것이라면: 성질이나 경계를 바꾸지 말고, `known-findings.ts`를 실제 결과에 맞춰 갱신하고, 무엇이 왜 바뀌었는지 그 파일 주석에 남긴 뒤 sync commit을 옮긴다.
