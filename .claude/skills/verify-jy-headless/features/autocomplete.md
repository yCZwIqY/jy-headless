# Autocomplete

검색어를 치면 목록이 좁혀지고, 그중 하나를 고르면 입력란이 그 라벨로 채워지는 combobox다. 옵션은 `Autocomplete.Option` 자식으로 나열하거나(children 모드) `items` prop으로 넘길 수 있고(items 모드), 두 모드의 동작이 같지 않다.

## Sub-features

- `ac-filter` 입력한 글자로 옵션이 좁혀진다.
- `ac-select-click` 옵션 클릭으로 입력란이 채워지고 목록이 닫힌다.
- `ac-controlled` 제어 모드에서 입력값이 부모 state로 흐른다.
- `ac-a11y` combobox/listbox/option role과 `aria-expanded`, `aria-controls`, `aria-activedescendant`가 붙는다.
- `ac-live` 결과 수를 알리는 `aria-live` 영역이 있다.
- `ac-keyboard` ↑ ↓ Enter로 옵션을 고른다.
- `ac-reopen` 닫힌 combobox에서 ↓는 첫 항목, ↑는 마지막 항목을 가리키며 목록을 연다.
- `ac-home-end` Home / End로 목록의 양 끝으로 뛴다 — **입력이 비었을 때만.** 글자가 있으면 캐럿이 가져간다.
- `ac-virtualized` items 모드에서 목록이 길면 보이는 만큼만 DOM에 그린다.

## How to get to it (user POV)

다섯 스토리 모두 Material Design 3 스킨을 입고 있다. 스킨은 `className`과 스토리가 직접 쓴 DOM뿐이고 래퍼 컴포넌트는 없다. 규칙은 `src/stories/material/menu.css`와 `field.css`에 있다.

- `components-autocomplete--basic` placeholder `과일 검색...`, 라벨 `과일`, 옵션 Apple/Banana/Orange/Grape/Peach (children 모드).
- `components-autocomplete--controlled-input` placeholder `controlled input...`, 라벨 `검색어 제어` (children 모드, inputValue 제어). 아래에 `입력값: ...` readout이 있다.
- `components-autocomplete--custom-styled` placeholder `🍓 과일을 골라보세요`, 라벨 `과일` (children 모드, 옵션 텍스트가 `🍇 Apple` 꼴).
- `components-autocomplete--items-mode` placeholder `items 모드 검색...`, 라벨 `과일` (items 모드, 5개라 가상화가 돌 일은 없다).
- `components-autocomplete--virtualized` placeholder `도시 검색...`, 라벨 `도시` (items 모드, 도시 76개). 아래에 `선택된 값: ...` readout이 있다. **가상화와 긴 목록 위의 `aria-activedescendant` 이동은 여기서만 도달한다.**

DOM 구조(다섯 스토리 공통):

```
div.md-combobox                   <- 스토리가 쓴 래퍼. Autocomplete 루트는 DOM을 안 그린다
  div.md-field > div.md-field__box
    input.md-field__input[role=combobox]
    span[aria-live=polite]        <- Autocomplete.Input이 Fragment로 같이 내보낸다
    label.md-field__label
  (portal) span > div.md-menu__surface
             div[role=listbox]                       <- className 없음
               div.md-menu__item[role=option] ...    <- children 모드
               div[role=option] > div.md-menu__item-inner  <- items 모드
```

## Driving it with Playwright MCP

Preconditions:

- doctor가 healthy.
- 케이스마다 story iframe으로 새로 navigate.

- **필터링.** `browser_navigate` → `http://localhost:6007/iframe.html?id=components-autocomplete--basic&viewMode=story`, `browser_type` target `#storybook-root input[role="combobox"]`, text `an`, `slowly: true`. 목록에 `Banana`와 `Orange`만 남는다 (`an`을 포함하는 라벨).
- **선택.** `browser_click` target `getByRole('option', { name: 'Banana' })`.
- **선택 증거 읽기.** `browser_evaluate`로 `() => { const i = document.querySelector('#storybook-root input[role="combobox"]'); return { value: i.value, expanded: i.getAttribute('aria-expanded'), optionsInDom: document.querySelectorAll('[role="option"]').length }; }`. 확인된 결과: `{ value: "Banana", expanded: "false", optionsInDom: 0 }` — 입력란이 **라벨**로 채워지고 목록이 닫힌다.
- **a11y 속성.** 목록이 열린 상태에서 `browser_snapshot`을 찍는다. `combobox "과일 검색..." [expanded]`와 `listbox` 아래 `option` 항목들이 보여야 한다.
- **키보드 선택.** 입력란에 focus 하면 목록이 열리고 첫 항목이 active가 된다. `browser_press_key` key `ArrowDown`, 이어서 `Enter`. 확인된 결과: `ArrowDown` 뒤 `{ activedescendant: ":r0:-opt-1", pointee: "Banana/true" }`, `Enter` 뒤 `{ value: "Banana", expanded: "false", options: [] }`.
- **닫힌 목록을 방향키로 다시 열기.** `basic`에서 ↓ → Enter로 `Banana`를 확정한 뒤(목록이 닫힌다) 다시 ↓. 확인된 결과: `{ value: "Banana", expanded: "true", activedescendant: ":r0:-opt-0", pointee: "Banana/true", options: ["Banana"], live: "1 result available." }` — 입력란에 남은 라벨이 그대로 질의라 목록이 그 한 줄로 좁혀진 채 열린다. 이어서 Ctrl+A → Backspace로 비우고 Escape로 닫은 다음 ↑. 확인된 결과: `{ expanded: "true", activedescendant: ":r0:-opt-4", pointee: "Peach/true", options: ["Apple","Banana","Orange","Grape","Peach"] }` — **↑는 마지막 항목으로 연다.** items 모드 대조군(`items-mode`, `Orange` 확정 후 ↓)도 같다: `{ expanded: "true", activedescendant: ":r0:-opt-0", pointee: "Orange/true" }`.
- **Home / End.** 입력이 빈 상태에서 `End` 다음 `Home`. 확인된 결과: `End` → `{ activedescendant: ":r0:-opt-4", pointee: "Peach/true" }`, `Home` → `{ activedescendant: ":r0:-opt-0", pointee: "Apple/true" }`.
- **글자가 있으면 Home/End는 캐럿의 키다.** `an`을 친 뒤 `Home`. 확인된 결과: `{ value: "an", caret: 0, options: ["Banana/true", "Orange/false"] }` — 캐럿만 앞으로 가고 active는 그대로다. 이쪽이 의도된 동작이니 실패로 보고하지 않는다.
- **가상화.** `components-autocomplete--virtualized`로 navigate 하고 입력란을 클릭해 연 뒤 `browser_evaluate`로 `() => { const lb = document.querySelector('.md-menu__surface > [role="listbox"]'); const opts = [...document.querySelectorAll('[role="option"]')]; return { live: document.querySelector('#storybook-root [aria-live="polite"]').textContent, domRows: opts.length, firstRow: opts[0].textContent, lastRow: opts.at(-1).textContent, rowHeight: getComputedStyle(opts[0]).height, spacerHeight: getComputedStyle(lb.firstElementChild).height, listboxMaxHeight: getComputedStyle(lb).maxHeight }; }`. 확인된 결과: `{ live: "76 results available.", domRows: 9, firstRow: "Seoul", lastRow: "Jeonju", rowHeight: "48px", spacerHeight: "3648px", listboxMaxHeight: "288px" }` — 항목은 76개인데 DOM에는 9개뿐이고, 스페이서 높이 3648px = 76 × 48px가 스크롤 범위를 만든다.
- **창이 움직이지 커지지 않는다.** 같은 상태에서 `browser_evaluate`로 `() => { document.querySelector('.md-menu__surface > [role="listbox"]').scrollTop = 1200; }` 하고 한 틱 뒤 행을 다시 읽는다. 확인된 결과: `{ domRows: 12, firstRow: "Taipei", lastRow: "Doha" }` — 행 수는 overscan 때문에 9에서 12로 늘 뿐이고 76에 가까워지지 않는다.
- **긴 목록 필터링.** 같은 스토리에서 `browser_type` text `san`, `slowly: true`. 확인된 결과: `{ live: "4 results available.", rows: ["Busan", "Ulsan", "San Francisco", "Santiago"] }`.
- **선택된 행과 active 행의 구분.** `virtualized`에서 `san`을 치고 `ArrowDown` ×2 → `Enter`로 `San Francisco`를 고른 뒤, 다시 열어 전체 선택 후 `san`을 치고 `ArrowDown`을 한 번 보낸다. `browser_evaluate`로 `() => [...document.querySelectorAll('[role="option"]')].map(o => { const box = o.querySelector('.md-menu__item-inner') ?? o; return { text: o.textContent, active: o.getAttribute('data-active'), selected: o.getAttribute('aria-selected'), bg: getComputedStyle(box).backgroundColor, boxShadow: getComputedStyle(box).boxShadow, stateLayer: getComputedStyle(box, '::before').opacity }; })`. 확인된 결과(2026-12 재측정): Ulsan `{ active: "true", bg: "rgba(0, 0, 0, 0)", boxShadow: "rgb(103, 80, 164) 0px 0px 0px 2px inset", stateLayer: "0.12" }`, San Francisco `{ selected: "true", bg: "rgb(232, 222, 248)", boxShadow: "none", stateLayer: "0" }`. **active는 primary inset 링 2px, 선택은 secondary-container 배경이다.** state layer `0.12`는 hover `0.08`과 눈으로 구분되지 않으므로 구분의 근거는 `boxShadow`로 읽는다. items 모드에서도 링은 행이 아니라 `.md-menu__item-inner`에 걸린다 — 행에는 className을 줄 수 없기 때문이다.
- **떠 있는 라벨.** `basic`에서 세 상태를 읽는다: 연 직후, 입력란 focus 중, 값이 찬 채 blur. `browser_evaluate`로 `() => { const l = document.querySelector('#storybook-root .md-field__label'); const cs = getComputedStyle(l); return { top: cs.top, fontSize: cs.fontSize }; }`. 확인된 결과: 쉴 때 `{ top: "27px", fontSize: "16px" }`, focus 중과 값이 찬 뒤 모두 `{ top: "0px", fontSize: "12px" }`.
- **axe.** `page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js' })` 뒤 `axe.run(document, { resultTypes: ['violations'] })`. 확인된 결과(다섯 스토리, 목록 열린 상태): `landmark-one-main` / `page-has-heading-one` / `region`만, 전부 `moderate`. story iframe이 `<main>`도 `<h1>`도 없어서 나오는 것이고 컴포넌트와 무관하다. `critical`은 없다.
- **Proof.** `browser_take_screenshot` filename `.verify/evidence/autocomplete-<case>.png` + 열린 상태의 `browser_snapshot` + 위 evaluate 결과.

## Gotchas

- **children 모드에서도 키보드로 고를 수 있다** (2026-12 확인). 예전 이 문서는 `-1` 인덱스 때문에 불가능하다고 적어 두었는데, 지금은 Root가 `filtered` 안에서 인덱스를 찾으므로 ↑ ↓와 Enter가 동작한다. 도달 불가로 보고하지 말 것.
- **닫힌 combobox에서 방향키는 목록을 연다** (2026-12 확인). 2026-12 이전에는 children 모드에서만 ↓가 먹통이었다. 목록이 닫히면 `Option`이 전부 unmount 되어 `items`가 비는데 `move()`가 `filtered.length === 0`에서 바로 return 했기 때문이다. 값을 확정한 뒤 다시 들어갈 길이 focus와 타이핑뿐이었다. 지금은 여는 시점에 목표만 예약하고(`ActiveTarget = number | 'last'`, Select의 `FocusTarget`과 같은 모양) 항목이 등록된 뒤 Root가 실제 index로 바꾼다. **더 이상 버그로 보고하지 않는다.**
- **`aria-activedescendant`는 실제 옵션을 가리킨다.** `:r0:-opt-<index>`가 붙은 요소가 DOM에 있고 그 요소의 `data-active`가 `"true"`다. id를 하드코딩하지 말고 입력란의 `aria-activedescendant`에서 읽어 따라간다.
- **포커스는 입력란에 남는다.** 옵션이 mousedown을 `preventDefault()` 하기 때문이다. Select와 같은 구조다.
- **`aria-live` 결과 수는 맞다** (2026-12 재확인: focus 직후 `5 results available.` / 옵션 5개, `an`을 친 뒤 `2 results available.` / 옵션 2개). 예전 이 문서는 `0 results.`라고 적어 두었는데 지금은 틀린 설명이다.
- **옵션은 Select와 똑같이 portal로 `document.body`에 붙는다.** `#storybook-root` 안에서 찾으면 0개가 나온다 (확인됨: `optionsUnderRoot: 0`). 옵션은 `document.querySelectorAll('[role="option"]')`처럼 문서 전체에서 찾는다.
- **입력란에 채워지는 것은 `value`가 아니라 `label`이다.** Select(트리거에 `value`가 보임)와 반대다.
- 필터는 라벨에 대한 포함 검사다. `an`은 `Banana`와 `Orange` 둘 다 맞춘다. 앞글자 매칭을 기대하면 틀린 실패를 보고하게 된다.
- **고른 값은 두 모드 모두 지울 수 있다.** `basic`에서 `Banana`를 고른 뒤 Ctrl+A → Backspace: 확인됨 `{ value: "", expanded: "true", nOptions: 5 }`, 이어서 `gra`를 치면 `{ value: "gra", nOptions: 1 }`. `virtualized`(items 모드) 대조군도 `Busan` 뒤 `{ value: "", nOptions: 9 }`.
  2026-12 이전에는 children 모드만 값이 `Banana`로 되돌아왔다. "외부 value 동기화" effect가 `[value, items]`에 걸려 있는데, children 모드는 목록이 닫힐 때 `Option`이 전부 unmount 되어 `items`가 비고 다시 열 때 처음부터 등록된다. 지운 키 입력이 목록을 다시 열면서 그 재등록이 effect를 또 돌려 라벨을 되살린 것이다. 지금은 **라벨을 아직 못 붙인 `value` 하나**만 들고 있다가 그 옵션이 도착한 한 번만 쓴다. 외부에서 온 `value`는 그대로 라벨로 보인다 (확인됨: `value='grape'`로 mount 하면 닫혀 있는 동안은 `""`, focus 해서 Option이 등록되는 순간 `"Grape"`).
- **`Autocomplete.Input`은 Fragment다.** input과 visually hidden `aria-live` span을 **형제로** 내보낸다. 그래서 바로 뒤에 쓴 `<label>`은 input의 인접 형제가 아니라 두 번째 형제다(확인됨: `{ labelIsNextSibling: false, nextSibling: "SPAN" }`). `field.css`의 `input + label` 떠오르는 라벨 선택자가 여기서는 안 맞아서 `menu.css`가 `.md-combobox ... ~ .md-field__label`로 되살린다. 라벨 관련 CSS를 고칠 일이 있으면 이 둘을 같이 본다.
- **`aria-live` span은 flex item이 되지 않는다.** `position: absolute`라 flex 흐름에서 빠진다. `.md-combobox`가 `display: block`인 건 여유분이지 필수가 아니다.
- **items 모드 행에는 className을 줄 수 없다.** 행 div는 `position/top/left/right/height/display/align-items`를 인라인으로 달고 나오고 class를 받지 않는다. 칠할 수 있는 건 `renderItem`이 그리는 안쪽 상자(`.md-menu__item-inner`)뿐이고, 행의 `height`(= `itemHeight`)가 늘 이긴다.
- **입력란의 접근 가능한 이름은 placeholder다.** `<label class="md-field__label">`에는 `htmlFor`가 없다(`field.css`의 DOM 계약이 그렇다). 그래서 accessible name이 `과일`이 아니라 `과일 검색...`이다(확인됨). axe는 통과하지만, 이름으로 질의할 때는 **보이는 라벨이 아니라 placeholder**를 쓴다.
