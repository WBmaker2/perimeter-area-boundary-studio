# 둘레·넓이 경계 설계소 전체 리디자인 최종 보고서

> 작성일: 2026-08-30
> 대상: `/Volumes/ External Drive 256G/Dev2/codex/perimeter-area-boundary-studio`
> 상태: GitHub Pages 배포 완료

## 1. 결과 요약

교육용 수학 SPA의 입구, 미션 셸, 격자 작업대, 비교 화면, 설계 기록 화면을 하나의 `교실 설계 도면 + 자석 타일 작업대` 언어로 전체 리디자인했습니다.

- 입구에서 학습 목적·핵심 개념·`활동 시작하기`를 먼저 읽고 누를 수 있게 재배치했습니다.
- 미션 화면에서 현재 미션·현재 단계·기억할 개념·작업대가 분리되어 보이도록 위계를 정리했습니다.
- 격자·경계선·계산 결과는 기존 React/SVG/HTML 학습 증거를 보존하면서 작업대 표면과 상태 표현을 통일했습니다.
- 비교 화면에는 두 도형의 넓이·둘레 요약을 표보다 먼저 배치했고, 긴 결과 표는 모바일에서 안전하게 읽히도록 감쌌습니다.
- skip link, 제목 포커스 이동, 320px 가로 스크롤 방지, 44px 이상 조작 영역, `gi-pulse`, 축소 모션 대응을 적용했습니다.
- `업데이트 내역` 버튼과 2026-08-30 리디자인 기록을 유지·갱신했습니다.

수학 판정, 6개 미션 콘텐츠, 세션 전이, 개인정보 경계, 외부 요청이 없는 구조는 변경하지 않았습니다. 커밋·푸시·GitHub Pages 배포까지 완료했으며, HVC 등록은 별도 요청이 없어 실행하지 않았습니다.

## 2. 규칙·계획 확인

- 프로젝트와 상위 경로에서 `AGENTS.md`, `EDUCATION_DESIGN.md`를 찾지 못했습니다.
- 기존 구현 계획과 `docs/content-review.md`, `docs/image-rights-ledger.md`, `docs/qa/acceptance-checklist.md`를 확인했습니다.
- Stage 0 고정 자원 점검을 통과했습니다. 결과는 `work/education-webapp-redesign-stage0-report.md`에 보관했습니다.
- `$impeccable`, `$ui-ux-pro-max`, `$redesign-existing-projects`, `$imagegen`, 자산 안전 규칙을 읽고 적용했습니다.
- 초기 감사는 `work/education-webapp-redesign-audit.md`에 별도 보관했습니다. 초기 건강 점수는 13/20이었고, 이번 구현은 P1/P2 개선 후보를 기준으로 진행했습니다.
- 적용 기준과 변경 경계는 `work/education-webapp-redesign-plan.md`에 기록했습니다.
- 실제 적용 토큰과 컴포넌트 규칙은 `design-system/MASTER.md`에 기록했습니다.

실제 저장소는 사용자가 표현한 Next.js가 아니라 Vite + React 19 + TypeScript 정적 SPA였으므로, 프레임워크를 바꾸지 않고 현재 실행·Pages base 경로 계약을 보존했습니다.

## 3. 주요 변경

### 입구와 앱 셸

- `src/features/boundary-studio/EntranceScreen.tsx`를 목적 문장 → 핵심 개념 → 활동 시작 → 설계 도면 순서로 재구성했습니다.
- 데스크톱은 설명과 도면의 2열, 모바일은 설명과 CTA가 도면보다 먼저 오는 순서로 만들었습니다.
- `src/app/App.tsx`에 `본문으로 건너뛰기`와 `main-content` landmark를 추가했습니다.
- 고정 헤더가 미션 제목을 가리지 않도록 단계 변경 시 세로 위치만 보정하고, 수평 스크롤은 움직이지 않게 했습니다.
- `src/components/ProgressSteps.tsx`는 완료·현재·예정 상태를 숫자/텍스트/data 상태로 함께 표현합니다.

### 미션과 작업대

- `src/features/boundary-studio/MissionScreen.tsx`에 현재 단계와 `기억할 것` 영역을 추가하고, 실제 활동 표면을 분리했습니다.
- `src/features/boundary-studio/mission.css`를 새로 분리해 미션 공통 스타일을 파일당 500줄 경계 밖에 유지했습니다.
- `GridWorkbench.tsx`, `CountStepper.tsx`, `PredictPanel.tsx`, `ComparePanel.tsx`의 CTA·보조 도구 버튼을 공통 토큰으로 통일했습니다.
- `ComparePanel.tsx`에 넓이/둘레 요약 카드를 추가하고 긴 표는 `compare-table-wrap`으로 감쌌습니다.
- `FeedbackPanel.tsx`는 성공/주의 상태를 제목·색·테두리로 함께 전달합니다.

### 스타일·접근성·업데이트 기록

- `src/styles/tokens.css`에 라이트 모드 종이색, 잉크 네이비, 코발트, 경계 주황색, 성공/주의 상태 토큰을 정리했습니다.
- `src/styles/app.css`, `src/styles/entrance.css`, `src/styles/report.css`, `src/features/boundary-studio/workbench.css`로 셸·입구·보고서·작업대 역할을 나눴습니다.
- `src/styles/motion.css`의 `gi-pulse`를 필수 교육 행동에만 사용하고 `prefers-reduced-motion` 및 앱의 `효과 줄이기` 상태에서 정적 외곽선으로 대체했습니다.
- `src/features/report/LearningReport.tsx`의 기록 표를 모바일 스크롤 컨테이너로 감싸 인쇄 의미는 유지했습니다.
- `src/update/updateHistory.ts`에 2026-08-30 리디자인 내역을 추가했습니다.

## 4. 자산 판정

- 새 이미지는 추가하지 않았습니다.
- 기존 `src/assets/generated/bright-grid-design-studio.webp`를 일반 개념/장식 자산으로 보존했습니다.
- 해당 이미지는 숫자·정답·브랜드를 전달하지 않으며 `alt=""`, `aria-hidden="true"`로 처리되어 있습니다.
- 이미지 생성 역할은 점검했지만 현재 환경에 `OPENAI_API_KEY`가 없어 새 자산 생성은 보류했습니다.
- 격자 셀·경계선·변 번호처럼 정확성이 필요한 정보는 이미지로 대체하지 않았습니다.
- 상세 기록은 `work/education-webapp-redesign-assets.md`와 `docs/image-rights-ledger.md`에 있습니다.

## 5. 검증 결과

### 자동 검증

| 명령 | 결과 |
|---|---|
| `npm run lint` | 통과 |
| `npm run typecheck` | 통과 |
| `npm run check:lines` | 통과 — 52개 파일 모두 500줄 미만 |
| `npm run build` | 통과 — Vite production build, Pages base `/perimeter-area-boundary-studio/` 유지 |
| `npm run test:run -- --reporter=dot` | 통과 — 12개 파일, 148개 테스트 |
| `npm run test:a11y -- --reporter=dot` | 통과 — 5개 테스트, axe serious/critical 0건 |
| `$impeccable` detector | 통과 — 변경 CSS 대상 결과 `[]` |
| `git diff --check` | 통과 |

`test:a11y` 실행 중 jsdom의 `HTMLCanvasElement.prototype.getContext` 미구현 stderr가 있었지만 테스트 판정에는 영향을 주지 않았습니다. 이를 실제 보조공학 승인으로 확대하지 않았습니다.

### 브라우저 확인

로컬 개발 서버 `http://127.0.0.1:5174/`에서 MCP Playwright로 실제 화면과 학습자 흐름을 확인했습니다.

- 1280px: 2열 입구, 시작 CTA, 설계 도면, 목표/미션/활동 정보 카드의 위계를 확인했습니다.
- 375px: 시작 CTA가 긴 설명과 도면 앞에 보이며, `scrollX=0`, `scrollWidth=360`, `clientWidth=360`을 확인했습니다.
- 320px: 미션 화면에서 가로 스크롤 없이 제목·기억할 것·활동 영역이 노출되는 것을 확인했습니다.
- 미션 1: 시작 버튼을 누른 뒤 제목이 고정 헤더 아래에 가려지지 않고 포커스 상태로 이동하는 것을 확인했습니다.
- 격자 활동: 셀 선택과 다음 단계 진입을 실행했고, 필수 계산 CTA에 `gi-pulse` 클래스가 적용되는 것을 확인했습니다.
- 콘솔: 오류 0건.
- 동적 네트워크 요청: 0건.
- 기존 장식 이미지가 없어도 텍스트·활동·기록으로 흐름을 완주할 수 있는 구조를 유지했습니다.
- 공개 Pages URL에서도 동일한 제목·CTA·가로 스크롤 상태와 콘솔 오류 0건을 재확인했습니다.

캡처:

- [입구 1280px](/Volumes/ External Drive 256G/Dev2/codex/perimeter-area-boundary-studio/output/playwright/redesign-entrance-1280.png)
- [입구 375px](/Volumes/ External Drive 256G/Dev2/codex/perimeter-area-boundary-studio/output/playwright/redesign-entrance-375.png)
- [미션 375px](/Volumes/ External Drive 256G/Dev2/codex/perimeter-area-boundary-studio/output/playwright/redesign-mission-375.png)

### E2E 실행 한계

공식 `npm run test:e2e`는 현재 `127.0.0.1:4173` 포트를 다른 프로젝트 `production-distribution-trace-center`의 Vite preview 프로세스(PID 89480)가 사용 중이어서 `webServer` 시작 전에 종료되었습니다. 이 실행은 앱 assertion까지 도달하지 않았으므로 E2E 통과로 보고하지 않습니다. 해당 프로세스를 임의로 종료하지 않았습니다.

로컬 MCP 브라우저 흐름은 별도로 통과했으며, 공식 Playwright E2E는 포트가 비어 있는 Ubuntu CI 또는 승인된 브라우저 환경에서 재실행해야 합니다.

## 6. 커밋·푸시·배포 증거

- 커밋: `2ece146b5c06f5b52f284228365a4207063c046b` — `feat: redesign perimeter area learning studio`
- 원격: `main` 브랜치 푸시 완료
- [GitHub Actions CI 실행](https://github.com/WBmaker2/perimeter-area-boundary-studio/actions/runs/33294579618) — 성공. Ubuntu에서 `npm run verify` 완료.
- [GitHub Pages 배포 실행](https://github.com/WBmaker2/perimeter-area-boundary-studio/actions/runs/33294579633) — build/deploy 성공.
- [공개 배포 결과](https://wbmaker2.github.io/perimeter-area-boundary-studio/) — HTTP 200, 제목 `둘레·넓이 경계 설계소`, 빌드 JS/CSS 자산 로드 확인.

공개 브라우저 확인은 375px에서 `scrollX=0`, `scrollWidth=360`, `clientWidth=360`, `활동 시작하기` CTA 노출, 콘솔 오류 0건으로 완료했습니다.

## 7. 사람 검수로 남은 항목

- 초등 5~6학년 대상 문구와 수학 교과 정확성의 최종 교사 검수
- 실제 태블릿·Safari·물리적 확대에서의 가독성 확인
- 색각 차이를 포함한 실제 학습자 사용성 확인
- 이미지 권리·맥락에 대한 별도 사람 검수
- VoiceOver 구현 및 검증은 프로젝트 규칙에 따라 의도적으로 제외
- 공개 Pages URL은 위 배포 증거로 확인했으며, HVC 등록/확인은 별도 작업으로 남음

## 8. 변경 경계

현재 작업 트리에는 리디자인 소스와 계획/감사/자산/최종 보고서, 로컬 브라우저 캡처가 남아 있습니다. 캡처와 브라우저 런타임 로그는 커밋에서 제외했습니다. 기존 사용자 변경은 확인되지 않았습니다.

다음 단계는 사람 검수와 별도 요청이 있을 때 HVC 등록입니다.
