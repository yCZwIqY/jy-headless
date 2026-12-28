# 변경 이력

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.1.0/)를 따르고 버전은
[유의적 버전](https://semver.org/lang/ko/)을 따릅니다. 1.0.0부터 호환성을 깨는 변경은
major를 올릴 때만 일어납니다. 0.9.1까지는 minor에서도 깨졌습니다. semver가 어떤 표면을
덮는지는 [README의 버저닝](README.md#버저닝)에 적혀 있습니다.

## [Unreleased]

## [1.0.0] - 2026-12-28

여기 있는 API는 이제 semver로 지킵니다. 호환성을 깨는 변경은 2.0.0까지 일어나지
않습니다. 무엇을 지키고 무엇을 지키지 않는지는 [README의 버저닝](README.md#버저닝)에
적혀 있습니다.

1.0은 컴포넌트가 충분해서 붙이는 번호가 아니라 그 약속을 하겠다는 선언입니다. 그래서
`0.9.0` 전에 발행 파이프라인과 CI 게이트를 먼저 세웠고, API를 얼리기 전에 풀어야 했던
결정 셋을 `0.9.0`부터 `1.0.0`까지 차례로 닫았습니다. 내부 Context는 공개하지 않기로,
떠 있는 레이어의 mount 자리는 `Modal`이 정하는 것으로, `direction`과 `gap`은 호출자가
받는 것으로 정했습니다.

### Added

- `Select.Options`와 `Autocomplete.Options`의 `direction`과 `gap`. 목록이 트리거의 어느
  쪽에 서고 얼마나 떨어질지를 호출자가 정합니다. 기본값은 지금까지 하드코딩돼 있던
  `'bottom'`과 `4`라, 아무것도 주지 않으면 전과 똑같이 트리거 바로 아래에 붙습니다.
  `Tooltip`이 이미 받던 값과 같은 `Direction`이고, 두 컴포넌트가 같은 배치 모델을 씁니다.

## [0.9.1] - 2026-12-28

### Fixed

- `Modal` 안의 `Select`, `Autocomplete`, `Tooltip`이 떠 있는 레이어를 모달 뒤에 띄우던
  문제. `showModal()`로 연 `<dialog>`는 top layer에 올라가고 `document.body`에 mount된
  것은 그 위에 그려질 수 없어서, 목록이 DOM에 있고 크기도 있는데 보이지도 눌리지도
  않았습니다. `z-index`로는 막을 수 없는 종류입니다. 이제 `Modal`이 자기 dialog를 자손의
  mount 자리로 내려보냅니다. 호출자가 할 일은 없고, `usePortal`의 `rootId`를 직접 주면
  그쪽이 여전히 우선합니다.

  대가가 둘 있습니다. 브라우저가 `dialog`에 거는 기본값이 `overflow: auto`라 모달 밖으로
  나가는 목록은 잘리고 모달이 그만큼 스크롤됩니다. 벗어나 떠야 하면 `dialog`에
  `overflow: visible`을 주세요. 그리고 `autoFlip`은 뷰포트를 재지 모달을 재지 않아서,
  모달 아래쪽 끝을 피해 뒤집지는 않습니다.

## [0.9.0] - 2026-12-28

### Changed

- **호환성 깨짐.** `useSelectContext`와 `useModalContext`를 루트 export에서 뺐습니다. 내부
  Context를 공개 API로 두지 않기로 정했습니다. `Select`의 Context는 `optionRefs`라는 등록
  배열을 담고 있는데, `Tabs`와 `RadioGroup`은 그 모델 대신 keydown 시점에 DOM에서 순서를
  읽습니다. 사본이 DOM과 어긋나는 때가 있어서입니다. `Select`도 같은 길을 갈 수 있고, 그
  Context가 공개 API면 그 수정이 호환성을 깨는 변경이 됩니다. `Modal` 쪽은 담긴 넷 중
  셋이 `Modal.Title`의 전용 프로토콜이고 남는 `requestClose`는 `Modal.Close`가 합니다.
  바깥에서 쓸 일이 생기면 Context 전체가 아니라 필요한 것만 담은 훅을 새로 냅니다.
- 발행 경로가 루트 하나로 줄었습니다. `dist/`에서 발행하던 경로와 `setupPackage.mjs`가
  빠지고, 발행되는 매니페스트에 `type: module`, `peerDependencies`, `sideEffects: false`가
  모두 들어갑니다. 발행될 tarball을 `publint`와 `arethetypeswrong`에 걸어 이 부류가
  재발하지 않게 합니다 ([#14](https://github.com/yCZwIqY/jy-headless/pull/14),
  [#15](https://github.com/yCZwIqY/jy-headless/pull/15)).
- 테스트와 타입 검사가 머지와 발행을 막습니다. 태그를 밀어도 검사가 빨간색이면 npm에
  올라가지 않습니다 ([#13](https://github.com/yCZwIqY/jy-headless/pull/13)).
- 모든 공개 컴포넌트가 서버 렌더와 hydration 검사를 받습니다. `window`가 없는 Node
  환경에서 `renderToString`이 끝나야 하고, 그 마크업을 hydrate할 때 불일치 경고가 없어야
  머지됩니다 ([#20](https://github.com/yCZwIqY/jy-headless/pull/20)).

### Added

- `Tabs`. 한 자리에 겹친 패널을 하나씩 보여 줍니다. 목록 전체가 Tab 한 자리이고 안에서는
  방향키로 움직입니다. `activationMode="manual"`을 주면 방향키는 포커스만 옮기고 Enter나
  Space가 패널을 바꿉니다. 선택된 패널 하나만 mount되므로 패널 안의 입력 상태는 탭을
  옮기면 사라집니다 ([#21](https://github.com/yCZwIqY/jy-headless/pull/21)).
- `Disclosure`. 버튼 하나로 영역 하나를 펴고 접습니다. 패널은 접혀도 mount된 채 `hidden`만
  붙으므로 패널 안의 입력값이 접었다 펴도 남고, 접힌 동안에도 `aria-controls`가 가리키는
  영역이 살아 있습니다 ([#22](https://github.com/yCZwIqY/jy-headless/pull/22)).
- `RadioGroup`. 여러 선택지 중 하나를 고릅니다. 방향키가 포커스와 체크를 함께 옮기고,
  아무것도 고르지 않은 그룹에도 Tab으로 들어옵니다. `orientation` 기본값은 `vertical`이라
  세로 그룹은 ↑↓를 받습니다 ([#22](https://github.com/yCZwIqY/jy-headless/pull/22)).
- `Modal`. 네이티브 `<dialog>`를 `showModal()`로 엽니다. top layer 배치와 배경 inert,
  포커스 가둠, Esc 키, 닫은 뒤 포커스 복귀는 브라우저가 합니다. `Modal.Title`을 넣으면
  dialog에 `aria-labelledby`가 붙고, `closedBy`로 Esc·바깥 클릭·닫기 버튼 중 무엇으로
  닫을지 고릅니다.
- `Select.Options`와 `Autocomplete.Options`의 `autoFlip`. 목록이 트리거 아래에 다 들어가지
  않으면 위로 뒤집습니다. 기본값은 `true`이고, 열리는 방향에 맞춰 화살표나 애니메이션을
  직접 그린다면 끕니다.

### Fixed

- `usePortal`: 페이지가 스크롤된 상태에서 autoFlip이 화면 밖 여부를 잘못 읽어 뒤집히지
  않던 문제.
- `usePortal`: `rootId`가 containing block을 만드는 요소를 가리킬 때 떠 있는 레이어의
  좌표가 어긋나던 문제. `position: absolute`는 뷰포트가 아니라 containing block을 기준으로
  풀리므로, 그 경우에는 페이지 스크롤을 더하지 않습니다
  ([#19](https://github.com/yCZwIqY/jy-headless/pull/19)).
- `Modal`: 조건부로 넣은 `Modal.Title`이 사라진 뒤에도 dialog의 `aria-labelledby`가 없는
  id를 가리키던 문제.
- `moduleResolution: node16`인 TypeScript 소비자가 `dist/index.d.ts`의 확장자 없는 상대
  경로를 따라가지 못해 `TS2305 has no exported member`로 멈추던 문제
  ([#16](https://github.com/yCZwIqY/jy-headless/pull/16)).

## [0.6.0] - 2026-12-22

### Changed

- **호환성 깨짐.** props 타입을 판별 유니온으로 정리했습니다. 단일 선택 `Select`의 `value`는
  배열이 아니라 `string | null`이고 `onChange`는 값 하나를 받습니다. `BooleanInput`은
  체크박스에 스위치 prop을 넘기면 타입 에러가 납니다. 원래 아무 일도 하지 않던 조합이라
  런타임 동작은 그대로입니다.
- **호환성 깨짐.** `Tooltip`의 `targetId`와 `domNode`는 `rootId`로, `key`는 `portalKey`로
  이름이 바뀌었습니다. 셋 다 원래 효과가 없었으므로 동작은 달라지지 않습니다.
- **호환성 깨짐.** `Select`가 키 이벤트를 `document`가 아니라 트리거에서 받습니다. Select
  바깥에서 일어난 방향키는 더 이상 목록을 움직이지 않습니다. 트리거는
  `role="combobox"`에 `tabIndex` 0으로 탭 순서에 들어갑니다.
- Storybook을 8.5에서 11로 올리고 예제에 Material Design 3 스킨을 입혔습니다. 첫 화면에
  Introduction 페이지가 생겼습니다. 스토리 소스는 발행되는 선언에서 빠집니다.

### Added

- `Select` 키보드 조작. Enter·Space로 열고 닫기, ↓로 열며 첫 항목·↑로 열며 마지막 항목,
  ↑↓ 이동, Home·End로 양 끝, Enter 확정, Escape와 Tab으로 닫기.
- `Autocomplete`에서 Home·End로 목록 양 끝으로 이동.
- `BooleanInput` 스위치의 트랙과 thumb에 class를 붙이는 prop.

### Fixed

- 호출자가 넘긴 prop이 내부 동작을 덮어쓰던 문제. 호출자 핸들러는 이제 내부 동작 뒤에
  합성됩니다.
- `Autocomplete`: `items` 모드가 옵션을 하나도 렌더하지 않던 문제. children 모드가 키보드와
  a11y 모델에서 빠져 있던 문제. children 모드에서 고른 값을 지울 수 없고, 값을 고른 뒤
  ↓로 목록을 다시 열 수 없던 문제. `Option`이 호출자의 `onMouseEnter`·`onMouseDown`을
  버리던 문제.
- `Select`: 전역 키 입력을 삼키고 Enter로 선택할 수 없던 문제. 트리거가 `role="button"`인
  채 `aria-activedescendant`를 달던 문제.
- `TextInput`: 입력 가드가 값을 지우는 편집까지 막아 입력란이 얼어붙던 문제. `validator`가
  문자열을 돌려줬을 때 "유효함 + 에러 메시지"로 보고되던 문제.
- `BooleanInput`: `checkboxInput`을 쓰면 소비자가 넘긴 `style`이 사라지던 문제.
- `usePortal`: `visible`인 채로 mount한 레이어가 좌상단에 박히던 문제. `gap`이 bottom 계열
  방향에서 타겟을 덮던 문제.

## 0.6.0 이전

이 파일은 0.6.0까지만 거슬러 적습니다. 그 아래를 사용자 기준으로 묶어 적을 근거가
없습니다. `v0.4.1` 태그가 `main`의 조상이 아니라서 0.5.0 이전 이력이 지금의 기본 브랜치에
한 줄로 이어지지 않고, 당시 커밋 제목도 어떤 버전에 담겨 나갔는지를 말해 주지 않습니다.
추측해서 채우는 대신 비워 둡니다.

[릴리스 목록](https://github.com/yCZwIqY/jy-headless/releases)과 태그 사이의 `git log`가
남아 있는 전부입니다.

[Unreleased]: https://github.com/yCZwIqY/jy-headless/compare/v1.0.0...main
[1.0.0]: https://github.com/yCZwIqY/jy-headless/compare/v0.9.1...v1.0.0
[0.9.1]: https://github.com/yCZwIqY/jy-headless/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/yCZwIqY/jy-headless/compare/v0.6.0...v0.9.0
[0.6.0]: https://github.com/yCZwIqY/jy-headless/compare/v0.5.0...v0.6.0
