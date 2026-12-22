# TextInput

사용자가 텍스트를 입력할 때 글자 수·허용 문자·형식을 제한하고, 포커스를 뗄 때 값을 다듬고, 입력 값을 지연시켜 바깥으로 흘려보내는 입력 필드다. 모든 제한은 "입력이 거부되어 화면에 글자가 나타나지 않는다"는 형태로 사용자에게 보인다.

## Sub-features

- `ti-maxlength` 최대 글자 수를 넘는 입력이 반영되지 않는다.
- `ti-pattern` 정규식 패턴에 맞지 않는 입력이 반영되지 않는다.
- `ti-disallow` 허용 문자 집합(`disallowPattern`) 밖의 문자가 반영되지 않는다.
- `ti-trim` blur 시 앞뒤 공백이 제거된다.
- `ti-debounce` 입력은 즉시 반영되고, 디바운스된 값은 지연 후 따라온다.
- `ti-throttle` 입력은 즉시 반영되고, 스로틀된 값은 간격마다 한 번 따라온다.
- `ti-validator` validator 결과가 `onValidate`로 전달되고, `false`만 입력을 거부한다.
- `ti-ime` 한글 조합 중에는 조합이 끊기지 않는다.

## How to get to it (user POV)

- `components-input-textinput--default` 기본 입력.
- `components-input-textinput--with-max-length` 10자 제한 + `n / 10` 카운터.
- `components-input-textinput--numbers-only` `pattern="^[0-9]*$"`.
- `components-input-textinput--disallow-special-characters` `disallowPattern=/^[a-zA-Z0-9]*$/`.
- `components-input-textinput--trim-whitespace` blur 시 공백 제거.
- `components-input-textinput--with-debounce` 300ms.
- `components-input-textinput--with-throttle` 500ms.
- `components-input-textinput--password-input` validator + 에러 메시지.
- `components-input-textinput--korean-input` IME 조합 상태 표시.

## Driving it with Playwright MCP

Preconditions:

- doctor가 healthy.
- 각 케이스는 해당 story iframe으로 새로 navigate 해서 시작한다 (그것이 리셋이다).

- **maxLength 가드.** 10자 제한 필드에 15자를 친다. `browser_navigate` → `http://localhost:6007/iframe.html?id=components-input-textinput--with-max-length&viewMode=story`, 이어서 `browser_type` target `#storybook-root input`, text `abcdefghijklmno`, `slowly: true`. 입력 값은 `abcdefghij`(10자)에서 멈추고 카운터는 `10 / 10`이 된다.
- **maxLength 증거 읽기.** `browser_evaluate`로 `() => { const r = document.querySelector('#storybook-root'); const i = r.querySelector('input'); return { value: i.value, length: i.value.length, counter: r.querySelector('span').textContent }; }`. `{ value: "abcdefghij", length: 10, counter: "10 / 10" }` (2026-12-22 재측정, 그대로). 같은 시점의 `#storybook-root` `innerText`는 `"닉네임\n10 / 10"`이다 — 아래 Gotchas의 라벨 항목을 본다.
- **숫자 전용 패턴.** `components-input-textinput--numbers-only`로 navigate 하고 `12a34`를 `slowly: true`로 친다. 입력 값은 `1234`가 되고 `innerText`는 `"숫자\n입력된 값: 1234"`이다 (2026-12-22 확인). `a`는 그 시점의 전체 값이 패턴에 맞지 않아 통째로 거부된 것이다.
- **특수문자 불허.** `components-input-textinput--disallow-special-characters`로 navigate 하고 `ab!cd`를 친다. 입력 값은 `abcd`가 된다.
- **blur trim.** `components-input-textinput--trim-whitespace`로 navigate 하고 `  hello  `를 친 뒤 포커스를 뗀다. 입력 값이 `hello`가 된다. **`body`를 좌표 없이 클릭하면 안 된다** — 아래 Gotchas 참조. `browser_press_key` `Tab`을 쓴다.
- **debounce 콜백 도달.** `components-input-textinput--with-debounce`로 navigate 하고 `abc`를 `slowly: true`로 친다. `browser_evaluate`로 `() => document.querySelector('#storybook-root').innerText`를 읽으면 `"검색어\n즉시 반영: abc\nDebounced (300ms): abc"`가 나온다 (2026-12-22 확인). `--with-throttle`도 같은 모양으로 `"검색어\n즉시 반영: abc\nThrottled (500ms): abc"`다. 이것이 증명하는 것은 **`onDebouncedChange`가 최종 값으로 호출되었다**는 것이지, 300ms 지연 자체가 아니다 — 아래 Gotchas 참조.
- **validator 에러 경로.** `components-input-textinput--password-input`로 navigate 하고 `abc`를 `slowly: true`로 친다. validator가 `'비밀번호는 최소 8자 이상이어야 합니다'`를 돌려주고, 그 문자열은 `onValidate(false, 메시지)`로 도착해 story가 에러 상태를 그린다. `browser_evaluate`로 `() => { const r = document.querySelector('#storybook-root'); return { cls: r.querySelector('.md-field').className, support: r.querySelector('.md-field__supporting-text').textContent }; }`. 확인된 결과 (2026-12-22): `{ cls: "md-field md-field--error", support: "비밀번호는 최소 8자 이상이어야 합니다" }`, 테두리와 supporting text 모두 `rgb(179, 38, 30)`. 입력 값은 `abc` 그대로 남는다 — 메시지는 입력을 막지 않는다.
- **validator 성공 경로.** 같은 필드에 이어서 `Defg1234`를 친다. 값이 `abcDefg1234`가 되고 `md-field--success` + `유효한 비밀번호입니다`로 바뀐다. 백스페이스만으로 다시 비울 수 있다 (`""`, tone 없음). 메시지가 뜬 뒤에도 필드가 얼어붙지 않는다는 증거다.
- **Proof.** 케이스마다 `browser_take_screenshot` filename `.verify/evidence/text-input-<case>.png`, 그리고 위 `browser_evaluate` 결과를 보고에 인용한다.

## Gotchas

- **M3 outlined field는 진짜 `<label>`을 DOM에 넣는다.** 그래서 컨테이너에 대고 읽는 `innerText`에는 이제 라벨 줄이 **맨 앞에** 붙는다 (`"닉네임\n…"`, `"숫자\n…"`, `"검색어\n…"`, `"비밀번호\n…"`). 위 확인값은 모두 그 라벨을 포함한 값이다. `#storybook-root input`과 `#storybook-root span`으로 범위를 좁힌 읽기는 영향을 받지 않는다 — 2026-12-22에 다시 재어 그대로였다.
- **`browser_click` target `body`로는 blur가 안 된다.** body 중앙이 클릭 지점인데 M3 stage가 입력란을 화면 가운데 놓아서, 그 좌표의 `elementFromPoint`가 `INPUT.md-field__input`이다. 클릭이 입력란으로 되돌아가 포커스가 유지되고, trim이 일어나지 않은 채 `"  hello  "`가 그대로 남는다 (2026-12-22 확인: `{ activeTag: "INPUT", activeId: "ti-trim" }`). `Tab`을 누르거나 body의 모서리 좌표를 지정한다. 둘 다 `hello`로 trim 된다.
- **`validator`의 반환 세 가지는 효과가 두 가지다.** `true` → `onValidate(true, undefined)` + 입력 반영. `false` → `onValidate(false, undefined)` + **입력 거부**(`onChange` 미호출). 문자열 → `onValidate(false, 그 문자열)` + **입력 반영**. 즉 **입력을 막는 것은 `false`뿐이고, 문자열은 막지 않는다.** 둘을 "검증 실패"로 뭉쳐서 읽지 말 것 — 어느 쪽인지에 따라 입력 값이 남는지가 갈린다.
  2026-12-22 이전에는 문자열이 `isValid = true`로 계산되어 `password-input`의 에러 UI가 도달 불가였다. **지금은 도달한다** (위 Driving 절, `.verify/evidence/textinput-validator-string-reports-invalid.png`). 이 스토리로 검증 실패 UI를 증명할 수 있다.
- **debounce/throttle의 "지연"은 이 하네스로 관찰할 수 없다.** MCP 호출 한 번의 왕복이 300ms 창보다 길어서, 타이핑이 끝난 뒤 읽으면 디바운스된 값은 이미 따라잡혀 있다. 창이 열려 있는 순간을 보려면 페이지 안에서 샘플링해야 하는데(`browser_evaluate` 하나에서 값 주입 → 50ms 후 읽기 → 500ms 후 읽기), 그건 네이티브 value setter를 쓰므로 **사용자 경로가 아니다. 진단용으로만 쓰고 증명으로 보고하지 않는다.** 그 방식으로 확인된 동작은 `{ immediate: "즉시 반영: z / Debounced (300ms):", after: "즉시 반영: z / Debounced (300ms): z" }`이다 — M3 restyle 이전에 잰 값이고 다시 재지 않았다. 지금 다시 재면 앞에 `검색어` 라벨 줄이 붙는다. 사용자 경로로 증명 가능한 것은 콜백이 최종 값으로 도달했다는 사실까지다.
- **`disallowPattern`은 이름과 반대로 "허용" 패턴이다.** `test`가 false면 입력을 거부한다 (`TextInput.tsx:227`). 금지 문자 정규식을 넘기면 정반대로 동작한다.
- **`pattern`/`disallowPattern`은 글자가 아니라 입력 후 전체 값을 검사한다.** 거부되면 그 글자만이 아니라 그 입력 이벤트 전체가 버려진다.
- **값을 한 번에 채우면 가드가 증명되지 않는다.** `slowly: true` 없이 15자를 fill 하면 change 이벤트가 한 번만 발생하고, 가드가 그 한 번을 통째로 거부해 입력 값이 빈 문자열로 남는다. 10자에서 멈추는 동작과 구분되지 않는다.
- **`maxLength`는 IME 조합 중에는 적용되지 않는다** (`!isComposing` 조건). 한글 조합 중에는 제한을 넘을 수 있고, 조합이 끝난 뒤의 입력부터 다시 막힌다. Playwright의 `pressSequentially`는 composition 이벤트를 발생시키지 않으므로 **IME 동작은 이 하네스로 증명할 수 없다.** 도달 불가로 보고한다.
- **`trimWhitespace`는 DOM 값을 직접 쓰고 synthetic change 이벤트를 만든다** (`TextInput.tsx:248`). controlled 입력에서는 부모의 state가 아직 trim 전 값이면 React가 다시 덮어쓸 수 있다. 입력 값만이 아니라 스토리가 표시하는 state 텍스트도 같이 읽는다.
- `#storybook-root`로 한정하지 않고 `document.querySelector('span')`을 쓰면 Storybook의 숨은 wrapper를 집어 `"Name"` 같은 엉뚱한 텍스트를 읽는다.
