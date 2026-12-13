/**
 * 校验当前 tag 与 package.json 是同一个正式版，版本或 tag 含 `-` 时失败。
 * 供 release 工作流在发布前调用。
 */

import { readPackage } from './package-json/index.ts';
import { assertReleaseTag } from './package-version/index.ts';

try {
  assertReleaseTag(readPackage().version, process.env.GITHUB_REF_NAME ?? '');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
