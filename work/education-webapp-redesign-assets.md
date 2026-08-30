# 전체 리디자인 자산 기록

> 작성일: 2026-08-30
> 대상: `/Volumes/ External Drive 256G/Dev2/codex/perimeter-area-boundary-studio`

## 결론

- 새 이미지 자산은 추가하지 않았다.
- 기존 `src/assets/generated/bright-grid-design-studio.webp`를 입구 화면의 장식용 설계 도면으로 보존했다.
- 이미지 생성 역할은 점검했지만 현재 실행 환경에 `OPENAI_API_KEY`가 없어 새 이미지 생성은 시도하지 않았다.
- 사실·정답·지도·차트·로고를 이미지로 대체하지 않았고, 이미지를 숨겨도 학습 흐름을 완주할 수 있다.

## 보존 자산

| 경로 | 역할 | 접근성 | 권리·검수 근거 |
|---|---|---|---|
| `src/assets/generated/bright-grid-design-studio.webp` | 단위 격자와 경계선을 보여 주는 입구 장식 | `alt=""`, `aria-hidden="true"` | `docs/image-rights-ledger.md`의 자체 제작 벡터 렌더링 기록 |

이번 리디자인에서는 기존 파일을 덮어쓰거나 이름을 바꾸지 않았다. 자산의 의미와 권리는 `docs/image-rights-ledger.md`에서 계속 관리한다.
