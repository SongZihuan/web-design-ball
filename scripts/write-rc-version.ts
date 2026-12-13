/**
 * 把工作区 package.json 的版本改成预发布号 `<正式版>-rc.<运行号>`。
 * 只给 rc 工作流使用：不提交，也不推送。
 * 须在 use-github-packages-name.ts 之后运行：用带作用域的包名查询 GitHub Packages。
 * 正式版是否已发布：npm view 的输出等于目标版本才算已发布，
 * 空输出或 E404 视为未发布，其他错误则失败。参数以数组传入，不经过 shell。
 */

import { execFileSync } from 'node:child_process';
import { readPackage, writePackage } from './package-json/index.ts';
import {
  isGithubPackagesName,
  isStableVersionPublished,
  npmViewArgs,
  type RegistryQueryResult,
  rcVersion,
  stableBase,
} from './package-version/index.ts';

try {
  const pkg = readPackage();
  if (!isGithubPackagesName(pkg.name)) {
    throw new Error(
      `包名 ${pkg.name} 不是 GitHub Packages 包名，请先运行 use-github-packages-name.ts`,
    );
  }
  const base = stableBase(pkg.version);
  const published = isStableVersionPublished(
    queryRegistry(pkg.name, base),
    base,
  );
  pkg.version = rcVersion(pkg.version, published, process.env.RUN_NUMBER ?? '');
  writePackage(pkg);
  console.log(`预发布版本 ${pkg.version}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

function queryRegistry(name: string, version: string): RegistryQueryResult {
  try {
    const stdout = execFileSync('npm', npmViewArgs(name, version), {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { exitCode: 0, stdout, stderr: '' };
  } catch (error) {
    const e = error as { status?: unknown; stdout?: unknown; stderr?: unknown };
    return {
      exitCode: typeof e.status === 'number' ? e.status : 1,
      stdout: String(e.stdout ?? ''),
      stderr: String(e.stderr ?? ''),
    };
  }
}
