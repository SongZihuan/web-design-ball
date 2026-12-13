/**
 * 校验当前 tag 指向的提交是 origin/main 的祖先，不在这条历史上时失败。
 * 供 release 工作流在发布前调用。参数以数组传入，不经过 shell。
 */

import { execFileSync } from 'node:child_process';

const tag = process.env.GITHUB_REF_NAME ?? '';
if (tag === '') {
  console.error('缺少 GITHUB_REF_NAME');
  process.exit(1);
}

const commit = revParse(`${tag}^{commit}`);
if (!isAncestorOfOriginMain(commit)) {
  console.error(`tag ${tag} 指向的提交 ${commit} 不在 origin/main 历史上`);
  process.exit(1);
}
console.log(`tag ${tag} 指向 ${commit}，在 origin/main 历史上`);

function revParse(revision: string): string {
  try {
    return execFileSync('git', ['rev-parse', revision], {
      encoding: 'utf8',
    }).trim();
  } catch {
    console.error(`无法解析 ${revision}`);
    process.exit(1);
  }
}

function isAncestorOfOriginMain(sha: string): boolean {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', sha, 'origin/main'], {
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
}
