# 둘레·넓이 경계 설계소 전체 리디자인 계획

> 상태: 로컬 구현·검증 완료
> 작성일: 2026-08-30
> 대상: `/Volumes/ External Drive 256G/Dev2/codex/perimeter-area-boundary-studio`
> 범위: 로컬 UI/UX 리디자인과 검증만 수행하며 커밋·푸시·배포·HVC 등록은 하지 않는다.

## 1. 실행 게이트와 읽은 규칙

### 프로젝트 규칙

| 우선순위 | 경로 | 확인 결과 |
|---|---|---|
| 1 | 프로젝트/상위 `AGENTS.md` | 현재 저장소와 상위 탐색 범위에서 없음 |
| 2 | `EDUCATION_DESIGN.md` | 없음 |
| 3 | `design-system/MASTER.md` | 없음. 이번 리디자인에서 새로 작성한다. |
| 참고 | `2026-08-28-perimeter-area-boundary-studio-implementation-plan.md` | 기존 학습 계약·콘텐츠·개인정보·검증 경계를 보존한다. |
| 참고 | `docs/content-review.md`, `docs/image-rights-ledger.md`, `docs/qa/acceptance-checklist.md` | 교과 검수·자산·이전 검증 상태를 새 보고서와 분리해 유지한다. |

### 하위 스킬 사전 점검

2026-08-30에 다음 문서를 실제로 읽었다. Stage 0 보고서가 고정 자원·커밋·해시·라이선스를 확인했으며 대상 저장소의 `work/education-webapp-redesign-stage0-report.md`에 보관되어 있다.

| 역할 | 상태 | 실제 경로/근거 |
|---|---|---|
| 상위 오케스트레이션 | loaded | `/Users/kimhongnyeon/.codex/skills/education-webapp-redesign/SKILL.md` |
| `$impeccable` | available, loaded | `/Users/kimhongnyeon/.codex/skills/impeccable/SKILL.md` (동일 SHA의 `/Users/kimhongnyeon/.agents/skills/impeccable/SKILL.md`도 확인) |
| `$ui-ux-pro-max` | available by Stage 0, loaded | `/Users/kimhongnyeon/.codex/skills/ui-ux-pro-max/SKILL.md`; `scripts/search.py`로 디자인 시스템·UX·React 검색 실행 |
| `$redesign-existing-projects` | available, loaded | `/Users/kimhongnyeon/.codex/skills/redesign-existing-projects/SKILL.md` |
| `$imagegen` | Codex-provided, loaded | `/Users/kimhongnyeon/.codex/skills/imagegen/SKILL.md`; 라이브 생성은 `OPENAI_API_KEY`가 없어 이번 실행에서 보류 |
| 자산 안전 규칙 | loaded | `/Users/kimhongnyeon/.codex/skills/education-webapp-redesign/references/asset-safety.md` |
| Stage 0 운영 규칙 | loaded + check 통과 | `/Users/kimhongnyeon/.codex/skills/education-webapp-redesign/references/stage-0.md`, `work/education-webapp-redesign-stage0-report.md` |

필수 스킬 문서가 파일 시스템에만 있고 런타임 목록에 보이는지 혼동하지 않는다. 이번 실행에서는 Stage 0의 고정 경로 점검과 실제 파일 로드, `ui-ux-pro-max` 검색 명령 결과를 함께 근거로 사용한다. 누락된 역할을 임의로 대신했다고 보고하지 않는다.

추가로 브라우저 확인에 사용할 `$playwright` 규칙도 읽었다: `/Users/kimhongnyeon/.codex/skills/playwright/SKILL.md`. VoiceOver 구현·검증은 기존 프로젝트 경계대로 제외한다.

## 2. 현재 상태와 학습자 흐름

- 프레임워크: Vite + React 19 + TypeScript, Next.js가 아닌 정적 SPA.
- 패키지 매니저: npm (`package-lock.json` 존재).
- 실행 스크립트: `lint`, `typecheck`, `check:lines`, `build`, `test:run`, `test:a11y`, `test:e2e`, `verify`.
- 진입점: `src/main.tsx` → `src/app/App.tsx`.
- 상태: `src/app/sessionReducer.ts`의 메모리 전용 세션. 서버·로그인·쿠키·브라우저 저장소·외부 런타임 요청은 유지하지 않는다.
- 콘텐츠: `src/content/missions.ts`의 6개 고정 미션, `src/domain/gridShapeMath.ts`의 순수 도형 판정은 변경하지 않는다.
- 흐름: 입구 → 예측 → 격자 채우기 → 바깥 변 추적 → 도형 비교/조건 설계 → 수정 → 설계 기록.
- 시각 자산: `src/assets/generated/bright-grid-design-studio.webp` 1개. `docs/image-rights-ledger.md`에 자체 제작 자산으로 기록되어 있고 장식용 `alt=""`이다.
- 시작 상태: `main` 브랜치, 코드 변경 없음. Stage 0 실행으로 새 `work/` 보고서가 생겼으며 이를 보존한다. 현재 리디자인 변경은 이 계획과 최종 보고서의 검증 항목으로 추적한다.

### 기준선에서 확인한 개선 후보

초기 감사가 확정하기 전의 코드 근거 기반 후보이며, 감사 결과에 따라 우선순위를 조정한다.

1. 입구 화면이 설명·목표·6개 미션·정보·시작 버튼을 세로로 길게 쌓아 첫 행동까지의 거리가 길다.
2. 현재 셸은 제목·도구·재시작만 보여 주어, 학습자가 지금 무엇을 계산하는지와 전체 흐름을 한눈에 연결하기 어렵다.
3. `ProgressSteps`가 6개 미션명을 한 줄 목록으로 모두 노출해 좁은 화면에서 정보 밀도와 시각적 소음이 커질 수 있다.
4. `app.css`와 `workbench.css`가 기본 카드·테두리 중심으로 구성되어 핵심 격자 작업과 피드백의 위계가 약하다. `:hover`·`:active` 전환도 체계적으로 정의되지 않았다.
5. 비교·결과 표는 의미는 보존하지만 모바일에서 긴 근거 문장이 조밀해질 수 있으므로 세로 우선 읽기 구조와 표의 최소 폭을 함께 검토한다.
6. `gi-pulse`는 이미 필수 계산/조건 확인에 한정되어 있으므로 범위를 넓히지 않고, 실제 핵심 CTA가 화면 위쪽에서 먼저 보이게 재배치한다.

## 3. 리디자인 방향

### 한 문장 제품 메커니즘

학생이 단위 칸을 직접 놓고 지우면서 **채운 칸은 넓이, 바깥 경계선은 둘레**라는 차이를 눈앞에서 설계하고 설명하는 수학 작업대다.

### 시각 세계

`교실 설계 도면 + 자석 타일 작업대`를 새 시각 언어로 삼는다. 기존의 평평한 문서형 화면은 증거로만 참고하고, 학습 행동이 일어나는 격자와 계산 결과가 주인공이 되도록 한다.

- 바탕: 따뜻한 종이색과 미세한 도면 격자.
- 주색: 잉크 네이비/코발트는 텍스트와 선택 상태에 사용한다.
- 단일 행동 강조색: 안전한 주황색은 필수 CTA의 `gi-pulse`, 경계선, 경고에만 사용한다.
- 표면: 2~3px의 안정적인 외곽선과 낮은 방향성 그림자. 모든 요소를 둥근 카드로 만들지 않고, 작업대·결과·설명에만 표면을 부여한다.
- 정보 구분: 넓이는 점무늬 채움·칸 수, 둘레는 굵은 이중선·변 번호·문장으로 동시에 표현한다. 색만으로 구분하지 않는다.
- 서체: 외부 폰트 요청을 만들지 않고 시스템 한글 폰트 스택을 사용한다. 제목은 굵기와 크기, 본문은 16px 이상과 충분한 행간으로 위계를 만든다.
- 아이콘: 새 의존성 없이 기존 SVG/텍스트 레이블을 사용한다. 이모지를 구조적 아이콘으로 쓰지 않는다.

### 화면별 핵심 행동

| 화면 | 첫 시선 | 주요 CTA | 보존할 학습 증거 |
|---|---|---|---|
| 입구 | 오늘 할 일과 단위 격자 시각 | 활동 시작하기 | 6개 미션, 20~30분, 새로고침 시 초기화 |
| 미션 공통 | 미션 목표·현재 단계·작업대 | 단계별 계산/조건 확인 | 예측, 선택 칸, 판정, 근거, 수정 |
| 격자 작업대 | 칸 수와 경계의 차이 | 넓이·둘레 계산 또는 조건 확인 | 버튼·키보드·터치 동등 조작 |
| 피드백 | 무엇이 맞고 무엇을 다시 볼지 | 다음 | 정답만이 아니라 계산 근거와 회복 경로 |
| 설계 기록 | 내가 만든 판단의 흔적 | 인쇄하기/처음부터 다시 하기 | 점수·순위·이름 입력 없음 |

## 4. 변경 범위

### 구현 대상

- `src/styles/tokens.css`: 색상·간격·반경·그림자·z-index·타이포그래피 토큰 정리.
- `src/styles/app.css`, `src/styles/entrance.css`, `src/styles/report.css`: 셸·입구·진행 상태·모달·보고서의 새 레이아웃과 반응형 규칙. 파일당 500줄 미만을 유지하기 위해 화면 역할별로 분리한다.
- `src/styles/motion.css`: `gi-pulse`, 상태 전환, `prefers-reduced-motion`의 정적 대체를 일관된 토큰으로 정리.
- `src/features/boundary-studio/workbench.css`, `src/features/boundary-studio/mission.css`: 작업대·격자·경계·카운터와 미션 공통 표면/상태/모바일 규칙. 작업대 스타일은 500줄 미만으로 유지한다.
- `src/app/App.tsx`, `src/components/ProgressSteps.tsx`: skip link, 화면 제목/상태 위계, 현재 미션과 단계 표시를 개선한다.
- `src/features/boundary-studio/EntranceScreen.tsx`: 히어로·목표·시작 행동을 첫 화면 중심으로 재구성한다.
- `src/features/boundary-studio/MissionScreen.tsx` 및 패널 컴포넌트: 현재 행동·조건·피드백이 먼저 읽히는 의미 구조를 보강한다. 계산 로직과 콘텐츠 문자열의 의미는 바꾸지 않는다.
- `src/features/boundary-studio/GridWorkbench.tsx`, `CellGrid.tsx`, `CountStepper.tsx`: 선택/잠금/경계 추적 상태의 시각·텍스트 피드백을 정돈하고 키보드 동작을 보존한다.
- `src/features/report/LearningReport.tsx`, `src/features/report/print.css`: 긴 기록을 읽기 쉬운 미션 단위로 재배치하되 인쇄 의미와 개인정보 경계를 보존한다.
- `src/update/updateHistory.ts`: 실제 수정 날짜와 짧은 내역을 최신 항목으로 추가한다.
- `index.html`: 기존 정적 앱과 일치하는 제목/설명/viewport를 점검하고 필요한 경우 최소 수정한다.
- `design-system/MASTER.md`: 검색 결과·감사·실제 적용 토큰을 검토 가능한 기준으로 기록한다.
- `work/education-webapp-redesign-audit.md`, `work/education-webapp-redesign-assets.md`, `work/education-webapp-redesign-report.md`: 감사·자산·최종 증거를 분리 기록한다.

### 변경하지 않을 범위

- `src/domain/gridShapeMath.ts`, `src/content/missions.ts`, `src/content/validateContent.ts`의 수학 판정·미션 계약.
- `src/app/sessionReducer.ts`의 전이 의미, 단 탭 순서와 포커스 이동에 필요한 UI 연결은 보완할 수 있다.
- 서버·로그인·분석·외부 API·학생 식별 정보·localStorage/sessionStorage/cookie.
- 다크 모드, 학생 대상 TTS/내레이션/음성 재생·녹음, 타이머·점수·순위.
- Git commit/push, GitHub Pages 배포, HVC 등록/동기화.

## 5. 자산 판정과 이미지 계획

1. `public`, `src/assets`, CSS `url`, JSX/TSX import, preload, `srcset` 사용처를 구현 전에 다시 목록화한다.
2. 기존 WebP는 단위 격자·경계의 개념을 보조하는 일반 장식/개념 자산으로 판정한다. 사실·정체성·수치 증거 자산은 아니다.
3. 현재 `OPENAI_API_KEY`가 없어 `$imagegen` 라이브 호출은 보류한다. 새 이미지를 만들지 않는 경우 기존 원본을 보존하고, 자산 기록에 `생성 보류·원본 유지`를 명시한다.
4. 키가 준비된 별도 승인 실행에서만 `hero-v2.webp`와 같은 버전 파일을 생성하며 원본을 덮어쓰지 않는다. 생성 프롬프트에는 초등 5~6학년, 입구 장식 역할, 가로 16:9, 숫자·문자·정답·브랜드·워터마크 없음, 라이트 도면 톤을 명시한다.
5. 격자 셀·경계선·변 번호는 정확한 학습 정보이므로 imagegen으로 만들지 않고 기존 React SVG/HTML로 유지한다.
6. 이미지가 로드되지 않아도 제목·지시·판정·보고서를 완주할 수 있어야 한다. `alt=""`와 `aria-hidden`은 장식 역할을 유지한다.

## 6. 수용 기준

- 입구에서 첫 화면 안에 제품 목적, 오늘의 학습 행동, `활동 시작하기`가 보인다.
- 미션 화면마다 현재 미션/단계/할 일/주요 CTA가 한 번에 구분된다.
- 주요 CTA는 화면당 하나의 우선순위를 가지며, 필수 교육 행동 두 종류에만 `gi-pulse`를 사용한다.
- `prefers-reduced-motion: reduce`와 앱의 `효과 줄이기`에서 맥박·불필요한 전환이 제거되고 필수 상태는 정적 외곽선/배지로 남는다.
- `:focus-visible`, 로빙 탭 격자, Enter/Space, Shift+Tab, Escape 모달, 단계 변경 시 제목 포커스/스크롤을 보존한다.
- 본문 16px 이상, 터치 목표 44px 이상, 색만으로 상태를 전달하지 않으며 명암과 긴 한글 문장을 점검한다.
- 320×568, 375×812, 768×1024, 1280×800에서 가로 스크롤이 없고 핵심 CTA가 긴 설명 뒤에 묻히지 않는다.
- 미션 완주 후 설계 기록에 최초 판단·근거·수정 결과가 남고 점수/순위/이름/식별자가 없다.
- `업데이트 내역`은 모든 단계에서 열리고 닫힌 뒤 호출 버튼으로 포커스가 돌아온다.
- 기존 자동 테스트 계약, privacy boundary, Pages base path, 자산 manifest를 깨뜨리지 않는다.

## 7. 검증 순서와 예상 증거

### 자동

변경 후 실제 `package.json` 스크립트만 실행한다.

```text
npm run lint
npm run typecheck
npm run check:lines
npm run test:run
npm run test:a11y
npm run build
npm run test:e2e
npm run verify
git diff --check
node /Users/kimhongnyeon/.codex/skills/impeccable/scripts/detect.mjs --json <변경된 UI 대상>
```

초기 기준선은 lint/typecheck/check:lines/build/unit/a11y가 통과했으며, 당시 CLI Playwright는 macOS Chromium `MachPortRendezvous ... Permission denied`로 브라우저 실행 자체가 실패했다. 최종 실행에서는 MCP 브라우저로 화면을 확인했고, 공식 `npm run test:e2e`는 다른 프로젝트가 4173 포트를 점유해 서버 시작 전에 중단되었다. 두 경우 모두 앱 실패와 브라우저 환경 실패를 분리 보고하며, 공식 E2E는 포트가 비어 있는 CI/승인된 브라우저 세션에서 재실행한다.

### 브라우저·수동

- `$playwright` CLI 규칙에 따라 스냅샷 후 상호작용한다. 대상은 `./` 상대 경로와 Pages base 경로를 존중한다.
- 입구 → 미션 1(예측·채우기·계산·추적) → 비교 미션 → 조건 설계 → 결과 기록의 실제 학습자 여정을 확인한다.
- 320/375/768/1280px의 레이아웃, 이미지 로딩/대체, 콘솔 오류, 가로 스크롤을 기록한다.
- 키보드 Tab/Shift+Tab, 방향키, Enter/Space, Escape와 포커스가 가려지지 않는지 확인한다.
- 축소 모션과 라이트 모드만 확인한다. VoiceOver는 계획과 검증에서 제외한다.
- 수학 교과 정확성·어린이 문구·이미지 맥락/권리·실제 태블릿 가독성은 사람 검수 대기로 분리한다.

## 8. 구현·롤백 순서

1. 이 계획과 초기 감사 기록을 확정한다.
2. `design-system/MASTER.md`를 검색 결과와 감사에 근거해 작성한다.
3. 작은 스타일/구조 단위로 구현하고 각 단위에 해당하는 기존 테스트를 실행한다.
4. 자동 검증과 단일 배치의 데스크톱/모바일 스크린샷 검토를 진행한다.
5. 최종 감사·자산 장부·보고서를 작성하고 미확인 항목을 `pending`으로 둔다.
6. 문제가 생기면 변경 파일별 diff를 확인한 뒤 해당 파일만 원래 커밋 상태로 되돌린다. 기존 `docs/`, 원본 WebP, Stage 0 보고서는 삭제·덮어쓰지 않는다.

## 9. 릴리스 경계

이번 요청에서는 로컬 리디자인과 검증까지만 수행한다. 커밋, 푸시, GitHub Pages, HVC 등록/동기화는 별도 사용 승인 없이는 실행하지 않는다.
