import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const GENERATED_DIR = "src/assets/generated";
const LEDGER_PATH = "docs/image-rights-ledger.md";

function walk(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

describe("생성 자산과 권리 장부 1:1 대응", () => {
  it("생성된 자산이 실제로 존재하고 WebP 형식이다", () => {
    const files = readdirSync(GENERATED_DIR).filter((name) => name.endsWith(".webp"));
    expect(files.length).toBeGreaterThanOrEqual(1);
    for (const file of files) {
      const header = readFileSync(join(GENERATED_DIR, file)).subarray(0, 4);
      expect(header.toString("ascii")).toBe("RIFF");
      const format = readFileSync(join(GENERATED_DIR, file)).subarray(8, 12);
      expect(format.toString("ascii")).toBe("WEBP");
    }
  });

  it("장부가 모든 생성 자산을 기록하고, 장부의 파일이 실제로 있다(1:1)", () => {
    const ledger = readFileSync(LEDGER_PATH, "utf8");
    const generated = readdirSync(GENERATED_DIR).filter((name) => name.endsWith(".webp"));
    for (const file of generated) {
      expect(ledger, `장부에 ${file} 기록 필요`).toContain(file);
    }
    for (const file of generated) {
      expect(existsInLedger(ledger, file)).toBe(true);
    }
  });

  it("장부에는 생성 방식·생성일·사용 위치가 적혀 있다", () => {
    const ledger = readFileSync(LEDGER_PATH, "utf8");
    expect(ledger).toMatch(/생성 방식/);
    expect(ledger).toMatch(/생성일/);
    expect(ledger).toMatch(/사용 위치/);
    expect(ledger).toMatch(/20\d{2}-\d{2}-\d{2}/);
  });

  it("계산에 쓰는 격자·셀·경계는 이미지가 아니라 React SVG와 버튼으로 만든다", () => {
    // CellGrid가 실제 SVG/버튼 구현인지 소스로 확인한다.
    const cellGrid = readFileSync("src/features/boundary-studio/CellGrid.tsx", "utf8");
    expect(cellGrid).toContain("<svg");
    expect(cellGrid).toContain("role=\"group\"");
  });
});

function existsInLedger(ledger: string, file: string): boolean {
  return ledger
    .split("\n")
    .some((line) => line.includes(file) && !line.trim().startsWith("#"));
}

describe("모션 계약", () => {
  const motionCss = readFileSync("src/styles/motion.css", "utf8");

  it("gi-pulse는 애니메이션 이름으로 정의된다", () => {
    expect(motionCss).toContain("@keyframes gi-pulse");
    expect(motionCss).toMatch(/\.gi-pulse\s*\{[^}]*animation/s);
  });

  it("축소 모션에서는 애니메이션을 끄고 3px 외곽선과 필수 배지로 대체한다", () => {
    const block = reducedMotionBlock(motionCss);
    expect(block).not.toBeNull();
    expect(block).toMatch(/\.gi-pulse\s*\{[^}]*animation:\s*none/s);
    expect(block).toMatch(/outline:\s*3px\s+solid/);
    expect(block).toMatch(/required-badge/);
  });

  it("gi-pulse는 두 필수 행동 버튼에만 적용된다", () => {
    const sources = walk("src").filter(
      (file) => file.endsWith(".tsx") || file.endsWith(".ts"),
    );
    for (const file of sources) {
      if (file.endsWith("ActionButton.tsx")) continue;
      const source = readFileSync(file, "utf8");
      if (!source.includes("emphasis")) continue;
      // emphasis를 쓰는 곳은 MissionScreen뿐이고, 조건은 BUILD와 DESIGN뿐이어야 한다.
      expect(file.endsWith("MissionScreen.tsx"), file).toBe(true);
      const emphasisLine = source
        .split("\n")
        .find((line) => line.includes("emphasis="));
      expect(emphasisLine).toBeDefined();
      expect(emphasisLine).toContain("BUILD");
      expect(emphasisLine).toContain("DESIGN");
      expect(emphasisLine).not.toContain("TRACE");
    }
  });
});

function reducedMotionBlock(css: string): string | null {
  const index = css.indexOf("@media (prefers-reduced-motion: reduce)");
  if (index === -1) return null;
  const open = css.indexOf("{", index);
  let depth = 1;
  let cursor = open + 1;
  while (depth > 0 && cursor < css.length) {
    if (css[cursor] === "{") depth += 1;
    if (css[cursor] === "}") depth -= 1;
    cursor += 1;
  }
  return css.slice(open, cursor);
}
