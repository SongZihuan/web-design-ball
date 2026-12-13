/**
 * 把工作区 package.json 改成发布到 GitHub Packages 的形式：
 * 包名加上作用域，publishConfig 指向 GitHub Packages。
 * 只给 rc / release 工作流使用：不提交，也不推送。
 */

import { readPackage, writePackage } from './package-json/index.ts';
import {
  GITHUB_PACKAGES_REGISTRY,
  githubPackagesName,
} from './package-version/index.ts';

try {
  const pkg = readPackage();
  pkg.name = githubPackagesName(pkg.name);
  pkg.publishConfig = { registry: GITHUB_PACKAGES_REGISTRY };
  writePackage(pkg);
  console.log(`GitHub Packages 包名 ${pkg.name}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
