# 둘레·넓이 경계 설계소

초등 5~6학년 수학 활동용 정적 웹 앱입니다. 학생은 단위 정사각형 격자에서 넓이(채운 칸 수)와 둘레(바깥 단위 변의 수)를 각각 계산하고, 같은 넓이·다른 둘레와 같은 둘레·다른 넓이의 도형을 직접 설계하며 두 양의 관계를 근거로 설명합니다.

- 로그인, 서버 저장, 외부 요청, 쿠키, localStorage가 없습니다. 학생 응답은 탭 메모리에만 있으며 새로고침하면 사라집니다.
- 6개의 검수된 고정 미션만 제공하며 런타임 무작위 생성은 없습니다.
- 라이트 모드 고정, 320px 이상 반응형, 키보드·터치·마우스 동등 조작, 축소 모션 대체를 지원합니다.

## 개발

```bash
npm install
npm run dev        # http://localhost:5173
npm run verify     # lint + typecheck + check:lines + build + test:run + test:a11y + test:e2e
```

처음 E2E를 실행하기 전에 `npx playwright install chromium`이 필요합니다.

## 주요 스크립트

| 스크립트 | 역할 |
|---|---|
| `npm run lint` | ESLint 검사 |
| `npm run typecheck` | TypeScript 정적 검사 |
| `npm run test:run` | 단위·컴포넌트·접근성 테스트(Vitest) |
| `npm run test:a11y` | 자동 axe 접근성 테스트 |
| `npm run test:e2e` | Playwright 학습 흐름 검증 |
| `npm run check:lines` | TS·TSX·CSS 500줄 미만 강제 |
| `npm run build` | production 빌드(base `/perimeter-area-boundary-studio/`) |
