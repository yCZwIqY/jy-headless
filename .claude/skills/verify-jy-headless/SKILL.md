---
name: verify-jy-headless
description: Drive the real jy-headless components in Storybook (React headless UI library) with Playwright MCP and capture proof. Use when a change to src/Input, src/Select, src/Autocomplete, src/Tooltip, or src/hooks needs to be shown working in a browser, not just in Jest.
---

# Verify jy-headless

이 저장소는 배포용 앱이 없는 **React headless 컴포넌트 라이브러리**다. 사용자가 실제로 만지는 표면은 **Storybook**이고, 그것이 이 스킬이 구동하는 대상이다.
(부차 표면: `dist/` 번들 - `pnpm build`로만 검증, Jest - 현재 `src`에 테스트 파일 없음.)

검증 대상 기능 목록은 [`features/README.md`](./features/README.md)에 있다. 구동 전에 인덱스를 읽고, 해당 기능 파일을 레시피로 사용한다.

## Launch

검증용 Storybook은 **6007 포트**에서 띄운다. 6006은 사람이 쓰는 `pnpm storybook` 몫이므로 건드리지 않는다.

```bash
bash .claude/skills/verify-jy-headless/scripts/storybook-up.sh        # 기본 6007
bash .claude/skills/verify-jy-headless/scripts/storybook-up.sh 6008   # 포트 지정
```

스크립트가 하는 일:

- `pnpm exec storybook dev -p <port> --ci`를 백그라운드로 실행하고 로그를 `.verify/storybook.log`에 남긴다. (`--no-open`은 Storybook 11에서 제거됐다. `--ci`가 이미 브라우저를 막는다.)
- **ready 판정은 포트 열림이 아니라 `http://localhost:<port>/index.json`이 `"entries"`를 반환하는 시점이다.** Vite dev 서버는 포트를 먼저 열고 story 인덱스를 나중에 만든다. Storybook 11 + vite 8(rolldown) 기준 콜드 스타트는 캐시를 비워도 약 2초다 (측정값).
- 실행 PID를 `.verify/storybook.pid`, 실제로 포트를 점유한 PID를 `.verify/storybook.listen.pid`, 포트를 `.verify/storybook.port`에 기록한다. 이 세 파일이 "내가 띄운 인스턴스"의 신원이다.
- **포트 점유 탐지는 `netstat`의 bind 주소에 달려 있다.** Storybook 8은 `0.0.0.0`에, Storybook 11은 `127.0.0.1`에 바인딩한다. 세 스크립트 모두 양쪽을 매칭하고 `LISTENING` 행만 센다 — `TIME_WAIT` 행은 PID 열이 `0`이라 그대로 두면 엉뚱한 값을 집는다. **Storybook을 올릴 때 이 정규식을 같이 확인한다.** 빗나가면 "띄웠다"고 보고하면서 실제로는 남의 인스턴스를 때리고, teardown은 프로세스를 남긴다.
- 포트가 이미 사용 중이면 **죽이지 않고 거부한다.** 남의 Storybook을 덮어쓰는 것보다 다른 포트를 쓰는 게 낫다.
- **이 런이 이미 다른 포트를 들고 있으면 거부한다.** 예전에는 `.verify/storybook.pid`가 살아 있기만 하면 요청 포트와 비교하지 않고 `already started by this run`으로 exit 0 했다. `storybook-up.sh 6013`을 부른 쪽이 성공을 받고 실제로는 6007을 때리는 **거짓 성공**이다. 호출자가 요청한 포트만 성공으로 친다. 다른 포트를 쓰려면 먼저 `storybook-down.sh`.

### 선행 조건: node_modules가 성해야 한다

이 저장소의 `node_modules`는 **pnpm 심링크가 깨진 상태로 발견된 적이 있다** (Windows에서 디렉터리 심링크가 파일 심링크로 복원된 경우). 증상은 다음과 같다.

```
Error: Cannot find module '...\node_modules\storybook\bin\index.cjs'
Error: Cannot read package config \\?\...\@storybook\core\package.json: permission denied
```

진단과 복구:

```bash
node -e "console.log(require('fs').realpathSync('node_modules/storybook'))"   # EACCES면 심링크가 깨진 것
pnpm install --force                                                          # 약 20초, 심링크를 다시 만든다
```

`pnpm install --force`는 `core-js`, `esbuild`의 빌드 스크립트를 건너뛴다는 경고를 낸다. Storybook 구동에는 영향이 없다 (확인됨).

## Doctor

구동하기 전에, 그리고 뭔가 이상할 때마다 먼저 돌린다. 읽기 전용이다.

```bash
bash .claude/skills/verify-jy-headless/scripts/storybook-doctor.sh
```

확인하는 것:

1. `.verify/storybook.pid` 프로세스가 살아 있는가.
2. **지금 그 포트를 점유한 PID가 `.verify/storybook.listen.pid`와 같은가** — 즉 이 포트가 아직 내 것인가.
3. `index.json`이 `"v": 5`와 story 엔트리를 반환하는가.
4. canary story `components-input-textinput--with-max-length`가 인덱스에 있는가.
5. `index.json`의 서로 다른 `title` 수가 **title을 선언하는 파일 수**(`src/stories/*.stories.tsx` + `src/stories/*.mdx`)와 같은가 — **지금 이 워킹 트리를 서빙하고 있다는 증거**다. 파일을 추가했는데 이 수가 안 맞으면 서버가 다른 체크아웃을 보고 있거나 재시작이 필요한 것이다. `.mdx`를 세는 이유는 `src/stories/Introduction.mdx`처럼 스토리 없이 `<Meta title>` 하나만 선언하는 docs 페이지도 title을 하나 만들기 때문이다. 스토리 파일만 세면 그 페이지가 drift로 보인다.

하나라도 실패하면 non-zero로 끝난다. 실패한 인스턴스는 구동하지 말고 teardown 후 다시 띄운다.

## Drive

하네스는 **이 세션의 Playwright MCP 서버**다 (`mcp__playwright__browser_*`). 별도 설치가 필요 없다.

Storybook 매니저 UI(사이드바, 탭)를 거치지 말고 **story iframe을 직접 연다.** 매니저를 거치면 사이드바 트리 펼치기에 의존하게 되고 그건 불안정한 핸들이다.

```
http://localhost:6007/iframe.html?id=<story-id>&viewMode=story
```

story id는 지어내지 말고 인덱스에서 가져온다:

```bash
curl -s http://localhost:6007/index.json | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(Object.keys(JSON.parse(s).entries).join('\n')))"
```

### 선택자 규칙

- **스토리 DOM은 항상 `#storybook-root` 아래로 한정한다.** Storybook은 `sb-nopreview`, `sb-errordisplay` 같은 숨은 wrapper를 body에 미리 깔아둔다. `document.querySelector('span')` 같은 전역 질의는 그 쪽을 집어서 조용히 틀린 값을 읽는다 (실제로 카운터 대신 `"Name"`을 읽은 적이 있다).
- **portal 콘텐츠는 `#storybook-root` 밖, `document.body`의 직계 자식이다.** `Select.Options`, `Autocomplete.Options`, `Tooltip` popover가 모두 여기 해당한다. 트리거/입력란은 `#storybook-root` 안에서, 떠 있는 내용은 body에서 찾는다.
  `usePortal`은 `rootId`를 받으면 그 id의 요소에 mount 하고, 없거나 못 찾으면 `document.body`로 떨어진다 (`src/hooks/usePortal.tsx:83-92`). **현재 Select·Autocomplete·Tooltip 중 `rootId`를 넘기는 곳은 없으므로 전부 body다.** 어느 컴포넌트든 `rootId`를 넘기기 시작하면 이 규칙을 다시 확인한다.
  portal root는 `useEffect`에서 해석된다 (`usePortal.tsx:97-99`). 첫 렌더에서는 `rootDom`이 null이라 **열림 직후 한 틱 뒤에 portal이 나타난다.** 좌표나 내용을 읽기 전에 요소가 body에 나타난 것을 먼저 확인한다.
- 안정적인 핸들 우선순위: ARIA role/name (`role="combobox"`, `role="option"`, `role="switch"`, `role="button"`) → `#storybook-root` 기준 구조 선택자 → 좌표(쓰지 않는다).
- **입력은 한 글자씩 보낸다.** `slowly: true` (= `pressSequentially`). 이 라이브러리의 가드는 전부 `onChange` 안에 있어서(`src/Input/TextInput.tsx:207`), 값을 한 번에 채우면 한 번의 change 이벤트만 발생해 글자 단위 가드가 실제로 어떻게 동작하는지 증명하지 못한다.

### 상태 읽기

`browser_evaluate`로 DOM 상태를 직접 읽는다. React 내부 상태나 story의 setter를 건드리지 않는다.

```js
() => { const root = document.querySelector('#storybook-root');
        const i = root.querySelector('input');
        return { value: i.value, counter: root.querySelector('span').textContent }; }
```

## Evidence

증거는 `.verify/evidence/`에 모은다. **이 디렉터리는 teardown에서 살아남는다.**

증명 기준:

- **실제 사용자 경로로 구동한다.** 라벨/옵션을 클릭하고 키보드로 타이핑한다. story의 `useState` setter를 호출하거나 `input.value`를 대입해서 상태를 만들지 않는다 (그건 컴포넌트의 가드를 통째로 건너뛴다).
- **행동과 결과를 같이 남긴다.** 최종 화면만으로는 부족하다. 최소한 (a) 무엇을 입력/클릭했는지, (b) 그 직후의 DOM 값/스크린샷 두 가지를 기록한다.
- **보이는 것 옆에 부수효과도 확인한다.** 이 라이브러리에서 부수효과는 "story의 콜백이 받은 값"이다. 대부분의 스토리가 그 값을 화면에 그려준다 (`즉시 반영:`, `실제 값:`, `10 / 10`). 입력 필드의 표시값과 콜백이 받은 값이 **다를 수 있다** (NumberInput의 콤마 포맷). 둘 다 읽는다.
- mock은 쓰지 않는다. 이 라이브러리에 외부 경계가 없다.

```
# 스크린샷 (파일 경로는 워크스페이스 루트 기준)
browser_take_screenshot  filename: .verify/evidence/<feature>-<case>.png
# DOM 상태는 browser_evaluate 결과를 그대로 보고에 인용한다
```

Playwright MCP는 `.playwright-mcp/`에 스냅샷과 콘솔 로그를 자동 저장한다. 그건 MCP 서버 소유이고 teardown 대상이 아니다. 남기고 싶은 게 있으면 `.verify/evidence/`로 복사한다.

## Cleanup

```bash
bash .claude/skills/verify-jy-headless/scripts/storybook-down.sh
```

- `.verify/`에 **기록된 PID만** 종료한다. 프로세스 이름으로 죽이지 않는다 — 6006의 사람 Storybook이나 다른 node 프로세스를 같이 죽이게 된다.
- **두 PID는 네임스페이스가 다르고 죽이는 방법도 다르다.** `storybook.listen.pid`는 netstat이 준 **네이티브 Windows PID**라 `taskkill //F //T`로만 죽는다 (MSYS `kill -0`은 이 PID를 보지 못해서 "없는 프로세스"로 판단해 버린다 — 실제로 이것 때문에 첫 teardown이 프로세스를 남겼다). `storybook.pid`는 `$!`가 준 **MSYS 잡 PID**라 MSYS `kill`로 죽인다. 둘을 바꿔 쓰면 안 된다 — MSYS PID를 `taskkill`에 넘기면 같은 번호의 **무관한 Windows 프로세스**를 죽이게 된다.
- 포트가 실제로 비워진 것을 확인한 뒤에만 런타임 파일(`storybook.pid`, `storybook.listen.pid`, `storybook.port`, `storybook.log`)을 지운다. 포트가 아직 잡혀 있으면 상태 파일을 **남긴 채** 경고하고 exit 1 한다. 그래야 다시 실행해서 마저 정리할 수 있다.
- **`.verify/evidence/`는 건드리지 않는다.**
- Playwright 브라우저는 `browser_close`로 따로 닫는다.
- 정리 후 `git status`는 검증 전과 같아야 한다. `.verify/`는 `.gitignore`에 있다. **이 스킬 자체(`.claude/skills/`)는 이제 git에 추적된다** — 예전에는 `.gitignore`의 맨몸 `skills` 패턴이 어느 깊이의 skills든 잡아서 통째로 안 보였다. `/skills`로 좁혔으니(`b8c9b37`) 스킬을 고치면 diff에 나타나고, 나타나야 맞다.
- 실패한 시도 뒤에도 반드시 돌린다. 안 그러면 6007이 점유된 채 남아 다음 `storybook-up.sh`가 거부된다.

## Helpers

| 스크립트 | 호출 |
| --- | --- |
| Storybook 기동 + ready 대기 | `bash .claude/skills/verify-jy-headless/scripts/storybook-up.sh [port]` |
| 읽기 전용 상태 점검 | `bash .claude/skills/verify-jy-headless/scripts/storybook-doctor.sh` |
| 전 스토리 렌더 스모크 | `browser_run_code_unsafe`에 `filename: .claude/skills/verify-jy-headless/scripts/story-smoke.mjs` |
| 이 런이 띄운 것만 종료 | `bash .claude/skills/verify-jy-headless/scripts/storybook-down.sh` |

`story-smoke.mjs`는 `index.json`의 **모든** 엔트리를 순회하며 렌더 여부와 콘솔 에러를 모아 `{rendered, broken}`을 돌려준다. 의존성이나 Storybook 버전을 건드린 뒤의 동등성 확인용이다. 포트는 파일 안에 6007로 고정돼 있다. **docs 엔트리는 `#storybook-docs`에, story 엔트리는 `#storybook-root`에 렌더된다** — 한쪽만 보면 docs 엔트리가 통째로 거짓 실패한다. 현재 docs 엔트리는 7개다. 컴포넌트 autodocs 6개와 `Introduction` 1개.

`Introduction`은 여섯 CSF 파일을 전부 import 해서 스토리를 직접 박아 넣는다. 그래서 스토리 파일 하나가 깨지면 그 컴포넌트의 docs뿐 아니라 `Introduction`도 같이 깨진다. 반대로 **스모크가 green이어도 박힌 자리가 비어 있을 수 있다** — 그 체크는 [`features/README.md`](./features/README.md)의 "Features 아닌 표면"에 있다.

세 스크립트 모두 Git Bash(Windows) 기준으로 작성되고 검증되었다. `git rev-parse --show-toplevel`로 저장소 루트를 찾으므로 어느 디렉터리에서 호출해도 된다.

## Isolation

- 포트를 바꾸면 인스턴스를 나란히 띄울 수 있다. 단 **Vite 의존성 캐시(`node_modules/.cache/storybook`)는 공유된다.** 두 인스턴스가 동시에 cold start 하면 서로의 pre-bundle을 재최적화하며 싸운다. 두 번째 인스턴스는 첫 번째가 ready가 된 뒤에 띄운다.
- 영속 상태(DB, 데이터 디렉터리, 인증)가 없다. 스토리 상태는 전부 컴포넌트 내부 state라 **story를 다시 navigate 하는 것이 곧 리셋**이다. 케이스마다 새로 navigate 한다.
- 한 포트에 두 개의 검증 런을 겹쳐 돌리지 않는다. `storybook-up.sh`가 이미 거부하도록 되어 있다.
