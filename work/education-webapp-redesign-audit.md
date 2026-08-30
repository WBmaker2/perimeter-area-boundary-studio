# 둘레·넓이 경계 설계소 초기 UI/UX 감사

Method: degraded: single-context (초기 `$impeccable` 감사 위임은 3회의 bounded wait 동안 결과 파일을 남기지 않아 종료했으며, 이후 동일 작업을 반복하지 않고 현재 컨텍스트에서 감사함)

- 감사일: 2026-08-30
- 대상: `/Volumes/ External Drive 256G/Dev2/codex/perimeter-area-boundary-studio`
- 표면 모드: Operate / 학습 활동
- 기준 경로: `src/app/App.tsx` → 입구 → 6개 미션 → 설계 기록
- 적용 규칙: `$impeccable` 4.1.2, `$ui-ux-pro-max` UX/React 검색, `$redesign-existing-projects`, 상위 `education-webapp-redesign`
- VoiceOver: 계획에 따라 제외
- 브라우저 시각 캡처: pending. 현재 macOS Chromium이 `MachPortRendezvous ... Permission denied`로 시작하지 않아 렌더 기반 판단은 소스·자동 테스트 근거와 분리했다.

## 감사 건강 점수

| # | 영역 | 점수 | 핵심 근거 |
|---|---|---:|---|
| 1 | 접근성 | 3/4 | 의미 있는 HTML, `aria-pressed`, 로빙 탭 격자, 포커스 복원, axe serious/critical 0건이 있다. 다만 skip link와 화면별 고정 작업 위계가 없다. |
| 2 | 성능 | 3/4 | 로컬 WebP 1개, 외부 런타임 요청·저장 0, 순수 판정 함수가 유지된다. 이미지 차원은 선언되어 있으나 반응형 `srcset`은 없다. |
| 3 | 반응형 | 2/4 | 기존 계획·테스트는 320/375px을 대상으로 하지만 현재 브라우저 재확인은 환경 실패로 pending이다. 긴 표·도구·입구의 세로 우선 위계가 좁은 폭에서 조밀해질 여지가 있다. |
| 4 | 테마 | 2/4 | 토큰 파일이 있고 라이트 모드 경계가 명확하다. 그러나 컴포넌트 CSS에 `#ffffff`와 개별 radius/경계 규칙이 남고 상태 토큰이 일관되지 않다. |
| 5 | 구현 무결성 | 3/4 | 격자·경계·미션이라는 제품 고유 메커니즘이 구현되어 있고 500줄 검사도 있다. 화면 구조는 문서형 목록과 기본 카드 패턴에 머물러 핵심 작업의 시각적 차별성이 약하다. |
| **합계** |  | **13/20** | **Acceptable — 학습 흐름은 완주 가능하나 핵심 행동을 먼저 보이게 하는 리디자인이 필요** |

## 구현 무결성 판정

**조건부 통과.** `src/domain/gridShapeMath.ts`, `src/content/missions.ts`, `src/app/sessionReducer.ts`가 둘레·넓이 학습의 제품 고유 메커니즘과 상태 경계를 잘 보존한다. `src/features/boundary-studio/CellGrid.tsx`는 계산용 격자와 경계선을 이미지가 아닌 버튼/SVG로 만들며, `tests/privacy/runtime-boundary.test.ts`는 네트워크·브라우저 저장 경계를 확인한다.

반면 시각 구현은 `src/styles/app.css`와 `src/features/boundary-studio/workbench.css`의 기본 흰 카드·얇은 테두리·문서형 세로 목록이 중심이다. 실제 학습자가 가장 오래 사용하는 격자 작업대보다 입구 설명과 진행 목록이 먼저 공간을 차지한다. 이는 기능 실패는 아니지만, “놓고 비교한다”는 핵심 제품 경험을 일반적인 폼/문서 UI와 구분하기 어렵게 만든다.

## 잘 작동하는 점

1. 입구 문구와 `docs/content-review.md`의 학습 계약이 일치한다. 넓이=채운 칸, 둘레=바깥 변이라는 설명이 실제 판정 함수와 연결된다.
2. 셀은 `aria-pressed`와 텍스트 이름을 가진 버튼이고 방향키 이동을 제공한다. 색만으로 선택을 표현하지 않고 체크 아이콘과 패턴을 함께 사용한다.
3. 오답을 즉시 정답 문자열로 덮지 않고 `FeedbackPanel`의 근거 문장·수정 기회·오개념 방지 문구로 회복시킨다. 결과 화면도 점수·순위·이름을 만들지 않는다.

## 우선순위 이슈

### [P1] 입구의 핵심 시작 행동이 긴 설명 뒤에 묻힌다

- 위치: `src/features/boundary-studio/EntranceScreen.tsx` 11~76행, `.entrance__start`
- 영향: 첫 방문 학생은 제목과 목표를 읽은 뒤 6개 미션 목록·활동 정보·이미지를 지나야 `활동 시작하기`를 만난다. “무엇을 하고 무엇을 누를지”가 첫 화면에서 결정되지 않아 시작 지연이 생긴다.
- 수정: 첫 뷰포트에 목적 문장, 작은 격자 시각, 2~3개의 학습 결과, `활동 시작하기`를 함께 배치한다. 전체 미션 목록과 저장 안내는 같은 화면의 보조 영역으로 남기되 CTA보다 먼저 경쟁하지 않게 한다.
- 수용 기준: 320×568와 375×812에서 제목·학습 메커니즘·시작 버튼이 첫 흐름 안에 보인다.
- 권장 명령: `$impeccable onboard`, `$impeccable layout`

### [P1] 현재 단계의 작업보다 문서형 헤더와 진행 목록이 먼저 읽힌다

- 위치: `src/app/App.tsx` 56~76행, `src/components/ProgressSteps.tsx`, `src/features/boundary-studio/MissionScreen.tsx` 31~48행
- 영향: 미션 화면은 `미션 1/6`, 전체 미션명 목록, 장면 설명, 기억할 것을 차례로 보여 준 뒤 실제 프롬프트와 작업대에 도달한다. 진행 정보는 필요하지만 학생이 당장 해야 할 행동과 같은 시각적 무게를 가져 작업대의 주의를 분산시킨다.
- 수정: 현재 미션/현재 단계/한 문장 목표를 하나의 상단 task strip으로 묶고, 전체 6개 미션은 축약된 진행 rail로 낮춘다. 프롬프트와 작업대가 첫 번째 주요 표면이 되게 한다. 현재 단계는 색·굵기·아이콘·텍스트를 함께 사용한다.
- 수용 기준: 미션 화면에서 3초 안에 “지금 할 일”과 주요 CTA를 찾을 수 있고, 진행 정보가 현재 행동을 밀어내지 않는다.
- 권장 명령: `$impeccable distill`, `$impeccable layout`

### [P1] 비교·결과 정보가 좁은 화면에서 표 중심으로 조밀해질 위험이 있다

- 위치: `src/features/boundary-studio/ComparePanel.tsx` 36~60행, `src/features/report/LearningReport.tsx` 25~89행, `.compare-table`, `.report-table`
- 영향: 긴 한글 근거 문장과 3~4열 표는 320~375px에서 셀 폭을 빠르게 소모한다. 수치 비교가 핵심인데 학생이 열 제목과 기록을 오가며 읽어야 하고, 결과 화면의 큰 기록 표는 다음 학습 행동을 아래로 밀 수 있다.
- 수정: 비교 화면은 수치 카드를 “넓이/둘레” 행으로 먼저 보여 주고 표는 보조 증거로 유지한다. 결과 화면은 미션별 요약 카드와 접히지 않는 핵심 결론을 먼저 두고, 인쇄용 표는 `overflow-wrap`, 열 우선순위, 인쇄 스타일을 별도로 다듬는다. 수평 스크롤을 복구 수단으로 삼지 않는다.
- 수용 기준: 375px에서 두 도형의 넓이·둘레 관계와 다음 버튼이 모두 읽히며 `scrollWidth <= clientWidth`다.
- 권장 명령: `$impeccable adapt`, `$impeccable distill`

### [P2] 같은 기능의 버튼이 서로 다른 시각 규칙을 가진다

- 위치: `src/components/ActionButton.tsx`, `PredictPanel.tsx`, `ComparePanel.tsx`, `workbench.css`의 `.trace-controls__buttons`/`.predict-panel__actions button`
- 영향: `ActionButton`에는 공통 variant와 `gi-pulse`가 있지만 예측·비교·경계 보기·스테퍼는 별도 native button CSS를 사용한다. 학생은 어떤 버튼이 단계 완료 행동인지, 어떤 버튼이 보조 도구인지 매번 해석해야 한다.
- 수정: 공통 버튼 토큰(높이·border·hover·pressed·disabled·focus)을 만들고 단계 완료 CTA만 primary로 연결한다. 보조 도구는 secondary/quiet 규칙으로 낮춘다. 기존 텍스트 레이블과 키보드 동작은 유지한다.
- 수용 기준: hover/active/focus-visible/disabled가 모든 버튼에서 일관되고, `gi-pulse`는 `BUILD`/`DESIGN`의 필수 행동에만 남는다.
- 권장 명령: `$impeccable polish`, `$impeccable harden`

### [P2] 상태 토큰과 표면 구조가 일관되지 않다

- 위치: `src/styles/tokens.css`, `src/styles/app.css`, `src/features/boundary-studio/workbench.css`
- 영향: 토큰은 존재하지만 흰색·경계색·radius·shadow가 파일별로 직접 반복된다. 선택/경고/성공/필수 상태의 의미가 색상과 테두리 규칙에 분산되어 리디자인 시 누락되기 쉽다.
- 수정: semantic surface/state tokens와 공통 elevation을 정의하고 작업대·피드백·결과에만 적용한다. 카드 수를 줄이고 격자 주변의 실제 작업 영역에 깊이와 여백을 집중한다.
- 수용 기준: 컴포넌트 CSS에 임의 raw color가 남지 않고, 상태별 텍스트/패턴/테두리가 함께 유지된다.
- 권장 명령: `$impeccable extract`, `$impeccable colorize`

### [P2] skip link와 main landmark의 직접 진입점이 없다

- 위치: `src/app/App.tsx`의 `<main>`, `src/styles/app.css`
- 영향: 현재 `main`은 landmark이지만 `id`가 없어 키보드 사용자가 헤더 도구를 지나 바로 학습 내용으로 건너뛸 수 없다. 헤더에는 접근성 도구·업데이트·재시작이 함께 있어 단계가 깊어질수록 반복 비용이 커진다.
- 수정: `<a href="#main-content">본문으로 건너뛰기</a>`와 `main id="main-content"`를 추가하고, focus-visible 스타일을 명확하게 한다. 업데이트 내역과 재시작의 위치는 유지하되 현재 단계에 대한 설명을 셸에서 보강한다.
- 수용 기준: 첫 Tab에서 skip link가 보이고 Enter 후 현재 화면의 main 시작점으로 이동한다.
- 권장 명령: `$impeccable audit`, `$impeccable harden`

## 패턴·시스템 관찰

- `.action-button`, `.trace-controls__buttons button`, `.predict-panel__actions button`, `.compare-panel__actions button`이 중복된 버튼 규칙을 가진다.
- `app.css`와 `workbench.css`의 표면은 대부분 1px/2px border + 흰 배경 + 동일 radius다. 이는 정보 구조보다 컴포넌트 상자 수를 먼저 보이게 한다.
- `min-height: 100vh`와 직접 `#ffffff` 사용이 있어 모바일 viewport와 토큰 기반 테마를 리디자인 때 함께 정리해야 한다.
- `ProgressSteps`는 미션 제목 전체를 항상 노출한다. 화면 폭에 따른 현재/완료/남은 단계 정보 우선순위가 없다.

## 이미지·콘텐츠 감사

- `src/assets/generated/bright-grid-design-studio.webp`는 1200×675 WebP로 입구의 일반 개념/장식 자산이다. 숫자·문자·정답·브랜드를 전달하지 않고 `alt=""`로 처리되어 현재 역할은 안전하다.
- `CellGrid.tsx`의 격자·경계·변 번호는 계산 정보이므로 이미지 생성 자산으로 교체하면 안 된다.
- 현재 이미지 생성 API 키가 없어 새 일반 자산은 생성하지 않았다. 기존 자산을 보존하며 자산 장부에 `human review required`와 생성 보류를 기록해야 한다.
- 이미지를 숨겨도 입구·미션·결과를 완주하는 구조는 유지해야 한다.

## 자동·환경 증거

### 통과한 기준선

- `npm run lint`: 통과
- `npm run typecheck`: 통과
- `npm run check:lines`: 49개 파일 모두 500줄 미만
- `npm run build`: 통과, Vite production base `/perimeter-area-boundary-studio/`, WebP·favicon 포함
- `npm run test:run`: 12개 파일, 147개 테스트 통과
- `npm run test:a11y`: 5개 테스트 통과, serious/critical 0건
- axe 실행 중 jsdom의 `HTMLCanvasElement.prototype.getContext` 미구현 stderr가 반복되었으나 테스트 판정은 통과했다. 이를 브라우저 접근성 승인으로 확대하지 않는다.

### pending

- `npm run test:e2e`: 7개 모두 macOS Chromium 시작 단계에서 실패. 앱 assertion에 도달하지 못했고 로그는 `bootstrap_check_in org.chromium.Chromium.MachPortRendezvousServer... Permission denied (1100)`이다.
- 실제 Chromium 스크린샷·콘솔·레이아웃 캡처: 위 환경 실패로 pending. Ubuntu CI 또는 사용자가 승인한 브라우저 세션에서 재실행한다.
- VoiceOver: 의도적으로 실행하지 않음.
- 교과 정확성·어린이 문장 난이도·이미지 권리·실제 태블릿 가독성: 사람 검수 pending.

## 초기 수용 기준으로 승격할 P0/P1

- P0: 없음. 기준선 자동 테스트상 학습 흐름을 차단하는 기능 오류는 확인되지 않았다.
- P1: 입구 CTA의 첫 흐름 노출, 미션 task strip 우선순위, 375px 비교/결과 읽기 구조를 리디자인 수용 기준으로 삼는다.
- P2: 버튼 토큰 통합, skip link, semantic state tokens, min-dvh와 mobile overflow를 구현 후 검증한다.

## 검수 범위 밖 또는 별도 승인

- 점수·순위·학생 식별 입력·서버 저장·외부 API·다크 모드·학생 음성 기능은 추가하지 않는다.
- 사실성·출처가 필요한 새 이미지 생성·교체는 자동 처리하지 않고 사람 검토 대기로 남긴다.
