# 1.0으로 가는 길

1.0은 "컴포넌트가 충분하다"가 아니라 **"여기 있는 API는 semver로 지킨다"**는 선언이다.
그래서 이 계획은 컴포넌트를 늘리는 일보다 배포 파이프라인과 API 동결을 먼저 둔다.

**`1.0.0`이 나갔다.** 이 문서는 거기까지 가는 데 쓴 계획이고, 이제는 무엇을 어떤
순서로 왜 그렇게 했는지가 남은 기록이다. 다음 작업의 지시서로 읽을 것은 아니다.
1.0 이후의 변경은 `CHANGELOG.md`가 말한다.

## 무엇이 달라지나

지금 이 저장소는 테스트가 통과하지 않아도 npm에 패키지를 올릴 수 있고, 발행 경로가
둘인데 서로 다른 매니페스트를 만든다. 아래 여섯 PR이 그 둘을 닫고, API를 얼리기
전에 고쳐야 할 것을 고치고, 그다음에 컴포넌트를 더한다.

## 어디까지 왔나

P1부터 P8까지 전부 `main`에 있다. 이 절은 다음에 이 문서를 여는 사람이 계획을
읽기 전에 현황부터 잡으라고 둔다. 계획 본문은 아래 그대로 남겨 둔다.

| 단계 | 들어간 PR |
| --- | --- |
| P1 CI 게이트 | [#13](https://github.com/yCZwIqY/jy-headless/pull/13) |
| P2 발행 경로 통일 | [#14](https://github.com/yCZwIqY/jy-headless/pull/14), [#15](https://github.com/yCZwIqY/jy-headless/pull/15) |
| P3 LICENSE, CHANGELOG, 정책 | [#17](https://github.com/yCZwIqY/jy-headless/pull/17) |
| P4 usePortal 스크롤 가정 | [#19](https://github.com/yCZwIqY/jy-headless/pull/19) |
| P5 SSR 스모크 | [#20](https://github.com/yCZwIqY/jy-headless/pull/20) |
| P6 Tabs | [#21](https://github.com/yCZwIqY/jy-headless/pull/21) |
| P7 Disclosure, P8 RadioGroup | [#22](https://github.com/yCZwIqY/jy-headless/pull/22) |

계획에 없던 것이 하나 더 들어갔다. `moduleResolution: node16`인 TypeScript 소비자가
0.6.0을 아예 쓸 수 없던 문제다 ([#16](https://github.com/yCZwIqY/jy-headless/pull/16)).
이 릴리스의 실질적인 이유가 그것이다.

`0.9.0`과 `0.9.1`이 나갔고, 아래 "1.0을 올리기 전에 남는 결정"은 셋 다 풀렸다.
내부 Context는 공개하지 않기로, `rootId`는 결정이 아니라 버그로, `direction`과
`gap`은 props로 받는 것으로 닫혔다. 1.0을 막는 항목은 이제 없다.

## 착지 순서와 의존 관계

```
main
 ├─ P1  CI 게이트                      (독립)
 │   └─ P2  발행 경로 통일             (P1 필요: 게이트가 있어야 증명된다)
 ├─ P3  LICENSE · CHANGELOG · 정책     (독립)
 ├─ P4  usePortal 스크롤 가정          (독립)
 ├─ P5  SSR 스모크                     (독립)
 └─ P6  Tabs / P7 Disclosure / P8 RadioGroup   (P1 권장, 서로 독립)
```

P1, P3, P4, P5는 서로 파일이 겹치지 않아 동시에 열 수 있다. P2만 P1을 기다린다.

| PR | 건드리는 파일 |
| --- | --- |
| P1 | `.github/workflows/ci.yml`, `.github/workflows/publish.yml`, `docs/road-to-1.0.md` |
| P2 | `package.json`, `setupPackage.mjs`, `.github/workflows/publish.yml`, `.github/workflows/ci.yml` |
| P3 | `LICENSE`, `CHANGELOG.md`, `README.md` |
| P4 | `src/hooks/usePortal.tsx`, `verification/characterization/useportal.pin.test.tsx` |
| P5 | `verification/ssr/*`, `jest.config.cjs` |
| P6~P8 | `src/<Domain>/*`, `src/index.ts`, `src/stories/*`, `verification/characterization/*` |

P2와 P1이 `publish.yml`을 함께 건드리므로 한 소유자가 순서대로 맡는다.

---

## P1 — 테스트와 타입 검사가 머지와 발행을 막는다

**의존:** 없음

**무엇을 만드나.** PR과 main 푸시에서 `pnpm test`, `pnpm run typecheck`,
`pnpm run build`를 돌리는 워크플로를 추가한다. `publish.yml`은 태그를 받으면
같은 검사를 먼저 돌리고, 통과했을 때만 `npm publish`에 간다.

**보이는 결과.** PR 체크 목록에 `prose` 말고 `ci`가 함께 뜬다. 테스트를 하나
깨뜨린 PR은 머지 버튼이 막힌다. 태그를 밀어도 검사가 빨간색이면 발행되지 않는다.

**검증**
- [ ] 단위: 일부러 깨뜨린 테스트를 올린 PR에서 `ci`가 빨간색이 된다
- [ ] 실제 표면: 이 PR 자체의 체크 목록에 `ci`가 초록색으로 뜬다
- [ ] 성능: `n/a` — 워크플로 추가라 런타임 지표가 없다. 대신 CI 벽시계 시간을
      기록해 두고, 이후 PR에서 2분을 넘으면 캐시를 넣는다

---

## P2 — 발행 경로를 하나로 줄인다

**의존:** `[ ] P1`

**지금 무엇이 틀렸나.** `publish.yml`은 저장소 루트에서 `npm publish`를 하고,
`pnpm build-publish`는 `setupPackage.mjs`를 돌린 뒤 `dist/`에서 발행한다. 두
산출물이 다르다. `dist/` 쪽 매니페스트에는 `type: module`, `peerDependencies`,
`sideEffects`, `main`이 모두 없다. Node 22.7 이상은 모듈 문법을 감지해 ESM으로
다시 읽지만 경고가 남고, Node 20에서는 `SyntaxError`로 죽는다.

`setupPackage.mjs`는 `.js` 파일의 basename으로 exports 키를 만든다. 폴더가 달라도
이름이 같으면 조용히 덮어쓴다. 지금 `./index`는 여섯 번 넘게 덮어써지고 루트가
알파벳 순서 덕에 우연히 이긴다.

**무엇을 정해야 하나.** 루트 발행을 남기고 `setupPackage.mjs`와 `build-publish`를
지울지, 아니면 `dist/` 발행을 남기고 매니페스트를 고칠지. 묻지 말고 재어서 정한다.
루트 발행은 서브패스 import를 잃는다. 그 손해가 실재하는지는 트리셰이킹이
대신해 주는지로 결정된다. `sideEffects: false`와 `preserveModules`가 이미 있으므로,
한 컴포넌트만 import 하는 예제 앱을 번들해 번들 크기를 재면 답이 나온다.

**보이는 결과.** 발행 경로가 하나다. 그 경로가 만드는 매니페스트에
`type: module`, `peerDependencies`, `sideEffects: false`가 들어 있다.
`publint`와 `arethetypeswrong`이 CI에서 돌아 이 부류가 재발하지 않는다.

**검증**
- [ ] 단위: `publint`와 `attw`가 초록색
- [ ] 실제 표면: `npm pack`으로 만든 tarball을 빈 Vite 앱과 빈 Node 20 프로젝트에
      설치해 `import { Modal } from 'jy-headless'`가 양쪽에서 돈다
- [ ] 성능: 한 컴포넌트만 import 한 예제 앱의 번들 크기. 트렁크 기준을 먼저 재고,
      서브패스를 없앤 뒤 커지면 실패다

**정해진 것.** 루트 발행이 남고 `setupPackage.mjs`와 `build-publish`가 빠졌다.
서브패스가 버는 것이 없어서다. Modal 하나만 쓰는 vite 앱을 같은 tarball로 두 번
번들하면 `jy-headless`로 가져온 쪽과 `jy-headless/Modal`로 가져온 쪽의 결과물이
내용 해시까지 같다. 양쪽 다 224,061바이트(gzip 69,778)이고 react만 넣은 기준선
222,488바이트보다 1,573바이트(gzip 659) 크다. `sideEffects: false`와
`preserveModules`가 서브패스가 할 일을 이미 하고 있다. 재는 방법은
`verification/publish/bundle-size.mjs`에 있다.

---

## P3 — LICENSE, CHANGELOG, 그리고 지키겠다는 약속

**의존:** 없음

**무엇을 만드나.** `package.json`은 MIT라고 적는데 `LICENSE` 파일이 없다. 파일을
추가한다. `CHANGELOG.md`를 만들고 0.6.0까지를 거슬러 적는다. README에 두 가지를
적는다. 어떤 브라우저를 지원하는지, 그리고 semver를 어떻게 해석하는지.

브라우저 범위는 빈말이 아니다. `Modal`이 Safari용 light-dismiss 폴백을 들고 있는
이유가 `closedby` 미지원이고, `overscroll-behavior` 스크롤 containment도 Safari에서
점진적 향상으로만 동작한다. 지금 README에는 아무 말이 없다.

**보이는 결과.** npm 페이지에 라이선스가 뜬다. 사용자가 어떤 브라우저에서
무엇이 점진적 향상인지 읽을 수 있다.

**검증**
- [ ] 단위: `npm pack` tarball에 `LICENSE`가 들어 있다
- [ ] 실제 표면: README의 지원 범위 표가 `Modal`의 실제 폴백 조건과 일치한다
- [ ] 성능: `n/a` — 문서 변경

---

## P4 — usePortal의 스크롤 가정

**의존:** 없음

**지금 무엇이 틀렸나.** `usePopoverPosition`의 `setPosition`이 좌표에
`window.scrollY`와 `window.scrollX`를 더한다. 포털 루트가 문서에 붙어 있다고
가정하는 값이다. `rootId`로 `overflow` 컨테이너 안쪽에 mount 하면 그 컨테이너가
기준이라 이 보정이 틀린다.

`isOutOfViewport`의 같은 종류 버그는 이미 고쳤다. 이쪽은 남아 있고, 1.0 이후에는
고치는 것 자체가 breaking change다.

**보이는 결과.** `rootId`로 지정한 컨테이너 안에서도 떠 있는 레이어가 트리거를
따라간다.

**검증**
- [ ] 단위: `rootId`가 스크롤되는 컨테이너를 가리킬 때의 좌표를 고정하는 테스트.
      고치기 전에 빨간색이어야 한다
- [ ] 실제 표면: Storybook에서 `overflow: auto` 컨테이너 안의 Select를 열고,
      컨테이너를 스크롤한 뒤 목록이 트리거에 붙어 있는지 본다
- [ ] 성능: `n/a` — 좌표 계산 한 줄

---

## P5 — SSR 스모크

**의존:** 없음

**무엇을 만드나.** 모든 공개 컴포넌트를 `renderToString`으로 그리는 테스트 한 벌.
`usePortal`은 `typeof document`로 막혀 있고 `Modal`은 effect 안에서만 DOM을
만지므로 될 것 같지만, 증명된 적이 없다.

**보이는 결과.** 서버에서 그려도 예외가 나지 않고, 클라이언트에서 hydrate 할 때
경고가 없다.

**검증**
- [ ] 단위: `renderToString`이 모든 공개 컴포넌트에서 예외 없이 끝난다
- [ ] 실제 표면: hydration 불일치 경고가 `console.error`에 찍히지 않는다
- [ ] 성능: `n/a`

---

## P6~P8 — Tabs, Disclosure, RadioGroup

**의존:** `[ ] P1` 권장

1.0이 모든 컴포넌트를 요구하지는 않는다. 다만 이 셋은 요구 빈도가 높고 지금
구조(Context + 컴파운드)에서 싸게 나온다. 각각 자기 PR로 간다.

| PR | 컴포넌트 | 왜 이것인가 |
| --- | --- | --- |
| P6 | Tabs | 요구 빈도 최상위. roving tabindex라 직접 만들면 자주 틀린다 |
| P7 | Disclosure | `Select`의 열고 닫기 모델을 거의 그대로 쓴다 |
| P8 | RadioGroup | `BooleanInput`은 단일 토글뿐이라 그룹 선택이 비어 있다 |

DropdownMenu, Toast, Slider, Pagination은 1.x로 미룬다.

각 PR의 검증은 `AGENTS.md`의 컴포넌트 규칙을 따른다. 단위 테스트,
Storybook 스토리 네 개 이상, 그리고 `verify-jy-headless`로 실제 브라우저 구동.

---

## 1.0을 올리기 전에 남는 결정

- ~~`useSelectContext`가 export돼 있다.~~ **0.9.0에서 결정했다.** 내부 Context는
  공개 API가 아니다. `useSelectContext`와 `useModalContext`를 루트 export에서
  뺐고, 이후 컴포넌트의 Context 훅도 내보내지 않는다. `Select`의 Context가 담은
  `optionRefs`는 `Tabs`와 `RadioGroup`이 이미 버린 등록 배열 모델이라, 공개하면
  `Select`를 DOM 읽기로 옮기는 일이 호환성을 깨는 변경이 된다.
- ~~`Select.Options`와 `Autocomplete.Options`의 `direction`과 `gap`이 하드코딩이다.~~
  **둘 다 props로 받는다.** 기본값은 하드코딩돼 있던 `'bottom'`과 `4` 그대로다.
  호출자가 바꿀 수 있으므로 기본값이 누구의 레이아웃도 가두지 않고, 그래서 이
  기본값을 얼리는 일도 더는 되돌릴 수 없는 결정이 아니다.
- ~~`rootId`와 `portalKey`가 하드코딩이다.~~ **0.9.1에서 결정 항목이 아니라 버그로
  판명됐다.** 모달 안에서 연 드롭다운이 모달 뒤에 깔렸다. 원인은 top layer이고,
  답은 옵션을 노출하는 것이 아니라 `Modal`이 자기 dialog를 자손의 mount 자리로
  내려보내는 것이었다. 노출은 이제 흔한 경우에 필요 없고, 나중에 더해도 깨지지
  않는 추가로 남는다.
- P1~P5가 끝나면 `0.9.0`을 한 번 내보내 실사용 피드백을 받고 1.0으로 간다.
