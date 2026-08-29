# 이미지 권리 장부

이 앱의 모든 로컬 생성 자산과 권리를 기록한다. 자산 파일과 이 장부의 항목은 1:1로 대응하며 `tests/assets/assetManifest.test.ts`가 검사한다.

| 항목 | 내용 |
|---|---|
| 파일명 | `src/assets/generated/bright-grid-design-studio.webp` |
| 프롬프트(설계 의도) | "밝은 색 종이 위 파란 격자와 점무늬로 채운 정사각형들, 굵은 이중 경계선 — 숫자·문자·정답 없는 초등 수학 설계소 일러스트" |
| 생성 방식 | 이미지 생성 모델을 사용하지 않고, 자체 제작 벡터 소스(`scripts/assets-src/bright-grid-design-studio.svg`)를 로컬 스크립트(`scripts/generate-hero.mjs`, sharp)로 WebP 렌더링 |
| 생성일 | 2026-08-29 |
| 사용 위치 | 입구 화면 히어로 이미지(`src/features/boundary-studio/EntranceScreen.tsx`, 장식용 `alt=""`) |
| 권리 | 자체 제작. 외부 이미지·폰트·핫링크 없음. 제3자 권리 없음 |

## 검수 기준

- 이미지 안에 숫자·문자·도형 정답이 없어야 한다.
- 색만으로 정보를 전달하지 않아야 하며, 이미지를 숨겨도 활동을 완주할 수 있어야 한다(장식용 `alt=""`).
- 새 자산을 추가할 때는 이 장부에 같은 형식으로 항목을 추가하고 1:1 검사를 통과해야 한다.
