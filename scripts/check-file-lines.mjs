import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import process from "node:process";

// src와 tests의 TS·TSX·CSS 파일은 500줄 미만이어야 한다. 위반 시 파일 경로와 줄 수를 출력하고 종료 코드 1로 끝난다.
const ROOTS = ["src", "tests", "e2e"];
const EXTENSIONS = new Set([".ts", ".tsx", ".css"]);
const LINE_LIMIT = 500;

function collectFiles(dir, acc) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      collectFiles(fullPath, acc);
    } else if (EXTENSIONS.has(extname(entry))) {
      acc.push(fullPath);
    }
  }
  return acc;
}

const files = [];
for (const root of ROOTS) {
  if (existsSync(root)) collectFiles(root, files);
}

const violations = files
  .map((file) => ({ file, lines: readFileSync(file, "utf8").split("\n").length }))
  .filter((entry) => entry.lines >= LINE_LIMIT)
  .sort((a, b) => b.lines - a.lines);

if (violations.length > 0) {
  console.error(`500줄 이상인 파일이 ${violations.length}개 있습니다. 파일을 분리하세요.`);
  for (const violation of violations) {
    console.error(`  ${relative(process.cwd(), violation.file).split(sep).join("/")}: ${violation.lines}줄`);
  }
  process.exit(1);
}

console.log(`파일 줄 수 검사 통과: ${files.length}개 파일 모두 500줄 미만입니다.`);
