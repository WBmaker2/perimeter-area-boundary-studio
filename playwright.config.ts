import { defineConfig } from "@playwright/test";

// GitHub Pages 하위 경로(/perimeter-area-boundary-studio/)와 같은 경로를 preview 서버로 검증한다.
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "line" : "list",
  use: {
    baseURL: "http://127.0.0.1:4173/perimeter-area-boundary-studio/",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run preview",
    url: "http://127.0.0.1:4173/perimeter-area-boundary-studio/",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
});
