#!/usr/bin/env node
/**
 * 커밋 메시지, PR 본문, 소스 주석이 사람이 읽을 글인지 검사한다.
 *
 * 막으려는 것은 하나다. 글이 "변경을 설명하는 문서"가 아니라 "작업자가 자기
 * 세션을 보고하는 로그"가 되는 것. 실행한 명령과 종료 코드, 통과한 테스트 수,
 * 시도했다가 되돌린 과정은 작성자에게는 중요하지만 반 년 뒤 `git log`를 읽는
 * 사람에게는 잡음이다. 테스트가 통과했는지는 CI가 말한다.
 *
 * 사용법:
 *   node scripts/lint-prose.mjs --commit-msg <파일>   커밋 메시지 하나 (훅)
 *   node scripts/lint-prose.mjs --range <A>..<B>      구간의 모든 커밋 (CI)
 *   node scripts/lint-prose.mjs --pr-body <파일>      PR/MR 본문 (CI)
 *   node scripts/lint-prose.mjs --comments            src 아래 주석
 *   node scripts/lint-prose.mjs                       --comments와 같다
 *
 * 예외는 줄 단위로만 둔다. 이유와 만료일과 승인자가 모두 있어야 하고, 만료일이
 * 지나면 예외 자체가 실패한다. 형식은 아래 EXEMPTION 주석을 본다.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();

/* ------------------------------------------------------------------ 규칙 */

// 빌드·테스트 명령 이름. 아래 PASS와 한 줄에서 만나면 실행 로그로 본다.
const COMMAND =
  /\b(pnpm|npm|npx|yarn|bash)?\s*\.?\/?[\w./-]*\b(typecheck|build-storybook|build|jest|tsc|vitest|rollup|prettier|eslint|chromatic|storybook-doctor|story-smoke|axe)\b/i;

// 통과 신호. 숫자 0만 홀로 있는 경우까지 포함해야 "typecheck 0"이 잡힌다.
const PASS =
  /(exit(\s+code)?\s*[:=]?\s*0|\b0\s*$|통과|성공|passed|green|healthy|\b\d+\s*\/\s*\d+\b|✓)/i;

// 줄 머리에 붙는 보고 라벨.
const RECEIPT_LABEL = /^\s*[-*>]?\s*(검증|확인|Verification|Verified|Test results?)\s*[:：]/i;

// 작성자가 자기 작업 과정을 서술하는 표현.
const NARRATION = [
  /확인(했다|함|했음|했습니다|해\s?봤다|해\s?보았다)/,
  /검증(했다|함|했음|했습니다)/,
  /(돌려|실행해|테스트해)\s?(봤다|보았다|보니)/,
  /직접\s?(돌렸다|실행했다)/,
  /시도했다가/,
  /작업을\s?(완료|수행)했/,
  /다음과\s?같이\s?진행/,
  /\bI\s+(ran|verified|checked|tested|tried|confirmed|implemented)\b/i,
  /\b(all tests pass|as requested|let me know if|successfully (added|updated|fixed|implemented))\b/i,
];

// 주석 안의 변경 이력. 옛 코드가 무엇이었는지는 git blame이 안다.
const CHANGELOG = [
  /(옛\s?코드|예전에는|이전에는|원래는|기존에는|과거에는)/,
  /\b(previously|used to be|formerly)\b/i,
];

const EMOJI = /[\u2705\u274C\u26A0\u2757\u2B50\u{1F389}\u{1F525}\u{1F680}\u{1F916}\u{1F44D}\u{1F6A8}]/u;

const PLACEHOLDER = /(\.{2,}\s*생략|\b(TODO|FIXME|XXX|HACK)\b)/;

// 커밋 본문이 보고서가 되는 지점. 30줄을 넘기면 읽는 사람은 건너뛴다.
const MAX_BODY_LINES = 30;

/*
 * EXEMPTION
 * 커밋/PR 본문:  Prose-Lint-Ignore: <규칙> — <이유> (expires YYYY-MM-DD, <승인자>)
 * 소스 주석:     바로 윗줄에 // prose-lint-ignore <규칙> — <이유> (expires YYYY-MM-DD, <승인자>)
 */
const EXEMPTION =
  /prose-lint-ignore:?\s+([\w-]+)\s*[—-]\s*(.+?)\s*\(expires\s+(\d{4}-\d{2}-\d{2}),\s*([^)]+)\)/i;

/* ------------------------------------------------------------ 보고 자료형 */

const problems = [];

const report = (where, line, rule, message, instead) =>
  problems.push({ where, line, rule, message, instead });

/** 줄에 유효한 면제가 걸려 있으면 규칙 이름을 돌려준다. */
const exemptionOn = (text, rule, today) => {
  const m = EXEMPTION.exec(text);
  if (!m) return null;
  const [, named, , expires] = m;
  if (named !== rule && named !== '*') return null;
  return expires >= today ? rule : { expired: expires };
};

/* ------------------------------------------------------- 커밋 / PR 본문 */

/** 트레일러와 conventional-commits 푸터는 본문 검사에서 뺀다. */
const isTrailer = (line) =>
  /^[A-Z][A-Za-z-]+:\s/.test(line) || /^BREAKING[ -]CHANGE:/.test(line) || /^Co-[Aa]uthored-[Bb]y:/.test(line);

/**
 * @param text        검사할 글 전체
 * @param where       오류에 찍을 이름
 * @param hasSubject  첫 줄이 제목인가 (커밋은 그렇고, PR 본문은 아니다)
 * @param allowHeadings  마크다운 제목을 허용하는가 (PR 본문은 문서라 허용한다)
 * @param maxLines    본문 줄 수 상한. null이면 보지 않는다
 */
const lintMessage = (text, where, { hasSubject, allowHeadings, maxLines }) => {
  const today = new Date().toISOString().slice(0, 10);
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const exemptions = lines.filter((l) => EXEMPTION.test(l));

  const exempt = (rule) => {
    for (const l of exemptions) {
      const hit = exemptionOn(l, rule, today);
      if (hit && hit.expired) {
        report(where, 0, 'exemption-expired', `${rule} 면제가 ${hit.expired}에 만료됐다.`, '면제를 지우고 글을 고치거나, 승인자에게 새 만료일을 받는다.');
        return false;
      }
      if (hit) return true;
    }
    return false;
  };

  // 본문의 i번째 줄이 원문 몇 번째 줄인지. 제목이 있으면 한 줄 밀린다.
  const offset = hasSubject ? 2 : 1;
  const body = lines.slice(hasSubject ? 1 : 0).filter((l) => !isTrailer(l) && !EXEMPTION.test(l));
  const dense = body.filter((l) => l.trim() !== '');

  if (!allowHeadings) {
    body.forEach((raw, i) => {
      if (/^#{1,6}\s+\S/.test(raw) && !exempt('body-heading')) {
        report(
          where,
          i + offset,
          'body-heading',
          '커밋 본문에 마크다운 제목이 있다. 절을 나눈 보고서는 `git log`에서 읽히지 않는다.',
          '한두 문단의 평서문으로 쓴다. 절이 필요할 만큼 길면 커밋을 쪼갠다.',
        );
      }
    });
  }

  body.forEach((raw, i) => {
    const line = raw.trim();
    if (line === '') return;
    const no = i + offset;

    if (RECEIPT_LABEL.test(line) && !exempt('run-receipt')) {
      report(where, no, 'run-receipt', `실행 보고 줄이다: ${line.slice(0, 60)}`, '무엇이 달라졌는지만 쓴다. 통과 여부는 CI가 말한다.');
      return;
    }
    if (COMMAND.test(line) && PASS.test(line) && !exempt('run-receipt')) {
      report(where, no, 'run-receipt', `명령과 통과 신호가 한 줄에 있다: ${line.slice(0, 60)}`, '명령과 종료 코드를 지운다. 동작이 어떻게 달라졌는지는 측정값으로 쓴다.');
      return;
    }
    for (const re of NARRATION) {
      if (re.test(line) && !exempt('session-narration')) {
        report(where, no, 'session-narration', `작업 과정 서술이다: ${line.slice(0, 60)}`, '"무엇을 했는지"가 아니라 "코드가 지금 어떤지"를 쓴다.');
        return;
      }
    }
  });

  if (maxLines !== null && dense.length > maxLines && !exempt('body-too-long')) {
    report(
      where,
      offset,
      'body-too-long',
      `본문이 ${dense.length}줄이다 (상한 ${maxLines}줄).`,
      '읽는 사람이 알아야 할 것만 남기고 커밋을 쪼갠다.',
    );
  }
};

/* ------------------------------------------------------------- 소스 주석 */

const SOURCE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

const walk = (dir, out = []) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'node_modules' || entry.startsWith('.')) continue;
      walk(full, out);
    } else if (SOURCE_EXT.test(entry)) {
      out.push(full);
    }
  }
  return out;
};

/**
 * 주석 줄만 뽑는다.
 *
 * 토큰 단위 파싱은 하지 않는다. `//`가 문자열 안에 있는 경우는 URL이 거의
 * 전부라, 바로 앞 글자가 `:`면 건너뛰는 것으로 충분하다. 그래도 걸리는 줄은
 * prose-lint-ignore로 뺀다.
 */
const commentLines = (text) => {
  const out = [];
  let inBlock = false;
  text.replace(/\r\n/g, '\n').split('\n').forEach((raw, i) => {
    const no = i + 1;
    if (inBlock) {
      out.push([no, raw]);
      if (raw.includes('*/')) inBlock = false;
      return;
    }
    const block = raw.indexOf('/*');
    const lineIdx = raw.search(/(^|[^:\w])\/\//);
    if (block !== -1 && (lineIdx === -1 || block < lineIdx)) {
      out.push([no, raw.slice(block)]);
      if (!raw.includes('*/', block + 2)) inBlock = true;
      return;
    }
    if (lineIdx !== -1) out.push([no, raw.slice(lineIdx)]);
  });
  return out;
};

const lintComments = (roots) => {
  const today = new Date().toISOString().slice(0, 10);
  const files = roots.flatMap((r) => {
    try {
      return statSync(r).isDirectory() ? walk(r) : [r];
    } catch {
      return [];
    }
  });

  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    const all = text.replace(/\r\n/g, '\n').split('\n');
    const where = relative(ROOT, file).split(sep).join('/');

    for (const [no, comment] of commentLines(text)) {
      const prev = all[no - 2] ?? '';
      const exempt = (rule) => {
        const hit = exemptionOn(prev, rule, today) ?? exemptionOn(comment, rule, today);
        if (hit && hit.expired) {
          report(where, no, 'exemption-expired', `${rule} 면제가 ${hit.expired}에 만료됐다.`, '면제를 지우고 주석을 고친다.');
          return true;
        }
        return Boolean(hit);
      };

      if (EMOJI.test(comment) && !exempt('comment-emoji')) {
        report(where, no, 'comment-emoji', '주석의 이모지는 작업 완료 표시다.', '이모지를 지우고 그 주석이 설명하는 규칙을 한 문장으로 쓴다.');
      }
      if (PLACEHOLDER.test(comment) && !exempt('comment-placeholder')) {
        report(where, no, 'comment-placeholder', `남겨진 자리 표시다: ${comment.trim().slice(0, 50)}`, '지우거나, 이슈 번호와 함께 무엇이 남았는지 쓴다.');
      }
      for (const re of CHANGELOG) {
        if (re.test(comment) && !exempt('comment-changelog')) {
          report(where, no, 'comment-changelog', `주석이 변경 이력을 말한다: ${comment.trim().slice(0, 50)}`, '옛 코드는 git blame이 안다. 지금 코드가 왜 이 모양이어야 하는지를 불변식으로 쓴다.');
          break;
        }
      }
      for (const re of NARRATION) {
        if (re.test(comment) && !exempt('session-narration')) {
          report(where, no, 'session-narration', `주석이 작업 과정을 말한다: ${comment.trim().slice(0, 50)}`, '코드가 지금 무엇을 보장하는지를 쓴다.');
          break;
        }
      }
    }
  }
};

/* ----------------------------------------------------------------- 진입 */

const args = process.argv.slice(2);
const valueOf = (flag) => {
  const i = args.indexOf(flag);
  return i === -1 ? null : args[i + 1];
};

const commitMsgFile = valueOf('--commit-msg');
const range = valueOf('--range');
const prBodyFile = valueOf('--pr-body');
const wantComments = args.includes('--comments') || args.length === 0;

if (commitMsgFile) {
  // git이 붙이는 안내 줄은 커밋에 들어가지 않으므로 털어낸다. 단 `#` 하나짜리만
  // 본다. `## Why` 같은 마크다운 제목은 `git commit -m`으로 쓰면 그대로 커밋에
  // 남으므로, 여기서 함께 지우면 body-heading 규칙이 영영 걸리지 않는다.
  const text = readFileSync(commitMsgFile, 'utf8')
    .split('\n')
    .filter((l) => !/^#(?!#)/.test(l))
    .join('\n');
  lintMessage(text, '커밋 메시지', { hasSubject: true, allowHeadings: false, maxLines: MAX_BODY_LINES });
}

if (range) {
  const out = execFileSync('git', ['log', '--no-merges', '--format=%H', range], { encoding: 'utf8' });
  for (const sha of out.split('\n').filter(Boolean)) {
    const msg = execFileSync('git', ['log', '-1', '--format=%B', sha], { encoding: 'utf8' });
    lintMessage(msg, `커밋 ${sha.slice(0, 8)}`, { hasSubject: true, allowHeadings: false, maxLines: MAX_BODY_LINES });
  }
}

if (prBodyFile) {
  // PR 본문은 마크다운 문서다. 제목과 길이는 허용하고 보고 어투만 본다.
  const text = readFileSync(prBodyFile, 'utf8');
  lintMessage(text, 'PR 본문', { hasSubject: false, allowHeadings: true, maxLines: null });
}

if (wantComments) lintComments([join(ROOT, 'src')]);

if (problems.length === 0) {
  process.exit(0);
}

const byRule = new Map();
for (const p of problems) byRule.set(p.rule, (byRule.get(p.rule) ?? 0) + 1);

console.error('');
console.error('사람이 읽을 글이 아닙니다. 아래를 고치고 다시 올려주세요.');
console.error('');
for (const p of problems) {
  console.error(`  ${p.where}:${p.line}  [${p.rule}]`);
  console.error(`    ${p.message}`);
  console.error(`    → ${p.instead}`);
  console.error('');
}
console.error(`규칙 설명과 예시: AGENTS.md "사람이 읽는 글" 절`);
console.error(`${problems.length}건 (${[...byRule].map(([r, n]) => `${r} ${n}`).join(', ')})`);
process.exit(1);
