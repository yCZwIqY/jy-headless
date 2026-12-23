#!/usr/bin/env node
/**
 * `moduleResolution: node16`인 TypeScript 소비자가 이 패키지를 쓸 수 있는지 본다.
 *
 * 보는 것은 하나다. 발행될 tarball을 그대로 설치한 빈 프로젝트에서
 * `import { Modal } from 'jy-headless'`가 타입 검사를 통과하는가.
 * `dist/index.d.ts`가 확장자 없는 상대 경로를 쓰면 node16 ESM 해석이 그것을
 * 따라가지 못해 `TS2305 has no exported member`로 멈춘다.
 *
 * 소비자 쪽에서 재는 이유는 `tsc --noEmit`이 저장소 안에서는 이 결함을 못 보기
 * 때문이다. 저장소의 `moduleResolution`은 `node`라 확장자 없는 경로가 통한다.
 * 결함은 소비자의 해석 모드에서만 나타난다.
 *
 * 쓰는 import는 공개 표면을 가로지른다. 배럴 여섯 개를 모두 건드리도록 훅 하나,
 * 컴파운드 컴포넌트 하나, 단일 컴포넌트 둘을 고른다.
 *
 * 사용법: node verification/publish/node16-consumer.mjs
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = process.cwd();
const APP = path.join(os.tmpdir(), 'jy-headless-node16-consumer');

const run = (cmd, args, cwd) =>
	execFileSync(cmd, args, { cwd, stdio: 'pipe', encoding: 'utf8', shell: process.platform === 'win32' });

fs.rmSync(APP, { recursive: true, force: true });
fs.mkdirSync(path.join(APP, 'src'), { recursive: true });

run('pnpm', ['run', 'build'], REPO);
const packed = JSON.parse(run('npm', ['pack', '--json', '--pack-destination', APP], REPO));
const tarball = path.join(APP, packed[0].filename);

fs.writeFileSync(
	path.join(APP, 'package.json'),
	JSON.stringify({ name: 'node16-probe', private: true, version: '0.0.0', type: 'module' }, null, 2),
);
fs.writeFileSync(
	path.join(APP, 'tsconfig.json'),
	JSON.stringify(
		{
			compilerOptions: {
				module: 'node16',
				moduleResolution: 'node16',
				target: 'es2022',
				jsx: 'react-jsx',
				strict: true,
				noEmit: true,
				skipLibCheck: true,
			},
			include: ['src'],
		},
		null,
		2,
	),
);
fs.writeFileSync(
	path.join(APP, 'src', 'main.tsx'),
	`import { useRef, useState } from 'react';
import { Modal, Select, TextInput, usePortal } from 'jy-headless';

export function Probe() {
	const triggerRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const { render } = usePortal({ targetRef: triggerRef, visible: open });

	return (
		<div ref={triggerRef}>
			{render(<span>떠 있는 레이어</span>)}
			<Modal open={open} onClose={() => setOpen(false)}>
				<Modal.Title>삭제할까요?</Modal.Title>
				<TextInput maxLength={10} />
				<Select value={null} onChange={() => {}}>
					<Select.Trigger aria-label="과일">열기</Select.Trigger>
					<Select.Options>
						<Select.Option value="a">A</Select.Option>
					</Select.Options>
				</Select>
			</Modal>
		</div>
	);
}
`,
);

run('npm', ['install', '--silent', '--no-audit', '--no-fund', 'react@19', 'react-dom@19', '@types/react@19', '@types/react-dom@19', 'typescript@5', tarball], APP);

try {
	run('npx', ['tsc', '--noEmit', '-p', 'tsconfig.json'], APP);
} catch (err) {
	console.error(err.stdout ?? '');
	console.error(`node16 소비자가 타입 검사에 실패했다: ${APP}`);
	process.exit(1);
}

console.log(`node16 소비자 타입 검사 통과: ${APP}`);
