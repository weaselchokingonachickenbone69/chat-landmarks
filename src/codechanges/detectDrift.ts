export type DriftState = "same" | "changed" | "missing";

/**
 * Compare a turn's reconstructed `after` against the file's current on-disk content.
 * `null` disk content means the file is no longer present (deleted/moved since the turn).
 */
export function detectDrift(after: string, currentDiskText: string | null): DriftState {
  if (currentDiskText === null) return "missing";
  return currentDiskText === after ? "same" : "changed";
}
