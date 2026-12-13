// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  assertReleaseTag,
  GITHUB_PACKAGES_REGISTRY,
  githubPackagesName,
  isGithubPackagesName,
  isStableVersionPublished,
  npmViewArgs,
  rcVersion,
  stableBase,
} from './index.ts';

describe('正式版本基线', () => {
  it('stableBase 把 0.1.1-rc.0 变成 0.1.1', () => {
    expect(stableBase('0.1.1-rc.0')).toBe('0.1.1');
  });

  it('stableBase 在版本 1.2 时抛出异常', () => {
    expect(() => stableBase('1.2')).toThrow();
  });
});

describe('预发布版本号', () => {
  it('rcVersion 在 0.1.1 未发布且运行号 12 时返回 0.1.1-rc.12', () => {
    expect(rcVersion('0.1.1', false, '12')).toBe('0.1.1-rc.12');
  });

  it('rcVersion 在 0.1.0 已发布且运行号 3 时返回 0.1.1-rc.3', () => {
    expect(rcVersion('0.1.0', true, '3')).toBe('0.1.1-rc.3');
  });

  it('rcVersion 在 1.2.9 已发布时补丁号进位为 1.2.10', () => {
    expect(rcVersion('1.2.9', true, '1')).toBe('1.2.10-rc.1');
  });

  it('rcVersion 在运行号 01 时抛出异常', () => {
    expect(() => rcVersion('1.2.3', false, '01')).toThrow();
  });

  it('rcVersion 在运行号为空时抛出异常', () => {
    expect(() => rcVersion('1.2.3', false, '')).toThrow();
  });
});

describe('正式版 tag', () => {
  it('assertReleaseTag 在版本 1.2.3 与 tag v1.2.3 时不抛出', () => {
    expect(() => assertReleaseTag('1.2.3', 'v1.2.3')).not.toThrow();
  });

  it('assertReleaseTag 在 tag 为 v1.2.3-rc.1 时抛出异常', () => {
    expect(() => assertReleaseTag('1.2.3', 'v1.2.3-rc.1')).toThrow();
  });

  it('assertReleaseTag 在版本 1.2.3 与 tag v1.2.4 时抛出异常', () => {
    expect(() => assertReleaseTag('1.2.3', 'v1.2.4')).toThrow();
  });
});

describe('GitHub Packages 包名', () => {
  it('githubPackagesName 把 web-design-ball 变成 @songzihuan/web-design-ball', () => {
    expect(githubPackagesName('web-design-ball')).toBe(
      '@songzihuan/web-design-ball',
    );
  });

  it('isGithubPackagesName 对 web-design-ball 返回 false', () => {
    expect(isGithubPackagesName('web-design-ball')).toBe(false);
  });

  it('isGithubPackagesName 对 @songzihuan/web-design-ball 返回 true', () => {
    expect(isGithubPackagesName('@songzihuan/web-design-ball')).toBe(true);
  });

  it('githubPackagesName 在包名已带作用域时抛出异常', () => {
    expect(() => githubPackagesName('@a/b')).toThrow();
  });
});

describe('GitHub Packages 查询', () => {
  it('npmViewArgs 的 --registry 等于 GitHub Packages', () => {
    const args = npmViewArgs('@songzihuan/web-design-ball', '0.1.0');
    expect(args[args.indexOf('--registry') + 1]).toBe(GITHUB_PACKAGES_REGISTRY);
  });

  it('isStableVersionPublished 在 stdout 为 "1.2.3" 时返回 true', () => {
    const result = { exitCode: 0, stdout: '"1.2.3"\n', stderr: '' };
    expect(isStableVersionPublished(result, '1.2.3')).toBe(true);
  });

  it('isStableVersionPublished 在 E404 时返回 false', () => {
    const result = { exitCode: 1, stdout: '', stderr: 'npm error code E404' };
    expect(isStableVersionPublished(result, '1.2.3')).toBe(false);
  });

  it('isStableVersionPublished 在其他错误时抛出异常', () => {
    const result = { exitCode: 1, stdout: '', stderr: 'ECONNRESET' };
    expect(() => isStableVersionPublished(result, '1.2.3')).toThrow();
  });

  it('isStableVersionPublished 在 stdout 为其他版本时抛出异常', () => {
    const result = { exitCode: 0, stdout: '"9.9.9"', stderr: '' };
    expect(() => isStableVersionPublished(result, '1.2.3')).toThrow();
  });
});
