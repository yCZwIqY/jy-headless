# BooleanInput

체크박스 또는 스위치로 on/off를 받는 입력이다. 스위치는 네이티브 체크박스를 투명하게 덮어씌우고 트랙과 thumb를 직접 그리므로, 사용자가 실제로 누르는 것은 **라벨 전체**다.

## Sub-features

- `bi-checkbox` 기본 체크박스가 토글된다.
- `bi-switch` 스위치가 토글되고 트랙 색과 thumb 위치가 바뀐다.
- `bi-controlled` 제어 모드에서 부모 state가 화면 텍스트로 따라온다.
- `bi-disabled` 비활성 스위치는 토글되지 않는다.
- `bi-custom-size` / `bi-custom-colors` / `bi-custom-thumb` 커스텀 크기·색·thumb 노드가 반영된다.
- `bi-custom-checkbox` 커스텀 체크박스 노드가 네이티브 체크박스를 대체한다.

## How to get to it (user POV)

- `components-input-booleaninput--checkbox` 라벨 `약관에 동의합니다`.
- `components-input-booleaninput--switch` 라벨 `알림 받기`.
- `components-input-booleaninput--controlled-switch` 라벨 `다크모드` + `현재 상태: ON/OFF`.
- `components-input-booleaninput--disabled` 라벨 `비활성 스위치`, 기본 체크 상태.
- `components-input-booleaninput--custom-size-switch`, `--custom-switch-colors`, `--custom-switch-thumb-color`, `--custom-switch-thumb`, `--custom-checkbox-input`.

## Driving it with Playwright MCP

Preconditions:

- doctor가 healthy.
- 케이스마다 story iframe으로 새로 navigate.

- **스위치 토글.** `browser_navigate` → `http://localhost:6007/iframe.html?id=components-input-booleaninput--switch&viewMode=story`, `browser_click` target `#storybook-root label`. 트랙 배경이 연한 라벤더에서 M3 primary 보라로 바뀌고 thumb가 오른쪽으로 이동한다.
- **토글 증거 읽기.** `browser_evaluate`로 `() => { const i = document.querySelector('#storybook-root input[role="switch"]'); const track = i.parentElement; const thumb = track.querySelector('span[aria-hidden]'); return { checked: i.checked, trackBg: getComputedStyle(track).backgroundColor, thumbTransform: getComputedStyle(thumb).transform }; }`. 확인된 결과 (2026-12-22):
  - OFF: `{ checked: false, trackBg: "rgb(230, 224, 233)", thumbTransform: "matrix(1, 0, 0, 1, 0, 0)" }`
  - ON: `{ checked: true, trackBg: "rgb(103, 80, 164)", thumbTransform: "matrix(1, 0, 0, 1, 20, 0)" }`

  체크 상태, 활성 색, 20px 이동이 모두 함께 나온다. 20은 `switchWidth - thumbSize - 4` = `52 - 28 - 4`이고, 컴포넌트가 계산한다 (`verification/characterization/booleaninput.pin.test.tsx`가 고정).
- **제어 모드.** `components-input-booleaninput--controlled-switch`로 navigate 하고 `#storybook-root label`을 클릭한다. `현재 상태: ON`으로 바뀐다 (`innerText` 전체는 `"다크모드\n현재 상태: ON"`). 이것이 `onChange`가 실제로 부모까지 갔다는 증거다.
- **비활성.** `components-input-booleaninput--disabled`로 navigate 하고 `#storybook-root label`을 클릭한다. `input.checked`가 `true`(초기 `defaultChecked`) 그대로여야 한다. 비활성 트랙은 **색 자체가 반투명**이다 — `trackBg: "color(srgb 0.113725 0.105882 0.12549 / 0.12)"`에 `opacity: "1"`이다 (2026-12-22 확인). 요소 `opacity`로 흐림을 판정하지 말 것. 1이 나와도 비활성이 맞다.
- **체크박스.** `components-input-booleaninput--checkbox`로 navigate 하고 `#storybook-root label`을 클릭한 뒤 `input.checked`가 `true`인지 읽는다.
- **Proof.** `browser_take_screenshot` filename `.verify/evidence/boolean-input-<case>.png` + 위 evaluate 결과.

## Gotchas

- **`input[role="switch"]`를 직접 클릭하면 실패한다.** 실제 입력은 `opacity: 0`으로 트랙을 덮고 있고, thumb span이 포인터 이벤트를 가로챈다. Playwright는 `<span aria-hidden="true" class="md-switch__thumb">…</span> intercepts pointer events`로 타임아웃된다 (2026-12-22 확인). **라벨을 클릭한다** — 그게 사용자가 하는 일이기도 하다.
- **토글 상태를 `aria-checked`로 읽지 않는다.** 네이티브 체크박스라 속성이 아니라 `input.checked` 프로퍼티에 있다.
- **비제어 모드에서는 내부 state가 따로 돈다.** `checked`를 주면 제어 모드, 안 주면 `defaultChecked` 기반 내부 state다. 스토리마다 어느 쪽인지 확인하고, 제어 모드에서는 화면 텍스트(`현재 상태:`)까지 읽어야 부모 전달을 증명한다.
- **커스텀 checkbox/switch thumb은 `aria-hidden` span이다.** 접근성 트리에 안 나오므로 ARIA 스냅샷만으로는 커스텀 렌더링을 증명할 수 없다. 스크린샷과 computed style을 쓴다.
- **M3 스위치에서 눈에 보이는 핸들은 thumb span의 자식이 아니라 `::after`다.** span 안에는 BooleanInput이 기본으로 넣는 자식 span이 **여전히 있지만** M3 스타일시트가 `display: none`으로 끈다 (`getBoundingClientRect()`가 `0 x 0`). 그 자식의 computed style을 읽으면 상태와 무관하게 늘 `rgb(255, 255, 255)`가 나와서 조용히 틀린 답을 준다. 핸들과 halo는 pseudo-element로 그린다 — `getComputedStyle(thumb, '::after')`가 핸들, `'::before'`가 40px halo다. 2026-12-22 측정값:
  - OFF 핸들 `::after` → `rgb(121, 116, 126)`, `16px x 16px`
  - ON 핸들 `::after` → `rgb(255, 255, 255)`, `24px x 24px`
  - 비활성(ON) 핸들 `::after` → `rgb(254, 247, 255)`, `24px x 24px`

  thumb span 자체의 `backgroundColor`는 `rgba(0, 0, 0, 0)`이다. 거기서 색을 읽으려 하지 말 것.
- **스위치 크기는 thumb 크기에 맞춰 강제 보정된다** (`Math.max(thumbSize + 4, switchWidth)`). `switchWidth`를 작게 주면 지정한 값이 그대로 나오지 않는다. 지정값이 아니라 실제 computed 값을 읽는다.
