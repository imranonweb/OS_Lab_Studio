export type ExplanationTone = "cyan" | "violet" | "green" | "amber" | "coral" | "muted";

export interface ExplanationDetailRow {
  label: string;
  value: string;
  badge?: string;
  tone?: ExplanationTone;
}

export interface StepExplanation {
  stepLabel: string;
  statusLabel: string;
  statusTone: ExplanationTone;
  currentStep: string;
  decisionReason: string;
  calculations: string[];
  learningPoint: string;
  detailedSummary: string;
  detailRows: ExplanationDetailRow[];
}
