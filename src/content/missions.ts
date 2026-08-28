import type {
  GridCell,
  GridShape,
  MissionContent,
  MissionId,
} from "../domain/types";
import { canonicalKey, rect } from "../domain/gridShapeMath";
import { validateMissions } from "./validateContent";

// 6개의 검수된 고정 미션. 런타임 무작위 생성은 없다.
// 모든 정답 판정은 src/domain/gridShapeMath.ts의 순수 함수만 사용한다.

function notchShape(): GridCell[] {
  // rect(3,3)에서 윗줄 가운데 c1r0을 뺀 8셀.
  const removed = new Set(["c1r0"]);
  return rect(3, 3).filter((cell) => !removed.has(`c${cell.column}r${cell.row}`));
}

function shape(id: string, cells: readonly GridCell[]): GridShape {
  return { id, cells };
}

const RELATION_CHOICE_LABELS = [
  { id: "choice-same-same", label: "넓이도 같고 둘레도 같아요", relation: "same-area-same-perimeter" },
  {
    id: "choice-same-different",
    label: "넓이는 같고 둘레는 달라요",
    relation: "same-area-different-perimeter",
  },
  {
    id: "choice-different-same",
    label: "넓이는 다르고 둘레는 같아요",
    relation: "different-area-same-perimeter",
  },
  {
    id: "choice-different-different",
    label: "넓이도 둘레도 달라요",
    relation: "different-area-different-perimeter",
  },
] as const;

function relationCompareChoices() {
  return RELATION_CHOICE_LABELS.map(({ id, label, relation }) => ({ id, label, relation }));
}

function relationPredictChoices(prefix: string) {
  return RELATION_CHOICE_LABELS.map(({ id, label }) => ({ id: `${prefix}-${id}`, label }));
}

const RAW_MISSIONS: MissionContent[] = [
  {
    id: "shape-area-01",
    title: "직사각형 넓이·둘레 세기",
    scene: "가로 3칸, 세로 2칸 직사각형",
    intro: "채운 칸 수가 넓이, 바깥 변 수가 둘레예요. 두 가지를 따로 세어 보세요.",
    starterShapes: [shape("area-01-starter", rect(3, 2))],
    panels: [
      {
        panelKey: "A",
        shapeId: "area-01-starter",
        instruction: "격자에서 가로 3칸, 세로 2칸 직사각형을 모두 채우세요.",
        expectedMetrics: { area: 6, perimeter: 10, connected: true, holeFree: true },
      },
    ],
    steps: [
      {
        step: "PREDICT",
        prompt: "채우기 전에 맞혀 볼까요? 이 도형의 넓이와 둘레는 얼마일 것 같나요?",
        choices: [
          { id: "pred01-area6-perimeter10", label: "넓이 6, 둘레 10" },
          { id: "pred01-area6-perimeter12", label: "넓이 6, 둘레 12" },
          { id: "pred01-area5-perimeter10", label: "넓이 5, 둘레 10" },
          { id: "pred01-area9-perimeter12", label: "넓이 9, 둘레 12" },
        ],
      },
      {
        step: "BUILD",
        prompt: "격자에서 직사각형을 만들고 넓이·둘레 계산을 누르세요.",
        evidence: {
          options: [
            { id: "ev01b1", label: "채운 칸을 하나씩 세어 넓이를 정했어요" },
            { id: "ev01b2", label: "안쪽으로 닿은 변은 빼고 바깥 변만 세어 둘레를 정했어요" },
            { id: "ev01b3", label: "모서리 개수만 세어 넓이를 정했어요" },
          ],
          soundIds: ["ev01b1", "ev01b2"],
        },
      },
      {
        step: "TRACE",
        prompt: "바깥 변을 한 변씩 따라가며 둘레를 세고 숫자를 넣으세요.",
        evidence: {
          options: [
            { id: "ev01t1", label: "바깥 변을 한 바퀴 돌며 모서리마다 새 변으로 세었어요" },
            { id: "ev01t2", label: "같은 변을 두 번 세지 않았어요" },
            { id: "ev01t3", label: "안쪽으로 닿은 변도 둘레에 함께 넣었어요" },
          ],
          soundIds: ["ev01t1", "ev01t2"],
        },
      },
    ],
    designSlots: [],
    constraints: [],
    acceptedExampleIds: [canonicalKey(rect(3, 2))],
    examples: [shape("area-01-example", rect(3, 2))],
    sourceNote: "구현 계획 4.1 고정 fixture(shape-area-01, rect(3,2) area 6·둘레 10) — 2026-08-28 계획 검수",
    reviewStatus: "approved",
    misconceptionGuard: "둘레는 안쪽으로 닿은 변을 세지 않고 바깥 변만 세요. 넓이는 채운 칸 수예요.",
  },
  {
    id: "shape-same-area-02",
    title: "같은 넓이, 다른 둘레",
    scene: "1×6 길쭉이와 2×3 납작이",
    intro: "채운 칸 수가 같아도 모양에 따라 바깥 변 수가 달라지는지 비교해요.",
    starterShapes: [shape("same-area-02-a", rect(6, 1)), shape("same-area-02-b", rect(3, 2))],
    panels: [
      {
        panelKey: "A",
        shapeId: "same-area-02-a",
        instruction: "가로 6칸, 세로 1칸 길쭉한 도형을 채우세요.",
        expectedMetrics: { area: 6, perimeter: 14, connected: true, holeFree: true },
      },
      {
        panelKey: "B",
        shapeId: "same-area-02-b",
        instruction: "가로 3칸, 세로 2칸 납작한 도형을 채우세요.",
        expectedMetrics: { area: 6, perimeter: 10, connected: true, holeFree: true },
      },
    ],
    steps: [
      {
        step: "PREDICT",
        prompt: "두 도형의 넓이와 둘레는 어떨까요? 먼저 맞혀 보세요.",
        choices: relationPredictChoices("pred02"),
      },
      {
        step: "BUILD",
        prompt: "두 판넬에서 도형을 각각 만들고 넓이·둘레 계산을 누르세요.",
        evidence: {
          options: [
            { id: "ev02b1", label: "두 도형 모두 채운 칸이 6칸으로 같아요" },
            { id: "ev02b2", label: "더 길쭉한 도형이 넓이도 더 커요" },
            { id: "ev02b3", label: "바깥 변만 세면 한 줄짜리 도형의 둘레가 더 길어요" },
          ],
          soundIds: ["ev02b1", "ev02b3"],
        },
      },
      {
        step: "TRACE",
        prompt: "두 도형의 바깥 변을 각각 한 변씩 세어 보세요.",
        evidence: {
          options: [
            { id: "ev02t1", label: "안쪽으로 닿은 변을 빼고 바깥 변만 세었어요" },
            { id: "ev02t2", label: "모양이 길쭉할수록 바깥 변이 많아진다는 점을 확인했어요" },
            { id: "ev02t3", label: "넓이가 같으니 둘레도 같을 거라고 정했어요" },
          ],
          soundIds: ["ev02t1", "ev02t2"],
        },
      },
      {
        step: "COMPARE",
        prompt: "계산한 표를 보고 두 도형의 관계를 고르세요.",
        compareChoices: relationCompareChoices(),
        evidence: {
          options: [
            { id: "ev02c1", label: "계산한 넓이끼리, 둘레끼리 각각 비교했어요" },
            { id: "ev02c2", label: "모양이 다르니 넓이도 다르다고 정했어요" },
            { id: "ev02c3", label: "채운 칸 수가 같으면 넓이가 같다는 점을 근거로 고했어요" },
          ],
          soundIds: ["ev02c1", "ev02c3"],
        },
      },
    ],
    designSlots: [],
    constraints: [],
    acceptedExampleIds: [canonicalKey(rect(6, 1)), canonicalKey(rect(3, 2))],
    examples: [shape("same-area-02-example-a", rect(6, 1)), shape("same-area-02-example-b", rect(3, 2))],
    sourceNote: "구현 계획 4.1 고정 fixture(shape-same-area-02): rect(6,1) area 6·둘레 14, rect(3,2) area 6·둘레 10 — 2026-08-28 계획 검수",
    reviewStatus: "approved",
    misconceptionGuard: "모양이 달라도 채운 칸 수(넓이)는 같을 수 있어요. 둘레는 모양에 따라 달라져요.",
  },
  {
    id: "shape-same-perimeter-03",
    title: "같은 둘레, 다른 넓이",
    scene: "1×5 가늘게와 2×4 넓직하게",
    intro: "바깥 변 수가 같은 도형끼리 채운 칸 수를 비교해요.",
    starterShapes: [shape("same-perimeter-03-a", rect(5, 1)), shape("same-perimeter-03-b", rect(4, 2))],
    panels: [
      {
        panelKey: "A",
        shapeId: "same-perimeter-03-a",
        instruction: "가로 5칸, 세로 1칸 가는 도형을 채우세요.",
        expectedMetrics: { area: 5, perimeter: 12, connected: true, holeFree: true },
      },
      {
        panelKey: "B",
        shapeId: "same-perimeter-03-b",
        instruction: "가로 4칸, 세로 2칸 넓직한 도형을 채우세요.",
        expectedMetrics: { area: 8, perimeter: 12, connected: true, holeFree: true },
      },
    ],
    steps: [
      {
        step: "PREDICT",
        prompt: "두 도형의 넓이와 둘레는 어떨까요? 먼저 맞혀 보세요.",
        choices: relationPredictChoices("pred03"),
      },
      {
        step: "BUILD",
        prompt: "두 판넬에서 도형을 각각 만들고 넓이·둘레 계산을 누르세요.",
        evidence: {
          options: [
            { id: "ev03b1", label: "바깥 변이 12개로 같은 두 도형을 나란히 만들었어요" },
            { id: "ev03b2", label: "둘레가 같으면 넓이도 같아요" },
            { id: "ev03b3", label: "채운 칸 수를 각각 세어 넓이가 다른지 확인했어요" },
          ],
          soundIds: ["ev03b1", "ev03b3"],
        },
      },
      {
        step: "TRACE",
        prompt: "두 도형의 바깥 변을 각각 한 변씩 세어 보세요.",
        evidence: {
          options: [
            { id: "ev03t1", label: "두 도형 모두 바깥 변 12개를 한 변씩 세었어요" },
            { id: "ev03t2", label: "바깥 변 수가 같아도 채운 칸 수는 다를 수 있어요" },
            { id: "ev03t3", label: "세로가 낮으니 둘레가 짧을 거라고 정했어요" },
          ],
          soundIds: ["ev03t1", "ev03t2"],
        },
      },
      {
        step: "COMPARE",
        prompt: "계산한 표를 보고 두 도형의 관계를 고르세요.",
        compareChoices: relationCompareChoices(),
        evidence: {
          options: [
            { id: "ev03c1", label: "둘레끼리, 넓이끼리 각각 비교했어요" },
            { id: "ev03c2", label: "둘레가 같으니 넓이도 같다고 정했어요" },
            { id: "ev03c3", label: "채운 칸 수 5와 8을 근거로 넓이가 다르다고 고했어요" },
          ],
          soundIds: ["ev03c1", "ev03c3"],
        },
      },
    ],
    designSlots: [],
    constraints: [],
    acceptedExampleIds: [canonicalKey(rect(5, 1)), canonicalKey(rect(4, 2))],
    examples: [
      shape("same-perimeter-03-example-a", rect(5, 1)),
      shape("same-perimeter-03-example-b", rect(4, 2)),
    ],
    sourceNote: "구현 계획 4.1 고정 fixture(shape-same-perimeter-03): rect(5,1) area 5·둘레 12, rect(4,2) area 8·둘레 12 — 2026-08-28 계획 검수",
    reviewStatus: "approved",
    misconceptionGuard: "둘레가 같아도 채운 칸 수(넓이)는 다를 수 있어요.",
  },
  {
    id: "shape-notch-04",
    title: "홈이 있는 도형 둘레",
    scene: "3×3에서 윗줄 가운데 한 칸을 비운 도형",
    intro: "오목하게 들어간 홈의 노출된 변도 바깥 변이에요.",
    starterShapes: [shape("notch-04-starter", notchShape())],
    panels: [
      {
        panelKey: "A",
        shapeId: "notch-04-starter",
        instruction: "3×3에서 윗줄 가운데 한 칸을 비운 도형을 만드세요.",
        expectedMetrics: { area: 8, perimeter: 14, connected: true, holeFree: true },
      },
    ],
    steps: [
      {
        step: "PREDICT",
        prompt: "홈이 파인 도형의 넓이와 둘레는 얼마일 것 같나요?",
        choices: [
          { id: "pred04-area8-perimeter14", label: "넓이 8, 둘레 14" },
          { id: "pred04-area8-perimeter12", label: "넓이 8, 둘레 12" },
          { id: "pred04-area8-perimeter16", label: "넓이 8, 둘레 16" },
          { id: "pred04-area9-perimeter14", label: "넓이 9, 둘레 14" },
        ],
      },
      {
        step: "BUILD",
        prompt: "홈이 파인 도형을 만들고 넓이·둘레 계산을 누르세요.",
        evidence: {
          options: [
            { id: "ev04b1", label: "비운 칸의 아래변처럼 홈 안에 노출된 변도 바깥 변으로 세었어요" },
            { id: "ev04b2", label: "홈 안쪽 변은 안쪽 변이니까 빼고 세었어요" },
            { id: "ev04b3", label: "채운 칸 8칸을 하나씩 세어 넓이를 정했어요" },
          ],
          soundIds: ["ev04b1", "ev04b3"],
        },
      },
      {
        step: "TRACE",
        prompt: "홈까지 포함해 바깥 변을 한 변씩 세어 보세요.",
        evidence: {
          options: [
            { id: "ev04t1", label: "홈의 세 노출 변을 모두 둘레에 넣었어요" },
            { id: "ev04t2", label: "바깥 테두리만 돌고 홈은 건너뛰었어요" },
            { id: "ev04t3", label: "모서리에서 방향을 바꿀 때마다 새 변으로 세었어요" },
          ],
          soundIds: ["ev04t1", "ev04t3"],
        },
      },
    ],
    designSlots: [],
    constraints: [],
    acceptedExampleIds: [canonicalKey(notchShape())],
    examples: [shape("notch-04-example", notchShape())],
    sourceNote: "구현 계획 4.1 고정 fixture(shape-notch-04): rect(3,3)에서 c1r0 제외, area 8·둘레 14 — 2026-08-28 계획 검수",
    reviewStatus: "approved",
    misconceptionGuard: "오목하게 들어간 홈의 노출된 변도 둘레에 포함돼요. 바깥 변은 볼록한 부분만이 아니에요.",
  },
  {
    id: "shape-design-05",
    title: "넓이 12 설계소",
    scene: "넓이 12칸, 둘레는 서로 다르게",
    intro: "같은 넓이라도 둘레를 다르게 만들 수 있어요. 도형 두 개를 설계하세요.",
    starterShapes: [],
    panels: [],
    steps: [
      {
        step: "DESIGN",
        prompt: "넓이 12칸짜리 연결된 도형 두 개를 만드세요. 두 도형의 둘레는 서로 달라야 해요.",
        evidence: {
          options: [
            { id: "ev05d1", label: "채운 칸이 12칸인지 하나씩 세었어요" },
            { id: "ev05d2", label: "두 도형의 바깥 변 수를 비교했어요" },
            { id: "ev05d3", label: "모양이 다르면 둘레도 반드시 다르다고 생각했어요" },
          ],
          soundIds: ["ev05d1", "ev05d2"],
        },
      },
      {
        step: "REVISE",
        prompt: "계산과 근거를 다시 확인하고 필요하면 한 번 고쳐 보세요. 그대로 확정해도 돼요.",
      },
    ],
    designSlots: [
      { slotId: "design-1", label: "도형 1", instruction: "넓이가 정확히 12칸인 연결된 도형을 만드세요." },
      {
        slotId: "design-2",
        label: "도형 2",
        instruction: "넓이 12칸이면서 도형 1과 바깥 변 수가 다른 도형을 만드세요.",
      },
    ],
    constraints: [
      { area: 12, requireConnected: true, requireHoleFree: true },
      {
        area: 12,
        requireConnected: true,
        requireHoleFree: true,
        distinctFromShapeId: "design-1",
      },
    ],
    acceptedExampleIds: [canonicalKey(rect(4, 3)), canonicalKey(rect(6, 2))],
    examples: [shape("design-example-4x3", rect(4, 3)), shape("design-example-6x2", rect(6, 2))],
    sourceNote: "구현 계획 4.1 고정 fixture(shape-design-05): 승인 예시 rect(4,3) 둘레 14, rect(6,2) 둘레 16 — 조건을 만족하는 모든 구성 승인 — 2026-08-28 계획 검수",
    reviewStatus: "approved",
    misconceptionGuard: "모양이 달라도 둘레가 같을 수 있어요. 둘레를 직접 세어 비교해 보세요.",
  },
  {
    id: "shape-boundary-06",
    title: "둘레 16 탐험",
    scene: "둘레 16으로 가장 큰 넓이 찾기",
    intro: "바깥 변 수가 16개로 같은 도형끼리 넓이를 겨뤄 보세요. 구멍은 없어야 해요.",
    starterShapes: [],
    panels: [],
    steps: [
      {
        step: "DESIGN",
        prompt: "둘레가 정확히 16인 연결 도형으로 넓이를 최대로 키워 보세요.",
        evidence: {
          options: [
            { id: "ev06d1", label: "둘레가 16개인 도형끼리 넓이를 비교했어요" },
            { id: "ev06d2", label: "구멍 없이 뭉친 모양에 가까울수록 넓이가 커져요" },
            { id: "ev06d3", label: "가운데를 파서 구멍을 만들면 넓이가 더 커져요" },
          ],
          soundIds: ["ev06d1", "ev06d2"],
        },
      },
      {
        step: "REVISE",
        prompt: "최대 넓이에 가까워졌는지 확인하고 한 번만 고쳐 볼 수 있어요.",
      },
    ],
    designSlots: [
      {
        slotId: "design-1",
        label: "탐험 도형",
        instruction: "둘레가 정확히 16인 연결 도형으로 넓이를 최대로 만드세요.",
      },
    ],
    constraints: [
      {
        perimeter: 16,
        requireConnected: true,
        requireHoleFree: true,
        objective: "maximize-area",
        optimalArea: 16,
      },
    ],
    // canonical key는 이동을 정규화하므로 9개 평행 이동은 하나의 승인 키로 중복 제거된다.
    acceptedExampleIds: [canonicalKey(rect(4, 4, 0, 0))],
    examples: [
      shape("boundary-example-c0r0", rect(4, 4, 0, 0)),
      shape("boundary-example-c1r0", rect(4, 4, 1, 0)),
      shape("boundary-example-c2r0", rect(4, 4, 2, 0)),
      shape("boundary-example-c0r1", rect(4, 4, 0, 1)),
      shape("boundary-example-c1r1", rect(4, 4, 1, 1)),
      shape("boundary-example-c2r1", rect(4, 4, 2, 1)),
      shape("boundary-example-c0r2", rect(4, 4, 0, 2)),
      shape("boundary-example-c1r2", rect(4, 4, 1, 2)),
      shape("boundary-example-c2r2", rect(4, 4, 2, 2)),
    ],
    sourceNote: "구현 계획 4.1 고정 fixture(shape-boundary-06): 6×6 안 4×4 정사각형 9개 평행 이동이 최적(넓이 16·둘레 16) — 2026-08-28 계획 검수",
    reviewStatus: "approved",
    misconceptionGuard: "둘레가 같아도 넓이는 다를 수 있어요. 둘레 16에서 넓이 16칸이 최대예요.",
  },
];

function deepFreeze<T>(value: T): T {
  if (Array.isArray(value)) {
    value.forEach(deepFreeze);
    Object.freeze(value);
  } else if (value && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

export const MISSIONS: readonly MissionContent[] = deepFreeze(RAW_MISSIONS);
export const MISSION_IDS: readonly MissionId[] = MISSIONS.map((mission) => mission.id);

const contentErrors = validateMissions(MISSIONS);
if (contentErrors.length > 0) {
  throw new Error(`미션 콘텐츠 검증 실패:\n- ${contentErrors.join("\n- ")}`);
}

export function findMission(id: MissionId): MissionContent {
  const mission = MISSIONS.find((candidate) => candidate.id === id);
  if (!mission) throw new Error(`미션을 찾을 수 없습니다: ${id}`);
  return mission;
}

export function getMissionByIndex(index: number): MissionContent {
  const mission = MISSIONS[index];
  if (!mission) throw new Error(`미션 인덱스를 벗어났습니다: ${index}`);
  return mission;
}
