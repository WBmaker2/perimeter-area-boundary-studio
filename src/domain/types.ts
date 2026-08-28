// 둘레·넓이 경계 설계소의 도메인 계약. 구현 계획 문서 7.1의 타입과 일치한다.
export type MissionId =
  | "shape-area-01"
  | "shape-same-area-02"
  | "shape-same-perimeter-03"
  | "shape-notch-04"
  | "shape-design-05"
  | "shape-boundary-06";

export interface GridCell {
  readonly column: 0 | 1 | 2 | 3 | 4 | 5;
  readonly row: 0 | 1 | 2 | 3 | 4 | 5;
}

export interface GridShape {
  readonly id: string;
  readonly cells: readonly GridCell[];
}

export interface ShapeMetrics {
  readonly area: number;
  readonly perimeter: number;
  readonly connected: boolean;
  readonly holeFree: boolean;
}

export interface ShapeConstraint {
  readonly area?: number;
  readonly perimeter?: number;
  readonly requireConnected: true;
  readonly requireHoleFree: true;
  readonly distinctFromShapeId?: string;
  readonly objective?: "maximize-area";
  readonly optimalArea?: number;
}

export interface ShapeMission {
  readonly id: MissionId;
  readonly starterShapes: readonly GridShape[];
  readonly constraints: readonly ShapeConstraint[];
  readonly acceptedExampleIds: readonly string[];
  readonly sourceNote: string;
  readonly reviewStatus: "pending" | "approved";
  readonly misconceptionGuard: string;
}

export interface ShapeEvaluation {
  readonly accepted: boolean;
  readonly metrics: ShapeMetrics;
  readonly failedConstraintKeys: readonly string[];
  readonly evidenceKeys: readonly string[];
}

export type SessionStep =
  | "INTRO"
  | "PREDICT"
  | "BUILD"
  | "TRACE"
  | "COMPARE"
  | "DESIGN"
  | "REVISE"
  | "REPORT";

export type CompareRelation =
  | "same-area-same-perimeter"
  | "same-area-different-perimeter"
  | "different-area-same-perimeter"
  | "different-area-different-perimeter";

// --- 이하 미션 콘텐츠 확장 타입 ---

export interface PanelSpec {
  readonly panelKey: "A" | "B";
  readonly shapeId: string;
  readonly instruction: string;
  readonly expectedMetrics: ShapeMetrics;
}

export interface ChoiceSpec {
  readonly id: string;
  readonly label: string;
}

export interface CompareChoiceSpec extends ChoiceSpec {
  readonly relation: CompareRelation;
}

export interface EvidenceOption {
  readonly id: string;
  readonly label: string;
}

export interface EvidenceSpec {
  readonly options: readonly EvidenceOption[];
  readonly soundIds: readonly string[];
}

export interface DesignSlotSpec {
  readonly slotId: string;
  readonly label: string;
  readonly instruction: string;
}

export interface StepSpec {
  readonly step: SessionStep;
  readonly prompt: string;
  readonly choices?: readonly ChoiceSpec[];
  readonly compareChoices?: readonly CompareChoiceSpec[];
  readonly evidence?: EvidenceSpec;
}

export interface MissionContent extends ShapeMission {
  readonly title: string;
  readonly scene: string;
  readonly intro: string;
  readonly panels: readonly PanelSpec[];
  readonly steps: readonly StepSpec[];
  readonly designSlots: readonly DesignSlotSpec[];
  readonly examples: readonly GridShape[];
}

// --- 단계 응답과 판단 ---

export type StepResponse =
  | { readonly kind: "predict"; readonly choiceId: string }
  | { readonly kind: "build"; readonly panels: Readonly<Record<string, readonly GridCell[]>> }
  | { readonly kind: "trace"; readonly panels: Readonly<Record<string, number>> }
  | { readonly kind: "compare"; readonly choiceId: string }
  | { readonly kind: "design"; readonly slots: Readonly<Record<string, readonly GridCell[]>> };

export interface StepJudgment {
  readonly accepted: boolean;
  readonly evidenceKeys: readonly string[];
}
