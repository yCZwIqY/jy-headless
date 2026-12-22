# Autocomplete

검색어를 치면 목록이 좁혀지고, 그중 하나를 고르면 입력란이 그 라벨로 채워지는 combobox다. 옵션은 `Autocomplete.Option` 자식으로 나열하거나(children 모드) `items` prop으로 넘길 수 있고(items 모드), 두 모드의 동작이 같지 않다.

## Sub-features

- `ac-filter` 입력한 글자로 옵션이 좁혀진다.
- `ac-select-click` 옵션 클릭으로 입력란이 채워지고 목록이 닫힌다.
- `ac-controlled` 제어 모드에서 입력값이 부모 state로 흐른다.
- `ac-a11y` combobox/listbox/option role과 `aria-expanded`, `aria-controls`, `aria-activedescendant`가 붙는다.
- `ac-live` 결과 수를 알리는 `aria-live` 영역이 있다.
- `ac-keyboard` ↑ ↓ Enter로 옵션을 고른다.
- `ac-home-end` Home / End로 목록의 양 끝으로 뛴다 — **입력이 비었을 때만.** 글자가 있으면 캐럿이 가져간다.

## How to get to it (user POV)

- `components-autocomplete--basic` placeholder `과일 검색...`, 옵션 Apple/Banana/Orange/Grape/Peach (children 모드).
- `components-autocomplete--controlled-input` placeholder `controlled input...` (children 모드, inputValue 제어).
- `components-autocomplete--custom-styled` placeholder `🍓 과일을 골라보세요` (children 모드, 커스텀 렌더).

**items 모드 스토리는 현재 없다.** `Autocomplete.tsx`의 JSDoc이 `items` + `renderItem` 사용법을 설명하지만 `src/stories/Autocomplete.stories.tsx`는 전부 children 모드다. 따라서 **가상화만** 스토리에서 도달할 수 없다. 실패로 보고하고 저니를 children 모드로 바꿔 통과시키지 않는다. 키보드 선택과 `aria-activedescendant`는 children 모드에서도 동작하므로 여기 해당하지 않는다.

## Driving it with Playwright MCP

Preconditions:

- doctor가 healthy.
- 케이스마다 story iframe으로 새로 navigate.

- **필터링.** `browser_navigate` → `http://localhost:6007/iframe.html?id=components-autocomplete--basic&viewMode=story`, `browser_type` target `#storybook-root input[role="combobox"]`, text `an`, `slowly: true`. 목록에 `Banana`와 `Orange`만 남는다 (`an`을 포함하는 라벨).
- **선택.** `browser_click` target `getByRole('option', { name: 'Banana' })`.
- **선택 증거 읽기.** `browser_evaluate`로 `() => { const i = document.querySelector('#storybook-root input[role="combobox"]'); return { value: i.value, expanded: i.getAttribute('aria-expanded'), optionsInDom: document.querySelectorAll('[role="option"]').length }; }`. 확인된 결과: `{ value: "Banana", expanded: "false", optionsInDom: 0 }` — 입력란이 **라벨**로 채워지고 목록이 닫힌다.
- **a11y 속성.** 목록이 열린 상태에서 `browser_snapshot`을 찍는다. `combobox "과일 검색..." [expanded]`와 `listbox` 아래 `option` 항목들이 보여야 한다.
- **키보드 선택.** 입력란에 focus 하면 목록이 열리고 첫 항목이 active가 된다. `browser_press_key` key `ArrowDown`, 이어서 `Enter`. 확인된 결과: `ArrowDown` 뒤 `{ activedescendant: ":r0:-opt-1", pointee: "Banana/true" }`, `Enter` 뒤 `{ value: "Banana", expanded: "false", options: [] }`.
- **Home / End.** 입력이 빈 상태에서 `End` 다음 `Home`. 확인된 결과: `End` → `{ activedescendant: ":r0:-opt-4", pointee: "Peach/true" }`, `Home` → `{ activedescendant: ":r0:-opt-0", pointee: "Apple/true" }`.
- **글자가 있으면 Home/End는 캐럿의 키다.** `an`을 친 뒤 `Home`. 확인된 결과: `{ value: "an", caret: 0, options: ["Banana/true", "Orange/false"] }` — 캐럿만 앞으로 가고 active는 그대로다. 이쪽이 의도된 동작이니 실패로 보고하지 않는다.
- **Proof.** `browser_take_screenshot` filename `.verify/evidence/autocomplete-<case>.png` + 열린 상태의 `browser_snapshot` + 위 evaluate 결과.

## Gotchas

- **children 모드에서도 키보드로 고를 수 있다** (2026-12 확인). 예전 이 문서는 `-1` 인덱스 때문에 불가능하다고 적어 두었는데, 지금은 Root가 `filtered` 안에서 인덱스를 찾으므로 ↑ ↓와 Enter가 동작한다. 도달 불가로 보고하지 말 것.
- **`aria-activedescendant`는 실제 옵션을 가리킨다.** `:r0:-opt-<index>`가 붙은 요소가 DOM에 있고 그 요소의 `data-active`가 `"true"`다. id를 하드코딩하지 말고 입력란의 `aria-activedescendant`에서 읽어 따라간다.
- **포커스는 입력란에 남는다.** 옵션이 mousedown을 `preventDefault()` 하기 때문이다. Select와 같은 구조다.
- **`aria-live` 결과 수는 맞다** (2026-12 재확인: focus 직후 `5 results available.` / 옵션 5개, `an`을 친 뒤 `2 results available.` / 옵션 2개). 예전 이 문서는 `0 results.`라고 적어 두었는데 지금은 틀린 설명이다.
- **옵션은 Select와 똑같이 portal로 `document.body`에 붙는다.** `#storybook-root` 안에서 찾으면 0개가 나온다 (확인됨: `optionsUnderRoot: 0`). 옵션은 `document.querySelectorAll('[role="option"]')`처럼 문서 전체에서 찾는다.
- **입력란에 채워지는 것은 `value`가 아니라 `label`이다.** Select(트리거에 `value`가 보임)와 반대다.
- 필터는 라벨에 대한 포함 검사다. `an`은 `Banana`와 `Orange` 둘 다 맞춘다. 앞글자 매칭을 기대하면 틀린 실패를 보고하게 된다.
