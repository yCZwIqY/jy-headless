# NumberInput

숫자만 받는 입력 필드다. 최대값을 넘기면 최대값으로 깎이고, 옵션을 켜면 입력하는 동안 천단위 콤마가 붙는다. 사용자에게는 "문자를 쳐도 안 들어가고, 숫자를 치면 금액처럼 보인다"로 나타난다.

## Sub-features

- `ni-numeric` 숫자가 아닌 입력이 반영되지 않는다.
- `ni-separator` 입력하는 동안 천단위 콤마가 붙는다.
- `ni-max` 최대값을 넘기면 최대값으로 보정된다.
- `ni-max-separator` 보정과 콤마 포맷이 함께 동작한다.
- `ni-callback-value` 콜백이 받는 값과 화면 표시값의 관계가 옵션에 따라 달라진다.

## How to get to it (user POV)

- `components-input-numberinput--default` 기본 숫자 입력.
- `components-input-numberinput--with-thousands-separator` 금액 입력, `표시 값:` / `실제 값:` 두 줄.
- `components-input-numberinput--with-max-value` max 100.
- `components-input-numberinput--with-max-and-separator` max 1,000,000 + 콤마.
- `components-input-numberinput--price-input`, `--quantity-input`, `--calculator-style`, `--large-number-input`, `--phone-number-style` 복합 사용 예.

## Driving it with Playwright MCP

Preconditions:

- doctor가 healthy.
- 케이스마다 story iframe으로 새로 navigate.

- **천단위 콤마.** `browser_navigate` → `http://localhost:6007/iframe.html?id=components-input-numberinput--with-thousands-separator&viewMode=story`, `browser_type` target `#storybook-root input`, text `1234567`, `slowly: true`. 입력 값이 `1,234,567`이 된다.
- **표시값과 콜백값을 함께 읽는다.** `browser_evaluate`로 `() => { const r = document.querySelector('#storybook-root'); return { inputValue: r.querySelector('input').value, text: r.innerText }; }`. 확인된 결과 (2026-12-22): `{ inputValue: "1,234,567", text: "금액\n표시 값: 1,234,567\n실제 값: 1234567" }`. 입력 필드와 콜백이 같은 값을 보지만, 저장용 숫자는 스토리가 콤마를 지워 만든다는 것이 여기서 드러난다.
- **숫자 아닌 문자 거부.** `components-input-numberinput--default`로 navigate 하고 `12a3`을 친다. 입력 값은 `123`이 되고 `innerText`는 `"숫자\n입력된 값: 123"`이다 (2026-12-22 확인).
- **max 보정.** `components-input-numberinput--with-max-value`로 navigate 하고 `150`을 친다. 최종 입력 값은 `100`이고 `innerText`는 `"점수\n최대값: 100 (현재: 100)"`이다 (2026-12-22 확인). 한 글자씩 들어가므로 `1`, `15`까지는 그대로 통과하고 `150`이 되는 순간 깎인다.
- **Proof.** `browser_take_screenshot` filename `.verify/evidence/number-input-<case>.png` + 위 evaluate 결과.

## Gotchas

- **M3 outlined field는 진짜 `<label>`을 DOM에 넣는다.** 그래서 컨테이너에 대고 읽는 `innerText`에는 이제 라벨 줄이 **맨 앞에** 붙는다 (`"금액\n…"`, `"숫자\n…"`, `"점수\n…"`). 위 확인값은 모두 그 라벨을 포함한 값이다. `#storybook-root input`과 `#storybook-root span`으로 범위를 좁힌 읽기는 영향을 받지 않는다 — 2026-12-22에 다시 재어 그대로였다.
- **NumberInput은 TextInput 위에 얹혀 있다** (`src/Input/NumberInput.tsx:94`). TextInput의 가드(`maxLength`, `pattern`, `validator`)를 함께 넘기면 두 겹의 검사가 걸린다. 입력이 막혔을 때 어느 쪽이 막았는지 구분해서 보고한다.
- **`max`는 0을 최대값으로 인정하지 않는다.** `if (max && ...)` 이므로 `max={0}`은 무시된다.
- **콤마는 `Number(...).toLocaleString()`으로 붙는다.** 실행 환경 로케일이 바뀌면 구분자가 달라질 수 있다. 콤마를 문자 그대로 단정하기 전에 실제 값을 읽는다.
- **콜백이 받는 값은 synthetic 이벤트의 값이다.** `useThousandsSeparator`가 켜져 있으면 콤마가 **포함된 문자열**이, 꺼져 있으면 순수 숫자 문자열이 전달된다. "실제 값"을 증명하려면 스토리가 화면에 그린 두 줄을 모두 읽어야 한다.
- 소수점은 `isNaN` 검사만 통과하면 들어간다. `max` 보정과 콤마 포맷이 소수에 대해 어떻게 동작하는지는 스토리가 다루지 않는다 — 필요하면 도달 불가로 보고하고 여기에 추가한다.
