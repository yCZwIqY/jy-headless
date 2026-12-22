# Tooltip

타겟 요소에 마우스를 올리면 지정한 방향에 말풍선이 떠오르고, 마우스를 빼면 사라진다. 화면 밖으로 나갈 위치면 반대 방향으로 뒤집힌다.

## Sub-features

- `tt-hover-show` hover 시 popover가 나타난다.
- `tt-hover-hide` 마우스를 빼면 popover가 사라진다.
- `tt-direction` 8방향 배치가 각각 다른 좌표를 만든다.
- `tt-gap` `gap`만큼 타겟과 간격이 생긴다.
- `tt-autoflip` 뷰포트를 벗어나면 반대 방향으로 뒤집힌다.

## How to get to it (user POV)

- `components-tooltip--direction` (스토리 이름 `방향별 배치`) 3×3 그리드에 `팝오버 테스트` 타겟 8개, 각각 다른 `direction`.

그리드 순서(= `#storybook-root > div > span:nth-child(n)`): 1 `top-left`, 2 `top-center`, 3 `top-right`, 4 `left`, (5는 빈 `<span/>`), 6 `right`, 7 `bottom-left`, 8 `bottom-center`, 9 `bottom-right`.

## Driving it with Playwright MCP

Preconditions:

- doctor가 healthy.
- 케이스마다 story iframe으로 새로 navigate.

- **hover로 표시.** `browser_navigate` → `http://localhost:6007/iframe.html?id=components-tooltip--direction&viewMode=story`, `browser_hover` target `#storybook-root > div > span:nth-child(1)`.
- **표시 증거 읽기.** `browser_evaluate`로 `() => [...document.body.children].map(c => c.tagName + '#' + (c.id || '') + ' :: ' + (c.textContent || '').slice(0, 40))`. 확인된 결과: 목록 끝에 `"SPAN# :: top-left"`가 추가된다 — popover가 `document.body`의 직계 자식으로 붙는다.
- **위치 확인.** `browser_evaluate`로 `() => { const t = document.querySelector('#storybook-root > div > span:nth-child(1)').getBoundingClientRect(); const p = [...document.body.children].at(-1).getBoundingClientRect(); return { target: [t.left, t.top], popover: [p.left, p.top] }; }`. `top-left`면 popover의 right가 타겟 left보다 작고, top이 타겟 top보다 작아야 한다.
- **hover 해제.** `browser_hover` target `body`. body의 마지막 자식에서 popover span이 사라진다.
- **다른 방향.** `nth-child(6)`(`right`), `nth-child(8)`(`bottom-center`)에 같은 절차를 반복하고 좌표 관계가 방향에 맞는지 확인한다.
- **Proof.** popover가 떠 있는 상태로 `browser_take_screenshot` filename `.verify/evidence/tooltip-<direction>.png` + 위 좌표 evaluate 결과.

## Gotchas

- **popover에 role도 `aria-*`도 없다.** 그냥 `<span>`이다 (`src/Tooltip/Tooltip.tsx:38`). `getByRole('tooltip')`은 절대 맞지 않는다. 텍스트나 `document.body`의 마지막 자식으로 찾는다.
- **popover는 `#storybook-root` 밖, `document.body` 직계다.** `usePortal`은 `rootId`를 받을 수 있지만 `Tooltip`은 넘기지 않으므로 `document.body` fallback을 탄다 (`src/hooks/usePortal.tsx:83-92`, `Tooltip.tsx:25-34`). 스토리 meta의 `targetId: 'storybook-root'` args는 `TooltipProps`에만 있고 구현이 **사용하지 않는다** — 그 값을 근거로 DOM 위치를 추론하지 않는다.
- **popover는 열린 직후 한 틱 뒤에 나타난다.** portal root가 `useEffect`에서 해석되고(`usePortal.tsx:97-99`), `Tooltip.tsx:47`이 `rootDom && visible`일 때만 portal을 그린다. hover 직후 동기적으로 body를 읽으면 아직 없을 수 있다.
- **hover는 타겟 `<span>`에 걸려 있다.** 안쪽 테두리 박스가 아니라 그 바깥 span이 `onMouseEnter`를 받는다. 자식 div를 hover해도 버블링으로 동작하지만, 선택자는 span 기준으로 쓴다.
- **autoFlip은 popover가 렌더된 뒤 측정해서 뒤집는다.** 첫 레이아웃 패스에서 위치가 `0,0`일 수 있다. 좌표를 읽기 전에 popover가 body에 나타난 것을 먼저 확인한다.
- **8개 타겟이 모두 같은 텍스트(`팝오버 테스트`)를 쓴다.** 텍스트로 타겟을 고르면 안 되고 `nth-child` 인덱스로 고른다. popover는 방향 이름(`top-left` 등)을 텍스트로 가지므로 **popover는 텍스트로 식별할 수 있다.**
- 뷰포트가 작으면 autoFlip이 끼어들어 기대한 방향과 다른 좌표가 나온다. 방향 검증 전에 `browser_resize`로 창을 충분히 키운다.
