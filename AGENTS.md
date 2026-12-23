# 이 저장소의 작업 규칙

새 컴포넌트를 만들 때는 `src/Input/TextInput.*`의 설계와 구현을 기본 패턴으로 삼는다.

## 사람이 읽는 글

커밋 메시지, PR 본문, 코드 주석은 **반 년 뒤에 이 저장소를 읽을 사람**에게 쓰는 글이다.
작업자가 자기 세션을 보고하는 로그가 아니다. 둘의 차이는 독자가 누구냐에 있다.

작성자에게는 중요하지만 읽는 사람에게는 잡음인 것들:

- 실행한 명령과 종료 코드, 통과한 테스트 수. 테스트가 통과했는지는 CI가 말한다.
- 시도했다가 되돌린 과정, "확인했다", "돌려봤다" 같은 작업 서술.
- 커밋 본문을 절로 나눈 마크다운 제목. `git log`는 그렇게 읽히지 않는다.
- 주석 안의 변경 이력("예전에는", "옛 코드는"). git blame이 안다.
- 주석의 이모지(`✅`, `⚠️`). 작업 완료 표시지 설명이 아니다.

대신 쓸 것:

| 대신 쓰지 말 것 | 이렇게 쓴다 |
| --- | --- |
| `pnpm typecheck 0 · jest 130 tests green` | (아무것도 쓰지 않는다. CI가 말한다) |
| `브라우저에서 확인했다` | `앵커 top 220에서 popover가 top 249에 선다` |
| `## Why / ## 고친 방법 / ## 검증` (커밋 본문) | 한두 문단의 평서문 |
| `// ✅ 조합 중 키처리 막기` | `// 조합 중에는 Enter가 옵션을 고르지 않는다. 조합을 끝내는 Enter와 같은 키라서다.` |
| `// 옛 코드는 여기서 return 해버려서...` | `// 항목 수를 보고 판단하면 안 된다. 닫힌 동안 Option이 전부 unmount라서다.` |

측정값은 보고가 아니다. `전 top: 0px → 후 top: 249px`처럼 **동작이 어떻게 달라졌는지**를
말하는 숫자는 읽는 사람에게 필요하다. 지우지 않는다.

PR 본문은 마크다운 문서라 제목과 길이에 제약이 없다. 커밋 본문은 30줄까지다.

검사는 `pnpm lint:prose`와 `.github/workflows/prose.yml`이 한다.
규칙 이름과 고치는 법은 실패 메시지에 함께 나온다.

### 예외

면제는 줄 단위로만 둔다. 이유와 만료일과 승인자가 모두 있어야 하고, 만료일이 지나면
면제 자체가 실패한다.

```
Prose-Lint-Ignore: run-receipt — 릴리스 노트라 버전별 결과가 본문에 필요하다 (expires 2027-06-30, jylee)
// prose-lint-ignore comment-changelog — 외부 API 변경 이력이라 코드 옆에 있어야 한다 (expires 2027-06-30, jylee)
```

## 파일 배치

- 컴포넌트는 `src/<Domain>/<Component>.tsx`, props 타입은 `src/<Domain>/<Component>.type.ts`.
- 공개 API는 `src/<Domain>/index.ts` 또는 기존 barrel(`src/Input/index.ts`)에 export를 더한다.
- 모든 공개 컴포넌트는 Storybook 스토리(`src/stories/<Component>.stories.tsx`)를 함께 만든다.
- 주석과 예시는 한국어로 쓰고, 기존 코드 스타일(함수형 컴포넌트 + 명시적 핸들러)을 따른다.

## 컴포넌트 구현

- React 기본 입력 props는 `InputHTMLAttributes<...>`를 확장해 호환성을 유지한다.
- 사용자 입력 제어는 `onChange` 안에서 선검증 후 전파한다.
  순서는 maxLength·패턴·허용문자·유효성 검사 → 부가 콜백(debounce, throttle) → 최종 `onChange`.
- IME(한글 조합) 입력이 영향을 받는 로직은 `isComposing` 상태를 두고
  `onCompositionStart`/`onCompositionEnd`로 제어한다.
- DOM 값 보정(trim, formatting)이 필요하면 synthetic event를 만들어 `onChange` 계약
  (`e.target.value`)을 유지한다.
- `forwardRef`가 필요한 컴포넌트는 내부 ref와 외부 ref를 합쳐 전달한다.
- 호출자 prop은 내부 속성보다 **먼저** 펼친다. `{...props}`를 뒤에 두면 호출자가
  내부 핸들러와 `style`을 조용히 덮는다. 호출자 핸들러는 destructuring으로 빼내
  내부 동작 뒤에 호출한다. 대체가 아니라 합성이다.

## 타입 설계

- 커스텀 옵션은 명시적 props로 선언하고, 반환 형태(예: `boolean | string`)를 문서화한다.
- 이벤트 핸들러 타입은 React 이벤트 타입(`ChangeEvent`, `CompositionEvent`)을 명시한다.
- 의미가 다른 옵션은 union으로 제한한다. 예: `trimWhitespace?: boolean | 'leading' | 'trailing' | 'both'`.
- **쓸 수 없는 조합은 타입이 막는다.** variant나 mode가 prop의 의미를 가르면 평평한
  인터페이스 하나가 아니라 판별 유니온으로 나눈다. `BooleanInputProps`와 `SelectProps`가
  그 모양이다.

## Storybook

- 스토리 title은 `Components/<Domain>/<Component>` 형식.
- `Default` + 기능별 스토리(제한, 패턴, 복합 시나리오)를 최소 4개.
- 상호작용 확인을 위해 `render`에서 로컬 state로 값 변화를 화면에 표시한다.
- `argTypes`에 주요 props 설명을 넣고 control 가능한 타입으로 지정한다.

## 테스트

최소 검증 대상: 입력 제한(maxLength/pattern), validator + onValidate, blur 후 값 보정(trim),
debounce/throttle 콜백 타이밍.

Jest + Testing Library가 기본이다. 대상 테스트 파일을 단건으로 먼저 돌리고, 필요하면
전체를 돌린 뒤, Storybook에서 수동 시나리오를 본다.

## 작업 체크리스트

1. `.tsx` 구현
2. `.type.ts` 작성
3. `index.ts` export 추가
4. `.stories.tsx` 작성
5. 테스트 작성/실행
6. 빌드 영향 확인

---

## 규칙과 그것을 지키게 하는 것

규칙이 깨졌을 때 무엇이 멈추는지를 적는다. "멈추는 것 없음"인 줄은 사람의 판단에
기대는 줄이고, 같은 실수가 두 번 나오면 그 줄부터 올려야 한다.

| 규칙 | 지키게 하는 것 |
| --- | --- |
| 커밋 본문에 실행 로그·종료 코드를 쓰지 않는다 | `lint-prose` `run-receipt` — commit-msg 훅 + `prose.yml` |
| 커밋 본문에 마크다운 제목을 쓰지 않는다 | `lint-prose` `body-heading` — commit-msg 훅 + `prose.yml` |
| 커밋 본문은 30줄까지 | `lint-prose` `body-too-long` — commit-msg 훅 + `prose.yml` |
| 작업 과정("확인했다", "돌려봤다")을 서술하지 않는다 | `lint-prose` `session-narration` — commit-msg 훅 + `prose.yml` (커밋·PR 본문·주석) |
| PR 본문에 명령과 통과 신호를 나열하지 않는다 | `lint-prose` `run-receipt` — `prose.yml` (PR 본문) |
| 주석에 이모지를 쓰지 않는다 | `lint-prose` `comment-emoji` — `pnpm lint:prose` + `prose.yml` |
| 주석에 변경 이력을 쓰지 않는다 | `lint-prose` `comment-changelog` — `pnpm lint:prose` + `prose.yml` |
| 주석에 자리 표시(`...생략`, `TODO`)를 남기지 않는다 | `lint-prose` `comment-placeholder` — `pnpm lint:prose` + `prose.yml` |
| 면제에는 이유·만료일·승인자가 있어야 한다 | `lint-prose` `exemption-expired` — 만료일이 지나면 면제가 실패한다 |
| 작업 규칙 파일은 추적되고 자동으로 읽혀야 한다 | 파일 이름이 `AGENTS.md`다. `.gitignore`에 넣지 않는다 |
| 쓸 수 없는 prop 조합은 컴파일되지 않는다 | `src/stories/BooleanInput.typecheck.tsx`의 `@ts-expect-error` + `pnpm typecheck` |
| 호출자 prop이 내부 동작을 덮지 않는다 | `verification/characterization/*.pin.test.tsx` |
| 입력 가드가 값을 줄이는 편집을 막지 않는다 | `.claude/skills/prove-input-guards` + `verification/` |
| Storybook 스토리가 전부 렌더된다 | `.claude/skills/verify-jy-headless/scripts/story-smoke.mjs` |
| 컴포넌트마다 스토리가 있다 | 멈추는 것 없음 — 사람의 판단 |
| 주석과 예시는 한국어 | 멈추는 것 없음 — 사람의 판단 |
| 커밋 제목은 conventional commits | 멈추는 것 없음 — 사람의 판단 |
