import { expect, test } from "@playwright/test";
import { getMissionByIndex } from "../src/content/missions";

async function gotoBuildStep(page: import("@playwright/test").Page) {
  await page.goto("./");
  await page.getByRole("button", { name: "활동 시작하기" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "예측 기록하기" }).click();
  await page.getByRole("button", { name: "다음" }).click();
  await expect(page.getByRole("group", { name: "판넬 A 격자" })).toBeVisible();
}

test("키보드만으로 격자를 탐색하고 칸을 켜고 끈다", async ({ page }) => {
  await gotoBuildStep(page);
  const grid = page.getByRole("group", { name: "판넬 A 격자" });

  // 첫 칸으로 Tab 진입(로빙 탭 인덱스)
  await grid.getByRole("button", { name: "1열 1행 칸" }).focus();
  await expect(grid.getByRole("button", { name: "1열 1행 칸" })).toBeFocused();

  // 방향키 이동
  await page.keyboard.press("ArrowRight");
  await expect(grid.getByRole("button", { name: "2열 1행 칸" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(grid.getByRole("button", { name: "2열 2행 칸" })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(grid.getByRole("button", { name: "1열 2행 칸" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(grid.getByRole("button", { name: "1열 1행 칸" })).toBeFocused();

  // Enter와 Space로 켜고 끄기
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  const cell = grid.getByRole("button", { name: "2열 1행 칸" });
  await expect(cell).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Enter");
  await expect(cell).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Space");
  await expect(cell).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Space");
  await expect(cell).toHaveAttribute("aria-pressed", "false");

  // 로빙 탭 인덱스: 초점이 옮겨진 뒤 첫 칸은 탭 시퀀스에서 잠시 물러난다.
  const firstTabindex = await grid
    .getByRole("button", { name: "1열 1행 칸" })
    .evaluate((element) => element.getAttribute("tabindex"));
  expect(firstTabindex).toBe("-1");

  // 키보드로 2×3을 만들면 마우스와 같은 판정을 받는다.
  const cells = getMissionByIndex(0).starterShapes[0].cells;
  await grid.getByRole("button", { name: "1열 1행 칸" }).focus();
  for (const cellData of cells) {
    const target = grid.getByRole("button", {
      name: `${cellData.column + 1}열 ${cellData.row + 1}행 칸`,
    });
    await target.focus();
    await page.keyboard.press("Enter");
  }
  await page.getByRole("button", { name: /넓이·둘레 계산/ }).click();
  await expect(page.getByText("잘했어요!")).toBeVisible();
});

test("대화상자는 Escape로 닫히고 초점을 되돌려 준다", async ({ page }) => {
  await page.goto("./");
  const trigger = page.getByRole("button", { name: "업데이트 내역" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "업데이트 내역" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});
