/**
 * 读写仓库根目录的 package.json。
 * 只给发布脚本使用：改动只发生在 CI 工作区，不提交回仓库。
 */

import { readFileSync, writeFileSync } from 'node:fs';

export type PackageJson = {
  name: string;
  version: string;
  [key: string]: unknown;
};

const FILE = 'package.json';

export function readPackage(): PackageJson {
  const value: unknown = JSON.parse(readFileSync(FILE, 'utf8'));
  if (!isPackageJson(value)) {
    throw new Error('package.json 缺少 name 或 version');
  }
  return value;
}

export function writePackage(pkg: PackageJson): void {
  writeFileSync(FILE, `${JSON.stringify(pkg, null, 2)}\n`);
}

function isPackageJson(value: unknown): value is PackageJson {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const record = value as { name?: unknown; version?: unknown };
  return typeof record.name === 'string' && typeof record.version === 'string';
}
