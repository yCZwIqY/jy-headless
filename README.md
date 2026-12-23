# jy-headless

키보드 탐색과 포커스 처리, 입력값 검증을 지원하는 React 컴포넌트 라이브러리입니다. 기본 스타일이 없어 프로젝트에서 쓰는 CSS로 디자인을 입힐 수 있습니다.

[Storybook에서 체험하기](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/) · [npm](https://www.npmjs.com/package/jy-headless) · [릴리즈 노트](https://github.com/yCZwIqY/jy-headless/releases)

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
| [TextInput](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/components-input-textinput--docs) | 글자 수와 입력 형식을 제한하거나 유효성을 검사합니다. | 닉네임, 비밀번호 검사 |
| [NumberInput](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/components-input-numberinput--docs) | 숫자의 최댓값을 제한하고 천 단위 구분자를 표시합니다. | 결제 금액, 주문 수량 |
| [BooleanInput](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/components-input-booleaninput--docs) | 체크박스나 스위치로 두 가지 상태를 전환합니다. | 약관 동의, 알림 설정 |
| [Select](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/components-select--docs) | 목록에서 하나 또는 여러 항목을 선택합니다. | 과일 선택, 여러 항목 선택 |
| [Autocomplete](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/components-autocomplete--docs) | 검색어에 맞는 항목을 보여 줍니다. 긴 목록은 가상화할 수 있습니다. | 과일 검색, 도시 검색 |
| [Tooltip](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/components-tooltip--docs) | 요소에 마우스를 올리면 보충 설명을 표시합니다. | 방향별 배치, 자동 저장 안내 |

## 유틸리티 훅

기존 컴포넌트에 검색 지연, 실행 빈도 제한, 포털 배치 기능을 추가할 때 사용할 수 있습니다.

| 훅 | 언제 사용하나요? |
| --- | --- |
| [useDebounce](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/hooks-usedebounce--docs) | 사용자가 입력을 멈춘 뒤 마지막 검색어로 한 번만 검색할 때 |
| [useThrottle](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/hooks-usethrottle--docs) | 스크롤이나 클릭이 이어지는 동안 일정한 간격으로 화면을 갱신할 때 |
| [usePortal](https://6795bdd4b570ec0f79b87452-njojqdtxfu.chromatic.com/?path=/docs/hooks-useportal--docs) | 버튼을 기준으로 메뉴나 안내 문구의 위치와 간격을 정할 때 |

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

- `Select.Trigger`와 `Autocomplete.Input`에 `aria-label` 또는 `aria-labelledby`로 이름을 지정하세요.
- 입력 오류가 있으면 `aria-invalid`를 설정하고 `aria-describedby`로 오류 메시지를 연결하세요.
- **BooleanInput** 스위치는 Tab으로 이동하고 스페이스바로 켜거나 끌 수 있습니다. 상태는 `event.target.checked`에서 읽습니다.
- **Tooltip**은 마우스를 올릴 때만 열립니다. 키보드 사용자도 확인해야 하는 필수 안내는 화면에 항상 표시하세요.

</details>

## 라이선스

MIT
