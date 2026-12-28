# jy-headless

키보드 탐색과 포커스 처리, 입력값 검증을 지원하는 React 컴포넌트 라이브러리입니다. 기본 스타일이 없어 프로젝트에서 쓰는 CSS로 디자인을 입힐 수 있습니다.

[Storybook에서 체험하기](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com) · [npm](https://www.npmjs.com/package/jy-headless) · [릴리즈 노트](https://github.com/yCZwIqY/jy-headless/releases)

## 시작하기

React와 React DOM 18 또는 19를 사용하는 프로젝트에 설치하세요.

```bash
pnpm add jy-headless
```

### 과일 선택 메뉴 만들기

`Select`로 과일을 하나 고르는 메뉴를 만들어 보세요. 선택하기 전에는 안내 문구가 보이고, 항목을 고르면 선택한 과일 이름이 표시됩니다.

```tsx
import { useState } from 'react';
import { Select } from 'jy-headless';

export function FruitPicker() {
  const [fruit, setFruit] = useState<string | null>(null);

  return (
    <Select value={fruit} onChange={setFruit}>
      <Select.Trigger className="fruit-trigger" aria-label="과일">
        {fruit ?? '과일을 선택하세요'}
      </Select.Trigger>
      <Select.Options className="fruit-options">
        <Select.Option value="사과">사과</Select.Option>
        <Select.Option value="바나나">바나나</Select.Option>
        <Select.Option value="포도">포도</Select.Option>
      </Select.Options>
    </Select>
  );
}
```

Tab으로 메뉴에 포커스를 옮긴 뒤 방향키로 항목을 탐색하세요. Enter로 선택하거나 Esc로 목록을 닫을 수 있습니다.

### 스타일 적용하기

목록은 포털에 렌더링되므로 `Select.Options`에 클래스를 직접 지정하세요. 아래 CSS는 선택한 항목을 보라색 글씨로, 방향키로 이동 중인 항목을 연보라색 배경으로 구분합니다.

```css
.fruit-trigger,
.fruit-options {
  box-sizing: border-box;
  border: 1px solid #d6d9e3;
  border-radius: 10px;
  background: white;
  color: #222437;
}

.fruit-trigger {
  width: min(100%, 18rem);
  padding: 10px 14px;
  cursor: pointer;
}

.fruit-trigger:focus-visible {
  outline: 2px solid #6941d9;
  outline-offset: 2px;
}

.fruit-options {
  padding: 4px;
  box-shadow: 0 8px 24px #22243714;
}

.fruit-options [role="option"] {
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
}

.fruit-options [aria-selected="true"] {
  color: #5229bd;
  font-weight: 600;
}

.fruit-options [data-focused="true"],
.fruit-options [role="option"]:hover {
  background: #f3efff;
}
```

## 컴포넌트

이름을 클릭하면 Storybook에서 예제를 실행하고 코드를 확인할 수 있습니다.

| 컴포넌트 | 용도 | 예제 |
| --- | --- | --- |
| [TextInput](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-input-textinput--docs) | 글자 수와 입력 형식을 제한하거나 유효성을 검사합니다. | 닉네임, 비밀번호 검사 |
| [NumberInput](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-input-numberinput--docs) | 숫자의 최댓값을 제한하고 천 단위 구분자를 표시합니다. | 결제 금액, 주문 수량 |
| [BooleanInput](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-input-booleaninput--docs) | 체크박스나 스위치로 두 가지 상태를 전환합니다. | 약관 동의, 알림 설정 |
| [RadioGroup](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-radiogroup--docs) | 한눈에 보이는 선택지 중 하나를 고릅니다. | 요금제, 배송 방법 |
| [Select](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-select--docs) | 목록에서 하나 또는 여러 항목을 선택합니다. | 과일 선택, 여러 항목 선택 |
| [Autocomplete](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-autocomplete--docs) | 검색어에 맞는 항목을 보여 줍니다. 긴 목록은 가상화할 수 있습니다. | 과일 검색, 도시 검색 |
| [Tooltip](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-tooltip--docs) | 요소에 마우스를 올리면 보충 설명을 표시합니다. | 방향별 배치, 자동 저장 안내 |
| [Modal](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-modal--docs) | 화면을 덮고 사용자의 응답을 기다립니다. | 삭제 확인, 짧은 입력 |
| [Disclosure](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-disclosure--docs) | 버튼 하나로 영역 하나를 펴고 접습니다. | 자주 묻는 질문, 고급 설정 |
| [Tabs](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/components-tabs--docs) | 한 자리에 겹친 패널을 하나씩 보여 줍니다. | 계정 설정, 상세 정보 |

## 유틸리티 훅

기존 컴포넌트에 검색 지연, 실행 빈도 제한, 포털 배치 기능을 추가할 때 사용할 수 있습니다.

| 훅 | 언제 사용하나요? |
| --- | --- |
| [useDebounce](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/hooks-usedebounce--docs) | 사용자가 입력을 멈춘 뒤 마지막 검색어로 한 번만 검색할 때 |
| [useThrottle](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/hooks-usethrottle--docs) | 스크롤이나 클릭이 이어지는 동안 일정한 간격으로 화면을 갱신할 때 |
| [usePortal](https://6795bdd4b570ec0f79b87452-lcjkadaalx.chromatic.com/?path=/docs/hooks-useportal--docs) | 버튼을 기준으로 메뉴나 안내 문구의 위치와 간격을 정할 때 |

### 입력을 멈추면 검색하기

입력란에는 타이핑한 내용이 바로 표시됩니다. 300ms 안에 다시 입력하면 대기 시간이 초기화되고, 마지막 입력 후 300ms가 지나면 `onSearch`가 실행됩니다.

```tsx
import { useDebounce } from 'jy-headless';

type SearchBoxProps = {
  onSearch: (query: string) => void;
};

export function SearchBox({ onSearch }: SearchBoxProps) {
  const search = useDebounce(onSearch, 300);

  return (
    <label>
      검색어
      <input type="search" onChange={(event) => search(event.target.value)} />
    </label>
  );
}
```

## 개발 가이드

<details>
<summary>선택한 값과 검색어 관리하기</summary>

- **Select**는 단일 선택일 때 `string | null`을 사용합니다. 여러 항목을 선택하려면 `multiple`을 켜고 `value`에 문자열 배열을 전달하세요.
- **Autocomplete**는 선택한 항목을 `value`로, 입력 중인 검색어를 `inputValue`로 관리합니다. 검색어가 바뀔 때는 `onInputChange`가 호출됩니다.
- **Autocomplete.Options**에 항목을 직접 넣거나 `items`와 `renderItem`을 함께 전달하세요. 가상화할 때는 `itemHeight`를 실제 행 높이에 맞추세요.

</details>

<details>
<summary>입력값 검증과 숫자 처리</summary>

- **TextInput**의 `validator`가 `false`를 반환하면 `onChange`가 호출되지 않습니다. 오류 메시지를 반환하면 입력은 유지되고 `onValidate`로 메시지가 전달됩니다.
- `disallowPattern`에는 허용할 패턴을 지정합니다. 입력값을 줄이는 편집은 길이와 패턴 검사를 건너뜁니다.
- `trimWhitespace`는 현재 `leading` 또는 `trailing`을 지정해도 포커스가 사라질 때 양쪽 공백을 모두 제거합니다.
- **NumberInput**의 `event.target.value`는 문자열입니다. `useThousandsSeparator`를 켜면 구분자도 포함되므로 계산하기 전에 표시 형식을 확인하세요.

</details>

<details>
<summary>접근성과 키보드 조작</summary>

- `Select.Trigger`와 `Autocomplete.Input`, `RadioGroup`, `Tabs.List`에 `aria-label` 또는 `aria-labelledby`로 이름을 지정하세요. 이 넷은 내용으로 이름이 붙지 않습니다.
- 입력 오류가 있으면 `aria-invalid`를 설정하고 `aria-describedby`로 오류 메시지를 연결하세요.
- **BooleanInput** 스위치는 Tab으로 이동하고 스페이스바로 켜거나 끌 수 있습니다. 상태는 `event.target.checked`에서 읽습니다.
- **RadioGroup**과 **Tabs**는 목록 전체가 Tab 한 자리입니다. 안에서는 방향키로 움직이고, 어떤 방향키를 받는지는 `orientation`이 정합니다.
- **Tooltip**은 마우스를 올릴 때만 열립니다. 키보드 사용자도 확인해야 하는 필수 안내는 화면에 항상 표시하세요.

</details>

## 브라우저 지원 범위

React 18 또는 19가 도는 최신 브라우저를 대상으로 합니다. 이 라이브러리는 스타일을 들고
있지 않으므로, 아래 두 줄은 컴포넌트가 쓰는 플랫폼 기능과 그것이 없는 브라우저에서
무엇이 남는지를 말합니다. 둘 다 점진적 향상이라 기능이 사라지지는 않습니다.

| 플랫폼 기능 | 쓰는 곳 | 없는 브라우저에서 | 어디가 아직 없나 |
| --- | --- | --- | --- |
| `<dialog closedby>` | `Modal`의 `closedBy="any"` 바깥 클릭 | `Modal`이 포인터 좌표로 바깥인지 직접 판정합니다. 누른 지점과 뗀 지점이 모두 바깥일 때만 닫아서, 내용에서 시작한 드래그가 바깥에서 끝나도 선택이 살아남습니다 | Safari |
| 스크롤 컨테이너가 아닌 요소의 `overscroll-behavior` | 모달이 열린 동안 배경 스크롤 막기 | 모달 안에서 끝까지 굴리거나 backdrop 위에서 굴리면 뒤 페이지가 따라 움직입니다 | Safari |

`closedby` 폴백은 `'closedBy' in HTMLDialogElement.prototype`으로 켜고 끕니다. 런타임 탐지라
브라우저가 속성을 받는 순간 폴백이 스스로 빠지고, 이 문서를 고칠 필요도 없습니다. 속성이
있는 브라우저에서는 폴백이 아예 붙지 않아 네이티브 동작과 겹치지 않습니다.

배경 스크롤은 라이브러리가 아니라 소비자의 CSS가 막습니다. 예제가 쓰는 두 규칙은
`dialog:modal { overscroll-behavior: contain }`과
`dialog::backdrop { overflow: hidden; overscroll-behavior: contain }`입니다. `::backdrop`의
`overflow`를 바꾸는 쪽이 중요합니다. 기본값 `visible`이면 스크롤 컨테이너가 아니라서
`overscroll-behavior`가 아예 읽히지 않습니다. `html`이나 `body`에 `overflow: hidden`을 거는
방법은 쓰지 마세요. 스크롤바가 사라지면서 페이지가 가로로 흔들리고 스크롤 위치가 튑니다.

## 버저닝

[유의적 버전](https://semver.org/lang/ko/)을 따릅니다. 1.0.0부터는 major를 올릴 때만
쓰던 코드가 깨집니다. minor에서는 기능만 늘고, patch에서는 버그만 잡습니다. 깨지는
변경은 [CHANGELOG.md](CHANGELOG.md)에 적습니다.

고정 대상은 셋입니다.

- 패키지 루트(`jy-headless`)에서 export하는 이름과 그 props 타입.
- 컴포넌트가 내보내는 접근성 계약. `role`, `aria-*`, 키보드 조작, `data-focused`처럼
  문서에 적힌 선택자.
- `onChange` 계열 콜백이 넘기는 값의 모양.

반대로 이건 고정하지 않습니다. 예고 없이 바뀔 수 있습니다. 문서에 없는 DOM 구조와
class 이름, Storybook 예제 스킨의 CSS, `dist/` 안쪽 파일 경로입니다. `exports`에 있는 진입점은 `.` 하나이므로 서브패스
import는 지원 대상이 아닙니다.

컴포넌트 내부 Context는 공개 API가 아닙니다. 0.9.0에서 `useSelectContext`와
`useModalContext`를 루트 export에서 뺐고, 이후 컴포넌트의 Context 훅도 내보내지 않습니다.
Context를 열면 그 안에 담긴 내부 자료구조까지 함께 얼어붙어, 고치는 것이 옳은 것을 고칠 수
없게 됩니다. 바깥에서 필요한 동작이 생기면 Context 전체가 아니라 그 동작만 담은 훅을 새로
냅니다.

## 라이선스

MIT. 전문은 [LICENSE](LICENSE)에 있습니다.
