#!/usr/bin/env node
/**
 * 서브패스 export가 번들 크기를 줄여 주는지 잰다.
 *
 * 재는 것은 하나다. 한 컴포넌트만 쓰는 앱이 배럴(`jy-headless`)로 가져올 때와
 * 서브패스(`jy-headless/Modal`)로 가져올 때 최종 번들에 들어가는 바이트가
 * 다른가. 다르지 않다면 서브패스는 매니페스트 복잡도만 더하는 것이고, 루트
 * 발행 하나로 줄여도 사용자가 잃는 것이 없다.
 *
 * 두 쪽은 같은 tarball을 쓴다. 매니페스트까지 다르게 하면 트리셰이킹이 아니라
 * 패키지 두 개를 비교하게 된다. 그래서 측정용 매니페스트에는 `.`과 `./Modal`이
 * 함께 들어 있고, 바뀌는 것은 앱 소스의 import 한 줄뿐이다.
 *
 * react만 넣은 baseline을 함께 재서, 두 숫자의 차이가 라이브러리 몫인지
 * react 몫에 묻히는지를 구분한다.
 *
 * 사용법: node verification/publish/bundle-size.mjs
 */

import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = process.cwd();
const WORK = path.join(os.tmpdir(), 'jy-headless-bundle-size');
const PKG = path.join(WORK, 'pkg');
const APP = path.join(WORK, 'app');

const run = (cmd, args, cwd) =>
	execFileSync(cmd, args, { cwd, stdio: 'pipe', encoding: 'utf8', shell: process.platform === 'win32' });

/** dist/를 그대로 담되 `.`과 `./Modal`을 함께 가진 측정용 tarball을 만든다. */
function packMeasurementTarball() {
	fs.rmSync(WORK, { recursive: true, force: true });
	fs.mkdirSync(PKG, { recursive: true });

	run('pnpm', ['run', 'build'], REPO);
	fs.cpSync(path.join(REPO, 'dist'), path.join(PKG, 'dist'), { recursive: true });
	fs.rmSync(path.join(PKG, 'dist', 'package.json'), { force: true });

	const root = JSON.parse(fs.readFileSync(path.join(REPO, 'package.json'), 'utf8'));
	fs.writeFileSync(
		path.join(PKG, 'package.json'),
		JSON.stringify(
			{
				name: root.name,
				version: root.version,
				type: 'module',
				sideEffects: false,
				module: './dist/index.js',
				types: './dist/index.d.ts',
				exports: {
					'.': { types: './dist/index.d.ts', import: './dist/index.js' },
					'./Modal': { types: './dist/Modal/Modal.d.ts', import: './dist/Modal/Modal.js' },
				},
				peerDependencies: root.peerDependencies,
				files: ['dist'],
			},
			null,
			2,
		),
	);

	const out = run('npm', ['pack', '--json'], PKG);
	return path.join(PKG, JSON.parse(out)[0].filename);
}

/** vite 앱 하나를 세운다. 쪽마다 바뀌는 것은 src/main.jsx 한 파일뿐이다. */
function setupApp(tarball) {
	fs.mkdirSync(path.join(APP, 'src'), { recursive: true });
	fs.writeFileSync(
		path.join(APP, 'package.json'),
		JSON.stringify({ name: 'bundle-probe', private: true, type: 'module', version: '0.0.0' }, null, 2),
	);
	fs.writeFileSync(
		path.join(APP, 'index.html'),
		'<!doctype html><html><body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>',
	);
	fs.writeFileSync(
		path.join(APP, 'vite.config.js'),
		"import react from '@vitejs/plugin-react';\nexport default { plugins: [react()], logLevel: 'error' };\n",
	);

	run('npm', ['install', '--silent', 'react@19', 'react-dom@19', 'vite@7', '@vitejs/plugin-react@5', tarball], APP);
}

const SOURCES = {
	baseline: `import { createRoot } from 'react-dom/client';
createRoot(document.getElementById('root')).render(<div>probe</div>);
`,
	barrel: `import { createRoot } from 'react-dom/client';
import { Modal } from 'jy-headless';
createRoot(document.getElementById('root')).render(<Modal><Modal.Title>probe</Modal.Title></Modal>);
`,
	subpath: `import { createRoot } from 'react-dom/client';
import { Modal } from 'jy-headless/Modal';
createRoot(document.getElementById('root')).render(<Modal><Modal.Title>probe</Modal.Title></Modal>);
`,
};

/** 한 쪽을 빌드하고 번들 JS의 raw/gzip 바이트를 돌려준다. */
function measure(side) {
	fs.writeFileSync(path.join(APP, 'src', 'main.jsx'), SOURCES[side]);
	fs.rmSync(path.join(APP, 'dist'), { recursive: true, force: true });
	run('npx', ['vite', 'build'], APP);

	const assets = path.join(APP, 'dist', 'assets');
	let raw = 0;
	let gzip = 0;
	for (const f of fs.readdirSync(assets).filter((f) => f.endsWith('.js'))) {
		const bytes = fs.readFileSync(path.join(assets, f));
		raw += bytes.length;
		gzip += gzipSync(bytes, { level: 9 }).length;
	}
	return { raw, gzip };
}

const tarball = packMeasurementTarball();
setupApp(tarball);

const results = {};
// 같은 쪽을 두 번 재서 바이트가 같은지 본다. 다르면 번들러가 결정적이지 않다는
// 뜻이고, 두 쪽의 차이를 트리셰이킹 몫으로 읽을 수 없다.
for (const side of ['baseline', 'barrel', 'subpath']) {
	const first = measure(side);
	const second = measure(side);
	if (first.raw !== second.raw) throw new Error(`${side}: 두 번의 빌드가 다르다 (${first.raw} vs ${second.raw})`);
	results[side] = first;
}

const { baseline, barrel, subpath } = results;
console.log('side      raw bytes   gzip bytes   라이브러리 몫(raw)');
for (const [side, r] of Object.entries(results)) {
	const share = side === 'baseline' ? '-' : String(r.raw - baseline.raw);
	console.log(`${side.padEnd(10)}${String(r.raw).padStart(9)}${String(r.gzip).padStart(13)}${share.padStart(20)}`);
}
console.log(`\nbarrel - subpath = ${barrel.raw - subpath.raw} bytes raw, ${barrel.gzip - subpath.gzip} bytes gzip`);
