# 둘레·넓이 경계 설계소 디자인 시스템

> 상태: 2026-08-30 전체 리디자인 기준
> 적용 표면: 초등 5~6학년 대상 정적 React 수학 학습 활동
> 제품 모드: Operate — 학생이 격자 도형을 만들고 계산·비교·설계한다.

## 제품 원칙

1. 작업대가 주인공이다. 장식보다 채운 칸과 바깥 경계의 차이를 먼저 보여 준다.
2. 한 화면에는 지금 해야 할 일 하나와 다음 행동 하나가 선명해야 한다.
3. 넓이는 채움 패턴과 칸 수로, 둘레는 굵은 경계선·변 번호·문장으로 함께 표현한다. 색만으로 의미를 전달하지 않는다.
4. 오답은 정답 공개가 아니라 근거와 한 번의 수정 기회로 회복시킨다.
5. 학생의 이름·점수·순위·저장·로그인을 만들지 않는다. 기존 탭 메모리 전용 계약을 유지한다.

## 시각 방향 — 교실 설계 도면 + 자석 타일 작업대

따뜻한 종이 바탕 위에 잉크색 선, 코발트 선택 상태, 주황색 측정 신호를 사용한다. 기존의 평평한 문서형 UI를 대체하되, 이미 검수된 격자·경계·정보 표현은 보존한다.

### 색 토큰

| 토큰 | 값 | 사용 |
|---|---|---|
| `--color-paper` | `#F7F4EC` | 앱 전체 종이 바탕 |
| `--color-surface` | `#FFFEFA` | 작업대·결과 표면 |
| `--color-surface-raised` | `#FFFFFF` | 선택지·대화상자 |
| `--color-ink` | `#172033` | 본문·제목·경계선 |
| `--color-ink-soft` | `#526078` | 보조 문장 |
| `--color-line` | `#D6DCE8` | 일반 선 |
| `--color-line-strong` | `#75829B` | 입력·표·격자 외곽 |
| `--color-primary` | `#2457D6` | 선택·주요 링크·계산 결과 |
| `--color-primary-soft` | `#E7EEFF` | 선택·정보 배경 |
| `--color-signal` | `#C4601A` | 필수 행동·경계 추적·주의 |
| `--color-signal-soft` | `#FFF0DF` | 필수 배지·주의 배경 |
| `--color-success` | `#16704A` | 성공 상태와 근거 |
| `--color-success-soft` | `#E5F5EC` | 성공 배경 |
| `--color-danger` | `#A73535` | 실패/위험 상태 |
| `--color-danger-soft` | `#FBE9E7` | 실패 배경 |
| `--color-focus` | `#173B9A` | 키보드 포커스 |

본문 색상은 `--color-ink`와 표면 대비를 기준으로 하고, 보조색은 16px 본문에서 충분한 대비를 확인한다. 다크 모드와 `prefers-color-scheme` 분기는 추가하지 않는다.

### 글자

- 외부 폰트 요청은 만들지 않는다. `"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif` 순서를 사용한다.
- 제목은 700~800 굵기, `text-wrap: balance`, 짧고 구체적인 문장을 사용한다.
- 본문은 16px 이상, line-height 1.6 이상, 긴 문장은 65ch 안팎으로 제한한다.
- 수치에는 `font-variant-numeric: tabular-nums`를 적용해 비교 행이 흔들리지 않게 한다.
- 화면 제목은 문장형 대소문자 규칙을 따르고, 내부 시스템 ID를 노출하지 않는다.

### 간격·반경·깊이

```css
--space-1: 0.25rem;
--space-2: 0.5rem;
--space-3: 0.75rem;
--space-4: 1rem;
--space-5: 1.25rem;
--space-6: 1.5rem;
--space-8: 2rem;
--space-10: 2.5rem;
--space-12: 3rem;
--radius-sm: 0.5rem;
--radius-md: 0.875rem;
--radius-lg: 1.25rem;
--shadow-soft: 0 0.35rem 0 var(--color-ink), 0 0.7rem 1.5rem rgb(23 32 51 / 0.09);
--shadow-lift: 0 0.2rem 0 var(--color-ink), 0 0.55rem 1rem rgb(23 32 51 / 0.12);
```

작업대와 결과처럼 계층이 있는 표면에만 깊이를 사용한다. 모든 요소를 카드로 감싸지 않고, 내부 요소는 더 작은 반경과 선으로 구분한다.

## 화면 구조

### 앱 셸

- 첫 Tab은 `본문으로 건너뛰기`, 그 다음 브랜드·화면 도우미·업데이트·재시작 순서다.
- 헤더는 얇은 도구 모음으로 유지하고, 학습 내용과 시각적으로 분리한다.
- `main`은 `max-width: 72rem`과 반응형 gutter를 사용한다.
- footer는 저장하지 않음 안내만 남기고 학습 CTA와 경쟁하지 않는다.

### 입구

- 모바일: 제목 → 한 문장 메커니즘 → 작은 도면 이미지 → 목표 3개 → 시작 CTA → 미션/활동 정보.
- 데스크톱: 왼쪽 텍스트/CTA와 오른쪽 도면 이미지의 비대칭 2열. 긴 미션 목록은 하단 보조 영역.
- `활동 시작하기`는 첫 viewport의 우선 행동이며 `gi-pulse`를 사용하지 않는다.

### 미션

- 상단에 `미션 n/6`, 현재 단계, 한 문장 prompt를 task strip으로 묶는다.
- 전체 미션 진행은 현재/완료/남은 상태가 보이는 compact rail로 낮춘다.
- 격자 작업대는 prompt 다음에 온다. 계산 결과와 피드백은 작업대 가까이에 붙인다.
- `넓이·둘레 계산`, `조건 확인`만 primary + `gi-pulse` + reduced-motion 정적 배지를 사용한다.
- `뒤로`는 quiet, `다음`은 상태가 확정된 경우에만 primary다.

### 결과 기록

- 결과 제목과 “무엇을 알아냈는지”를 먼저 보여 주고, 미션별 기록은 같은 시각 언어의 section으로 나눈다.
- 모바일에서는 핵심 요약과 도형 수치를 먼저 읽고, 긴 근거 표는 열이 찌그러지지 않도록 줄바꿈 가능한 구조를 사용한다.
- 인쇄 시에는 흰 배경·검정 텍스트·A4 세로·제어 요소 숨김을 유지한다.

## 컴포넌트 상태 규칙

### 버튼

- 최소 높이 44px, 터치 버튼 사이 8px 이상.
- primary는 `--color-primary`, secondary는 표면+strong line, quiet는 투명 배경이다.
- hover는 색/그림자만 바꾸고 layout을 이동시키지 않는다. active는 짧은 `translateY(1px)`만 허용한다.
- disabled는 opacity만 낮추지 말고 `cursor`, 상태 문장/다음 조건으로 이유를 알 수 있게 한다.
- focus-visible은 3px `--color-focus` 외곽선과 3px offset이다.

### 격자

- 6×6 격자의 셀은 버튼이고 `aria-pressed`, 열·행 이름, 방향키, Enter/Space를 유지한다.
- 선택 셀은 코발트 점무늬 + 체크 표시 + 두꺼운 경계로 표현한다.
- 경계 추적은 굵은 잉크 이중선 + 번호 배지로 표시한다.
- SVG는 계산 정보 표현에만 사용하며 새 사실·수치·정답 이미지를 만들지 않는다.

### 피드백·근거

- 성공은 `--color-success`와 확인 문장, 실패는 `--color-signal` 또는 `--color-danger`와 원인/회복 방법을 함께 사용한다.
- `role="status"`는 상태 변화 한 곳에만 사용하고, 색상만으로 성공/실패를 구분하지 않는다.
- 근거 선택지는 native checkbox/radio를 보존하고 선택 상태를 border/background/text로 동시에 보여 준다.

## 반응형 기준

| 폭 | 규칙 |
|---:|---|
| 320–374px | 1열, 16px gutter, hero 1:1.5 이하, 버튼은 필요한 경우 세로 흐름 |
| 375–767px | 1열 중심, 16~20px gutter, 작업대 표면과 CTA 우선 |
| 768–1023px | 2열 작업대·입구, 진행 rail 유지 |
| 1024px+ | max-width 1152px, 입구 비대칭 2열, 결과 section 여백 확대 |

고정 viewport 높이를 쓰지 않고 `min-height: 100dvh`를 사용한다. `document.documentElement.scrollWidth`가 viewport를 넘지 않게 하고, 브라우저 확대 200%에서도 텍스트가 잘리지 않게 한다.

## 모션

- `--motion-fast: 160ms`, `--motion-base: 240ms`, `--motion-slow: 420ms`를 사용한다.
- 상태 변화는 opacity/transform 중심으로만 움직인다.
- 입구의 비필수 reveal과 CTA의 `gi-pulse`를 분리한다. 화면당 1~2개의 강조만 허용한다.
- `prefers-reduced-motion: reduce`와 앱의 `효과 줄이기`에서는 animation/transition을 끄고, 필수 CTA에는 3px 정적 outline + `필수` 배지를 남긴다.

## 자산·권리 경계

- 현재 로컬 WebP는 일반 개념/장식 자산으로 유지한다. 원본을 덮어쓰지 않는다.
- imagegen은 API 키와 실제 검토가 가능한 경우에만 `-v2` 파일을 생성한다. 이미지 안에 글자·수치·로고·정답을 넣지 않는다.
- 사실성·출처가 필요한 지도·도표·수식·스크린샷은 자동 생성/교체하지 않는다.
- 이미지가 없어도 학습 흐름은 완주되어야 하고, 장식 이미지는 `alt=""`로 둔다.

## 근거와 적용 메모

- `$ui-ux-pro-max` 디자인 시스템 검색: `elementary geometry learning interactive grid classroom tool`, variance 6, motion 3, density 4.
- `$ui-ux-pro-max` 보조 검색: `primary action learning feedback`(product), `light classroom paper blue orange`(color), `playful readable Korean education`(typography), `keyboard focus feedback step progress`(ux), `react accessible interactive grid`(react).
- 검색 결과의 상업용/외부 폰트/다크 모드 제안은 기존 교육·오프라인·라이트 모드 계약과 충돌하므로 채택하지 않았다.
- 초기 감사의 P1(입구 CTA, 현재 행동 위계, 모바일 비교/결과)을 이 기준의 수용 기준으로 승격했다.
