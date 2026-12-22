# Select

트리거를 눌러 옵션 목록을 열고, 하나 또는 여러 개를 고르는 compound 컴포넌트다. 옵션 목록은 트리거 아래에 떠 있는 레이어로 나타나고, 바깥을 클릭하거나 ESC를 누르면 닫힌다. 마우스 없이 탭과 키보드만으로도 끝까지 쓸 수 있다.

## Sub-features

- `sel-open` 트리거 클릭으로 옵션이 열린다.
- `sel-single` 단일 모드에서 하나를 고르면 값이 바뀌고 목록이 닫힌다.
- `sel-multiple` 다중 모드에서 여러 개를 누적 선택하고 다시 눌러 해제한다.
- `sel-outside-close` 바깥 클릭으로 닫힌다.
- `sel-escape` ESC로 닫히고 포커스가 트리거로 돌아온다.
- `sel-keyboard` ↑ ↓로 옵션 포커스가 이동한다.
- `sel-custom` 트리거와 옵션 컨테이너를 사용자 마크업으로 대체할 수 있다.
- `sel-tab-reach` 탭만으로 트리거에 도달한다.
- `sel-keyboard-open` Enter / Space로 열고 닫는다. ↓는 첫 옵션, ↑는 마지막 옵션에서 연다.
- `sel-keyboard-select` 열린 목록에서 Enter로 값을 고른다.
- `sel-home-end` Home / End로 처음과 끝으로 뛴다.
- `sel-activedescendant` 트리거의 `aria-activedescendant`가 항상 `data-focused="true"`인 옵션을 가리킨다.
- `sel-scoped-keys` Select 바깥에서 누른 키는 목록을 움직이지 않고, 눌린 쪽에서 평소대로 동작한다.
- `sel-mouse-keeps-focus` 마우스로 옵션을 눌러도 포커스가 트리거에 남아 키보드 조작이 이어진다.

## How to get to it (user POV)

- `components-select--single` 트리거 텍스트 `과일을 선택하세요`, 옵션 Apple/Banana/Orange.
- `components-select--multiple` 트리거 텍스트 `여러 개 선택`, 옵션 4개.
- `components-select--custom-styled` 커스텀 트리거 마크업 + 이모지 옵션.

## Driving it with Playwright MCP

Preconditions:

- doctor가 healthy.
- 케이스마다 story iframe으로 새로 navigate.

- **열기.** `browser_navigate` → `http://localhost:6007/iframe.html?id=components-select--single&viewMode=story`, `browser_click` target `#storybook-root [role="combobox"]`. 트리거의 `aria-expanded`가 `true`가 되고 `role="option"` 요소 3개가 DOM에 나타난다.
- **선택.** `browser_click` target `getByRole('option', { name: 'Banana' })`. 트리거 텍스트가 `banana`로 바뀌고 목록이 사라진다.
- **선택 증거 읽기.** `browser_evaluate`로 `() => { const t = document.querySelector('#storybook-root [role="combobox"]'); return { triggerText: t.textContent, expanded: t.getAttribute('aria-expanded'), optionsInDom: document.querySelectorAll('[role="option"]').length }; }`. 확인된 결과: `{ triggerText: "banana", expanded: "false", optionsInDom: 0 }` — 값 변경·닫힘·portal 해제가 한 번에 증명된다.
- **다중 선택.** `components-select--multiple`로 navigate 하고 트리거를 연 뒤 `Apple`과 `Orange`를 차례로 클릭한다. 목록은 열린 채 유지되고 트리거 텍스트가 `apple, orange`가 된다. `Apple`을 다시 클릭하면 `orange`만 남는다.
- **ESC 닫기.** 목록을 연 상태에서 `browser_press_key` key `Escape`. `aria-expanded`가 `false`가 되고 `[role="option"]`이 0개가 된다.
- **바깥 클릭 닫기.** 목록을 연 상태에서 `browser_click` target `body`. 같은 결과.
- **키보드 포커스 이동.** 목록을 연 상태에서 `browser_press_key` key `ArrowDown`을 두 번 보내고 `browser_evaluate`로 `() => [...document.querySelectorAll('[role="option"]')].map(o => o.getAttribute('data-focused'))`를 읽는다. `data-focused`가 `"true"`인 항목이 한 칸씩 내려간다.
- **탭으로 도달.** story를 연 직후 `browser_press_key` key `Tab` 한 번. `browser_evaluate`로 `() => { const t = document.querySelector('#storybook-root [role="combobox"]'); return { focusIsTrigger: document.activeElement === t, text: document.activeElement.textContent }; }`. 확인된 결과: `{ focusIsTrigger: true, text: "과일을 선택하세요" }`.
- **키보드로 열고 고르기.** 트리거에 포커스가 간 상태에서 `Enter` → `ArrowDown` → `Enter`. 확인된 결과: `Enter` 직후 `{ expanded: "true", activedescendant: ":r0:-opt-0", pointee: "Apple/true" }`, 마지막 `Enter` 뒤 `{ triggerText: "banana", expanded: "false", optionsInDom: 0, activeElementIsTrigger: true }`. 마우스를 한 번도 쓰지 않고 값이 바뀐다.
- **↑로 열면 마지막.** 닫힌 트리거에 포커스를 둔 채 `ArrowUp`. 확인된 결과: `{ expanded: "true", activedescendant: ":r0:-opt-2", pointee: "Orange/true" }`. 옵션은 열린 뒤에야 등록되므로, 열자마자가 아니라 등록이 끝난 다음 프레임에서 읽는다.
- **Home / End.** 목록을 연 상태에서 `End` 다음 `Home`. 확인된 결과: `End` → `{ activedescendant: ":r0:-opt-2", pointeeText: "Orange", focusMap: ["false","false","true"] }`, `Home` → `{ activedescendant: ":r0:-opt-0", pointeeText: "Apple", focusMap: ["true","false","false"] }`.
- **ESC 뒤 포커스.** `Escape` 다음 `browser_evaluate`로 `() => { const t = document.querySelector('#storybook-root [role="combobox"]'); return { expanded: t.getAttribute('aria-expanded'), activeElementIsTrigger: document.activeElement === t, activedescendant: t.getAttribute('aria-activedescendant') }; }`. 확인된 결과: `{ expanded: "false", activeElementIsTrigger: true, activedescendant: null }`.
- **바깥 키는 Select를 움직이지 않는다.** 목록을 연 뒤 evaluate로 `document.body`에 input을 하나 붙여 focus 하고, `ArrowDown` `ArrowUp` `Home`을 보낸다. 확인된 결과: `{ seen: ["ArrowDown:defaultPrevented=false","ArrowUp:defaultPrevented=false","Home:defaultPrevented=false"], focusMapUnmoved: ["true","false","false"], probeCaretAfterHome: 0 }` — 목록은 그대로고 키는 눌린 쪽 input의 캐럿을 움직인다.
- **마우스와 키보드 섞어 쓰기.** `components-select--multiple`에서 트리거를 클릭해 열고 `Apple`, `Orange`를 마우스로 누른 뒤 `ArrowDown` + `Enter`. 확인된 결과: 매 단계 `activeIsTrigger: true`, 마지막에 `{ triggerText: "apple, orange, banana", selected: ["Apple","Banana","Orange"] }`. 옵션 컨테이너가 mousedown을 막아 포커스가 트리거에 남는다.
- **Proof.** `browser_take_screenshot` filename `.verify/evidence/select-<case>.png` + 위 evaluate 결과. 열린 상태와 선택 후 상태를 각각 남긴다.

## Gotchas

- **옵션은 `#storybook-root` 안에 없다.** `usePortal`이 `document.body`에 mount 한다 (`Select.Options`는 `rootId`를 넘기지 않아 `src/hooks/usePortal.tsx:91`의 fallback을 탄다). 트리거는 `#storybook-root` 기준으로, 옵션은 `document.querySelectorAll('[role="option"]')`처럼 문서 전체에서 찾는다.
- **트리거는 `<div role="combobox">`다.** 진짜 `<button>`이나 `<input>`이 아니지만 `tabIndex=0`이라 탭 순서에는 들어 있다. 호출자가 `tabIndex`를 직접 주면 그 값이 이긴다. 예전에는 `role="button"`이었으니 오래된 저니나 메모에 남은 `[role="button"]` 선택자는 전부 틀린다. ARIA 1.2에서 `aria-activedescendant`를 허용하는 role이 `composite` 계열·`application`·`group`·`textbox`뿐이라 `button`으로는 유효한 조합이 안 나와서 바꿨다.
- **트리거에는 접근 가능한 이름이 없을 수 있다.** `combobox`는 nameFrom=author라 트리거 안의 텍스트(`과일을 선택하세요` 같은 placeholder나 선택값)가 이름이 되지 않는다. 스토리가 `aria-label`을 주지 않으면 axe의 `aria-input-field-name`이 걸린다. 컴포넌트 버그가 아니라 스토리 쪽 누락이니 그렇게 보고한다.
- **키 처리는 트리거에 붙어 있다.** document가 아니다. 포커스가 Select 밖에 있으면 방향키를 보내도 목록은 움직이지 않는다. 키보드 저니는 **반드시 트리거에 포커스를 둔 뒤** 시작한다. 반대로, 목록이 열려 있어도 페이지의 다른 키 입력은 멀쩡하다.
- **옵션은 포커스를 받지 않는다.** `document.activeElement`는 열려 있는 동안 내내 트리거다. 어느 옵션에 와 있는지는 트리거의 `aria-activedescendant`와 옵션의 `data-focused`로 읽는다. 옵션이 focus를 받기를 기다리면 영영 오지 않는다.
- **마우스로 옵션을 눌러도 포커스는 트리거에 남는다.** 옵션 컨테이너가 mousedown을 `preventDefault()` 한다. 클릭이 포커스를 옮기기를 기대하는 검증은 틀린다.
- **트리거 텍스트는 선택한 라벨이 아니라 `value`다.** 스토리가 `{value[0]}`를 그리므로 `Banana`를 눌러도 `banana`가 보인다. 라벨을 기대하면 틀린 실패를 보고하게 된다.
- **옵션 인덱스는 mount 순서로 누적된다** (`optionRefs.current.length`). 목록을 닫으면 ref 배열이 비워지고 포커스 index도 `-1`로 돌아가므로, 키보드 포커스 검증은 **연 직후 한 번의 세션 안에서** 끝낸다.
- **옵션 id는 `${listboxId}-opt-${index}`다.** `listboxId`는 React `useId()`라 `:r0:` 같은 모양이고 렌더마다 달라질 수 있다. id 문자열을 하드코딩하지 말고 트리거의 `aria-activedescendant`에서 읽어 `document.getElementById`로 따라간다.
- 드롭다운 폭은 트리거의 `getBoundingClientRect().width`를 첫 렌더에서 읽어 고정한다. 창 크기를 바꾸고 다시 열지 않으면 폭이 따라오지 않는다.
