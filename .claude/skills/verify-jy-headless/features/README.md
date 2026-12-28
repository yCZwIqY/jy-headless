# jy-headless verification map

이 디렉터리는 jy-headless 컴포넌트의 사용자 관점 동작을 검증하기 위한 **유지되는 출처**다. 구동 전에 이 인덱스를 읽고, 해당 기능 파일을 레시피로 사용한다. 편한 진입점 하나만 구동한 증명은, 이 맵이 다른 진입점을 적어두고 있는 한 불완전하다.

## Baseline preconditions

- `bash .claude/skills/verify-jy-headless/scripts/storybook-up.sh`로 **6007 포트**에 검증용 Storybook을 띄운다. 6006은 사람 몫이다.
- `bash .claude/skills/verify-jy-headless/scripts/storybook-doctor.sh`가 healthy로 끝나야 구동을 시작한다.
- 이 저장소에는 시드 데이터·DB·인증이 없다. 각 스토리의 초기 상태는 **story iframe을 새로 navigate 하는 것**으로 얻는다.
- 이 런이 띄우지 않은 인스턴스는 절대 구동하지 않는다. doctor의 "port owned by this run" 항목이 그것을 확인한다.

## Driving conventions

- 매니저 UI를 거치지 않고 story iframe을 직접 연다: `http://localhost:6007/iframe.html?id=<story-id>&viewMode=story`
- 하네스는 이 세션의 Playwright MCP (`mcp__playwright__browser_*`)다.
- 스토리 DOM 질의는 `#storybook-root` 아래로 한정한다. portal 콘텐츠(`Select.Options`, `Tooltip` popover)만 `document.body` 직계에서 찾는다.
- 타이핑은 `slowly: true`로 한 글자씩 보낸다. 이 라이브러리의 입력 가드는 전부 `onChange` 안에 있어서, 값을 한 번에 채우면 글자 단위 가드를 증명하지 못한다.
- 명령·선택자·story id는 그대로 쓴다. 따옴표 안의 한국어 UI 문자열도 그대로다.
- 상태는 `browser_evaluate`로 DOM에서 읽는다. story의 `useState` setter나 `input.value` 대입으로 상태를 만들지 않는다.

## Proof and skip reporting

- 사용자 행동과 그 결과를 같이 남긴다. 최종 화면만으로는 부족하다.
- 표시값과 콜백이 받은 값을 **둘 다** 읽는다. 이 둘은 다를 수 있다 (NumberInput).
- 스크린샷은 `.verify/evidence/<feature>-<case>.png`에, DOM 상태는 `browser_evaluate` 결과를 보고에 그대로 인용한다.
- 도달할 수 없는 경로는 시도한 명령과 충족되지 않은 선행 조건을 함께 보고한다. **저니를 약하게 고쳐서 통과시키지 않는다.**
- 건너뛴 진입점을 다른 경로로 검증했다고 보고하지 않는다.

## Feature entry contract

각 기능 파일은 H1 제목과 사용자 눈에 보이는 동작을 설명하는 한 문단으로 시작하고, 다음 네 개의 H2를 이 순서로 사용한다.

1. `Sub-features` — 짧은 ID와 동작 한 줄.
2. `How to get to it (user POV)` — 모든 사용자 진입점.
3. `Driving it with Playwright MCP` — `Preconditions:`로 시작하고, 사용자 행동 / 정확한 호출 / 관찰 가능한 결과를 짝지은 라벨 불릿.
4. `Gotchas` — 검증 런을 낭비하거나 무효화할 수 있는 함정.

## Features

- [TextInput](./text-input.md) — 입력 가드(maxLength/pattern/disallowPattern), validator, blur trim, debounce/throttle, IME.
- [NumberInput](./number-input.md) — 숫자 전용 입력, max 보정, 천단위 콤마 포맷.
- [BooleanInput](./boolean-input.md) — checkbox/switch variant, 제어·비제어, disabled, 커스텀 thumb/checkbox.
- [Select](./select.md) — compound Select, 단일/다중 선택, portal 드롭다운, 키보드 포커스 이동.
- [Autocomplete](./autocomplete.md) — combobox 검색, 옵션 필터링, 선택, 키보드 이동(ArrowUp/Down, Home/End, Enter, Escape), items 모드 가상화, a11y 속성.
- [Tooltip](./tooltip.md) — hover popover, 8방향 배치, autoFlip.

## Features 아닌 표면

`Introduction` (`src/stories/Introduction.mdx`)은 자기 동작이 없는 랜딩 페이지라 feature 파일이 없다. 다만 **프로즈 전용은 아니다.** `<Story of={...} meta={...} />`로 다른 CSF 파일의 스토리를 열세 자리에 직접 올린다 (갤러리 10, 시작하기 예제 1, 스타일 비교 2). 그래서 깨지는 방식이 둘이다.

- 페이지가 아예 안 뜬다. `story-smoke.mjs`의 docs 엔트리 순회가 잡는다.
- 페이지는 뜨는데 박아 둔 스토리 자리가 **조용히 빈 채로** 남는다. 스모크는 `#storybook-docs`의 innerHTML 길이만 보므로 못 잡는다. unattached `.mdx`에서 `<Story>`에 `meta`를 빠뜨리면 정확히 이렇게 된다.

두 번째는 `browser_evaluate`로 센다. 자리를 담는 클래스는 `.jyh-stage` 하나뿐이다. 총 수가 열셋이 아니면 선택자가 빗나간 것이고, 빈 자리가 0이 아니면 박아 둔 스토리가 떨어져 나간 것이다. **총 수를 같이 읽지 않으면 선택자가 아무것도 못 집었을 때 0이 나와서 통과로 보인다.**

```js
() => { const stages = [...document.querySelectorAll('.jyh-stage')];
        return { total: stages.length, empty: stages.filter((s) => s.children.length === 0).length }; }
```

doctor의 title 수 체크도 이 파일을 센다. `src/stories/*.stories.tsx`만 세면 이 페이지가 drift로 잡힌다.
