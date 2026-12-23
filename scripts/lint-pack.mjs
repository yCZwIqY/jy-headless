#!/usr/bin/env node
/**
 * 발행될 tarball 그대로를 publint와 attw에 건다.
 *
 * 루트 package.json이 곧 발행 매니페스트이므로, 여기서 보는 것과 npm에 올라가는
 * 것이 같다. `npm pack`을 매번 새로 떠서 거는 이유도 그것이다. 손으로 만든
 * 사본을 보면 `files`에서 빠진 파일을 못 잡는다.
 *
 * `internal-resolution-error`는 끈다. 끄는 이유와 켜야 하는 조건은 아래 IGNORED에
 * 적어 둔다.
 *
 * 사용법: pnpm run lint:pack
 */

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

/**
 * attw에서 꺼 둔 규칙.
 *
 * internal-resolution-error: `dist/index.d.ts`가 `export * from './hooks'`처럼
 * 확장자 없는 상대 경로를 쓴다. `moduleResolution: node16`인 TypeScript 소비자는
 * 이 선언을 따라가지 못하고 `TS2305 has no exported member`로 멈춘다. 고치려면
 * `src/`의 barrel 여섯 개에 `.js`를 붙이고 jest의 moduleNameMapper를 함께
 * 손봐야 해서 발행 경로 PR의 범위를 넘는다. 그 PR이 들어오면 이 줄을 지운다.
 */
const IGNORED = ['internal-resolution-error'];

// 이 패키지는 ESM 전용이다. strict 프로필은 CJS `require`가 ESM에 닿는 것을
// 결함으로 보지만, 여기서는 의도한 모양이다.
const PROFILE = 'esm-only';

// Windows에서 npm과 npx는 .cmd라 shell을 거쳐야 한다. Node 24는 shell 없이
// .cmd를 spawn 하면 EINVAL로 막는다. 인자는 전부 이 파일 안에서 만든 값이다.
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' });

const out = mkdtempSync(join(tmpdir(), 'jy-headless-pack-'));

try {
	run('npm', ['pack', '--pack-destination', out, '--silent']);
	const tarball = join(out, readdirSync(out).find((f) => f.endsWith('.tgz')));

	run('npx', ['publint', tarball]);
	// tarball이 --ignore-rules보다 앞에 와야 한다. 가변 인자라 뒤에 두면 규칙
	// 이름으로 먹는다.
	run('npx', ['attw', tarball, '--profile', PROFILE, '--ignore-rules', ...IGNORED]);
} finally {
	rmSync(out, { recursive: true, force: true });
}
