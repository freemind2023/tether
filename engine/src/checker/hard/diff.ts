export interface SignatureDiff {
  added: string[];
  removed: string[];
}

/** Set diff between two signature lists. Order-independent, dedup by exact text match. */
export function diffSignatures(before: string[], after: string[]): SignatureDiff {
  const beforeSet = new Set(before);
  const afterSet = new Set(after);
  return {
    added: after.filter((s) => !beforeSet.has(s)),
    removed: before.filter((s) => !afterSet.has(s)),
  };
}
