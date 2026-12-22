# Tooltip

타겟 요소에 마우스를 올리면 지정한 방향에 말풍선이 떠오르고, 마우스를 빼면 사라진다. 화면 밖으로 나갈 위치면 반대 방향으로 뒤집힌다.

## Sub-features

- `tt-hover-show` hover 시 popover가 나타난다.
- `tt-hover-hide` 마우스를 빼면 popover가 사라진다.
- `tt-direction` 8방향 배치가 각각 다른 좌표를 만든다.
- `tt-gap` `gap`만큼 타겟과 간격이 생긴다.
- `tt-autoflip` 뷰포트를 벗어나면 반대 방향으로 뒤집힌다.
- `tt-node-popover` `popover`가 문자열이 아니라 ReactNode라서 제목과 본문이 있는 카드도 그대로 들어간다.

## How to get to it (user POV)

- `components-tooltip--direction` (스토리 이름 `방향별 배치`) 3×3 그리드에 `팝오버 테스트` 타겟 8개, 각각 다른 `direction`.
- `components-tooltip--rich` (스토리 이름 `리치 툴팁`) 타겟 하나, `자동 저장 켜짐`. `direction="bottom-center"`, `gap={8}`. rich tooltip은 **여기에만** 있다.

그리드 순서(= `#storybook-root > div > span:nth-child(n)`): 1 `top-left`, 2 `top-center`, 3 `top-right`, 4 `left`, (5는 빈 `<span/>`), 6 `right`, 7 `bottom-left`, 8 `bottom-center`, 9 `bottom-right`. 이 순서와 5번의 빈 span은 2026-12에도 그대로다(확인됨: 1·2·3·4·6·7·8·9가 모두 `팝오버 테스트`, 5만 `{ empty: true, text: "" }`).

popover는 Material Design 3 스킨을 입고 있다. `Tooltip`은 `className`도 `style`도 rest spread도 받지 않아서, 스토리가 직접 만든 노드를 `popover`로 넘기는 것이 유일한 방법이다. 규칙은 `src/stories/material/tooltip.css`에 있다.

- **그리드 여덟 칸 전부** `<span class="md-tooltip">방향이름</span>` — plain tooltip. inverse-surface 배경(`rgb(50, 47, 53)`), 글자색 `rgb(245, 239, 247)`, 모서리 4px, 패딩 `4px 8px`. 6번 popover의 `textContent`도 `right` 하나다.
  한때 6번만 rich였다. 312px짜리 카드가 나머지 일곱의 세 배 너비라 3×3 비교가 성립하지 않았고, 이 문서도 6번 전용 예외를 하나 들고 있었다. 둘 다 없앴다 — 여덟 칸이 같아야 배치를 비교할 수 있다.
- rich tooltip은 `components-tooltip--rich`에 따로 있다: `<span class="md-tooltip md-tooltip--rich">` 안에 `<span class="md-tooltip__title">자동 저장</span>` + 본문. popover의 `textContent`는 `자동 저장마지막 저장 오후 2:14. 편집을 멈추면 30초 뒤에 자동으로 다시 저장됩니다.`다.

## Driving it with Playwright MCP

Preconditions:

- doctor가 healthy.
- 케이스마다 story iframe으로 새로 navigate.

- **hover로 표시.** `browser_navigate` → `http://localhost:6007/iframe.html?id=components-tooltip--direction&viewMode=story`, `browser_hover` target `#storybook-root > div > span:nth-child(1)`.
- **표시 증거 읽기.** `browser_evaluate`로 `() => [...document.body.children].map(c => c.tagName + '#' + (c.id || '') + ' :: ' + (c.textContent || '').slice(0, 40))`. 확인된 결과: 목록 끝에 `"SPAN# :: top-left"`가 추가된다 — popover가 `document.body`의 직계 자식으로 붙는다.
- **위치 확인.** `browser_evaluate`로 `() => { const t = document.querySelector('#storybook-root > div > span:nth-child(1)').getBoundingClientRect(); const p = [...document.body.children].at(-1).getBoundingClientRect(); return { target: [t.left, t.top], popover: [p.left, p.top] }; }`. `top-left`면 popover의 right가 타겟 left보다 작고, top이 타겟 top보다 작아야 한다.
- **hover 해제.** `browser_hover` target `body`. body의 마지막 자식에서 popover span이 사라진다.
- **다른 방향.** `nth-child(6)`(`right`), `nth-child(8)`(`bottom-center`)에 같은 절차를 반복하고 좌표 관계가 방향에 맞는지 확인한다. 1400×1000 뷰포트에서 확인된 결과: `top-left` → target `[530, 450, 641, 481]`, popover `[471, 426, 530, 450]` (popover.right == target.left, popover.bottom == target.top). `right` → target `[759, 485, 870, 516]`, popover `[870, 488, 913, 512]` (popover.left == target.right, 너비 43px, 세로 중심 차 0.5px). `bottom-center` → target `[645, 520, 755, 551]`, popover `[623, 551, 777, 575]` (popover.top == target.bottom, 가로 중앙 정렬). `right`의 popover는 2026-12에 plain으로 되돌아오면서 312px → 43px가 됐다.
- **Material 스킨 확인.** popover가 떠 있는 상태에서 `browser_evaluate`로 `() => { const tip = [...document.body.children].at(-1).querySelector('.md-tooltip'); const cs = getComputedStyle(tip); return { className: tip.className, bg: cs.backgroundColor, color: cs.color, radius: cs.borderRadius, padding: cs.padding }; }`. 확인된 결과: 그리드 어느 칸이든 `{ className: "md-tooltip", bg: "rgb(50, 47, 53)", color: "rgb(245, 239, 247)", radius: "4px", padding: "4px 8px" }` (1·6·8번에서 확인). rich 값은 `components-tooltip--rich`에서 읽는다 — 2026-12 재측정: `{ className: "md-tooltip md-tooltip--rich", bg: "rgb(243, 237, 247)", color: "rgb(73, 69, 79)", radius: "12px", padding: "12px 16px", maxWidth: "312px" }`, 제목은 `{ fontSize: "16px", color: "rgb(29, 27, 32)" }`. 같은 스토리에서 target `[635, 490, 765, 511]`, popover `[544, 519, 856, 611]` — `popover.top - target.bottom = 8`로 `gap={8}`이 그대로 나오고 가로 중심이 맞는다.
- **hover 해제 뒤.** `browser_hover` target `body` 다음 `browser_evaluate`로 `() => document.querySelectorAll('.md-tooltip').length`. 확인된 결과: `0`. popover는 닫힐 때 unmount 되므로 퇴장 애니메이션은 없고, 있는지 찾지도 않는다.
- **axe.** `page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js' })` 뒤 `axe.run(document, { resultTypes: ['violations'] })`. 확인된 결과: `landmark-one-main` / `page-has-heading-one` / `region`만, 전부 `moderate`. `critical`은 없다.
- **Proof.** popover가 떠 있는 상태로 `browser_take_screenshot` filename `.verify/evidence/tooltip-<direction>.png` + 위 좌표 evaluate 결과.

## Gotchas

- **popover에 role도 `aria-*`도 없다.** 그냥 `<span>`이다 (`src/Tooltip/Tooltip.tsx:38`). `getByRole('tooltip')`은 절대 맞지 않는다. 텍스트나 `document.body`의 마지막 자식으로 찾는다.
- **popover는 `#storybook-root` 밖, `document.body` 직계다.** `usePortal`은 `rootId`를 받을 수 있지만 `Tooltip`은 넘기지 않으므로 `document.body` fallback을 탄다 (`src/hooks/usePortal.tsx:102-111`, `Tooltip.tsx:25-34`). 스토리 meta의 `targetId: 'storybook-root'` args는 `TooltipProps`에만 있고 구현이 **사용하지 않는다** — 그 값을 근거로 DOM 위치를 추론하지 않는다.
- **popover는 열린 직후 한 틱 뒤에 나타난다.** portal root가 `useEffect`에서 해석되고(`usePortal.tsx:115-118`), `Tooltip.tsx:47`이 `rootDom && visible`일 때만 portal을 그린다. hover 직후 동기적으로 body를 읽으면 아직 없을 수 있다.
- **hover는 타겟 `<span>`에 걸려 있다.** 안쪽 테두리 박스가 아니라 그 바깥 span이 `onMouseEnter`를 받는다. 자식 div를 hover해도 버블링으로 동작하지만, 선택자는 span 기준으로 쓴다.
- **autoFlip은 popover가 렌더된 뒤 측정해서 뒤집는다.** 좌표를 읽기 전에 popover가 body에 나타난 것을 먼저 확인한다. 나타난 뒤에는 `0,0`을 읽을 일이 없다 — 위치 계산이 떠 있는 요소 자체에 걸려 있어서 요소가 생기는 commit에서 paint 전에 돈다.
  2026-12 이전에는 effect가 `[visible, ...]`에 걸려 있었다. `visible`을 처음부터 true로 두고 mount 하면 (portal root가 effect에서 해석되는 탓에) 첫 render에 떠 있는 요소가 없어 effect가 그냥 빠져나갔고, 다시 돌 계기가 없어 `top: 0px; left: 0px`에 영영 묶였다. `Tooltip`·`Select`·`Autocomplete`는 모두 `visible: open`을 넘겨 숨은 채 mount 했다가 보이므로 이 경로를 밟지 않았다. 고쳐졌으니 **mount하면서 바로 보이는 소비자 코드를 버그로 보고하지 않는다.**
- **8개 타겟이 모두 같은 텍스트(`팝오버 테스트`)를 쓴다.** 텍스트로 타겟을 고르면 안 되고 `nth-child` 인덱스로 고른다. popover는 방향 이름(`top-left` 등)을 텍스트로 가지므로 **popover는 텍스트로 식별할 수 있다.** 여덟 칸 모두 방향 이름 하나뿐이라 정확히 일치시켜도 된다.
- **`.md-tooltip`은 `pointer-events: none`이다.** 일부러다. `Tooltip`은 타겟의 `mouseleave`로 닫으므로 popover 위로 마우스를 옮기면 사라진다. popover를 hover 하거나 클릭하는 저니는 성립하지 않는다.
- **portal span과 `.md-tooltip`은 다른 요소다.** `document.body`의 마지막 자식은 `usePortal`이 만든 위치 지정용 `<span style="position:absolute">`이고, `.md-tooltip`은 그 **자식**이다. 좌표를 잴 때 어느 쪽을 쟀는지 분명히 한다. 둘의 `textContent`는 같다.
- **`gap`을 넘기는 스토리는 `rich` 하나뿐이다.** `방향별 배치`는 기본값 0으로 둔다 — 위의 `popover.left == target.right` 같은 정확한 등식이 몇 px의 여백보다 증거로 쓸모 있다. 그리드에서 gap을 보고 싶으면 아래처럼 `&args=gap:20`을 붙인다.
- **`gap`은 어느 방향으로든 타겟에서 밀어낸다.** `usePortal.tsx:69-88`이 주축(top/bottom 계열은 세로, left/right는 가로)에만 gap을 더하고, 가운데 정렬되는 축에는 손대지 않는다. 1400×1000 뷰포트에 `&args=gap:20`으로 확인됨: `top-center` `targetTop - popoverBottom = 20`, `bottom-center` `popoverTop - targetBottom = 20`, `left` `targetLeft - popoverRight = 20`, `right` `popoverLeft - targetRight = 20`. 네 모서리(`top-left`/`top-right`/`bottom-left`/`bottom-right`)는 두 축 모두 20. `left`/`right`는 세로 중심이 타겟 중심과 정확히 맞는다(중심 차 `0`).
  2026-12 이전에는 방향과 무관하게 `- gap`이라 bottom 계열 셋이 전부 `-20`(타겟을 20px 덮음)이었고, `left`/`right`는 가로 거리만 맞고 세로 중심이 gap만큼 위로 밀려 있었다(중심 차 `-20`). 고쳐졌으니 **더 이상 버그로 보고하지 않는다.**
- **메뉴의 4px는 이제 `.md-menu__surface`가 아니라 컴포넌트의 `gap: 4`가 만든다.** 예전에는 `margin-top: 4px`가 위 버그를 정확히 상쇄해서 메뉴 top이 앵커 bottom과 **딱 붙어 있었다**(측정값 `0`). gap 부호를 고치면 둘이 더해져 8px가 되므로 margin을 0으로 내렸다. 확인됨: Select `single`·`multiple`, Autocomplete `basic`·`items-mode`·`virtualized` 다섯 스토리 모두 `메뉴 top - 앵커 bottom = 4`, 너비 차 `0`.
- 뷰포트가 작으면 autoFlip이 끼어들어 기대한 방향과 다른 좌표가 나온다. 방향 검증 전에 `browser_resize`로 창을 충분히 키운다.
