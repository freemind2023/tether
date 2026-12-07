export type CheckSource = "hard" | "soft";

export type Verdict = "conforms" | "violates" | "abstain";

export interface ConformanceFinding {
  primitiveType: string;
  source: CheckSource;
  verdict: Verdict;
  confidence: number;
  explanation: string;
  filePath?: string;
}

export interface ConformanceResult {
  contractId: string;
  findings: ConformanceFinding[];
  checkedAt: string;
}
