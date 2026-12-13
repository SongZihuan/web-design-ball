/**
 * 发布版本与包名的纯计算，不访问注册表，也不改文件。
 *
 * 预发布号：去掉 package.json 的预发布后缀得到正式版；若该正式版已在
 * GitHub Packages 发布过，则补丁号加一；再接 `-rc.<运行号>`。运行号不允许前导零。
 * 正式版 tag 必须等于 `v` 加 package.json 版本，且两边都不含 `-`。
 * GitHub Packages 只接受带作用域的包名，发布到那里时包名加上 `@songzihuan/`。
 */

const STABLE_VERSION = /^(\d+)\.(\d+)\.(\d+)$/;
const RUN_NUMBER = /^(?:0|[1-9]\d*)$/;

export const GITHUB_PACKAGES_REGISTRY = 'https://npm.pkg.github.com';
export const GITHUB_PACKAGES_SCOPE = '@songzihuan';

export function stableBase(version: string): string {
  const base = version.split('-')[0] ?? '';
  if (!STABLE_VERSION.test(base)) {
    throw new Error(`无法从 ${version} 得到 x.y.z 正式版本`);
  }
  return base;
}

export function rcVersion(
  packageVersion: string,
  stableAlreadyPublished: boolean,
  runNumber: string,
): string {
  const base = stableBase(packageVersion);
  if (!RUN_NUMBER.test(runNumber)) {
    throw new Error(`运行号无效：${runNumber}`);
  }
  const root = stableAlreadyPublished ? nextPatch(base) : base;
  return `${root}-rc.${runNumber}`;
}

export function assertReleaseTag(packageVersion: string, tag: string): void {
  if (packageVersion.includes('-')) {
    throw new Error(`package.json 版本 ${packageVersion} 不是正式版`);
  }
  if (tag.includes('-')) {
    throw new Error(`tag ${tag} 不是正式版`);
  }
  if (`v${packageVersion}` !== tag) {
    throw new Error(`tag ${tag} 与 package.json 版本 ${packageVersion} 不一致`);
  }
}

export function isGithubPackagesName(name: string): boolean {
  return name.startsWith(`${GITHUB_PACKAGES_SCOPE}/`);
}

export function githubPackagesName(name: string): string {
  if (name.startsWith('@')) {
    throw new Error(`包名 ${name} 已带作用域`);
  }
  return `${GITHUB_PACKAGES_SCOPE}/${name}`;
}

export type RegistryQueryResult = {
  exitCode: number;
  stdout: string;
  stderr: string;
};

/** 查询 GitHub Packages 上某个版本是否存在的 `npm view` 参数 */
export function npmViewArgs(name: string, version: string): string[] {
  return [
    'view',
    `${name}@${version}`,
    'version',
    '--json',
    '--registry',
    GITHUB_PACKAGES_REGISTRY,
  ];
}

/** 已发布返回 true，未发布返回 false，其余情况抛出异常。 */
export function isStableVersionPublished(
  result: RegistryQueryResult,
  version: string,
): boolean {
  if (result.exitCode !== 0) return unpublishedOnError(result);
  return versionFromStdout(result.stdout, version);
}

function unpublishedOnError(result: RegistryQueryResult): boolean {
  if (`${result.stderr}\n${result.stdout}`.includes('E404')) return false;
  throw new Error('查询 GitHub Packages 失败');
}

function versionFromStdout(stdout: string, version: string): boolean {
  const text = stdout.trim();
  if (text === '') return false;
  if (parseJson(text) === version) return true;
  throw new Error('查询 GitHub Packages 的结果不是目标版本');
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('查询 GitHub Packages 的输出无法解析');
  }
}

function nextPatch(version: string): string {
  const match = STABLE_VERSION.exec(version);
  if (!match) {
    throw new Error(`无法从 ${version} 得到 x.y.z 正式版本`);
  }
  return `${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}
