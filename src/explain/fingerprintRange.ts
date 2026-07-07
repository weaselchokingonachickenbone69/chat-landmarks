import type { ExplainTurnInput } from "./types";
import { fingerprintTurn, djb2 } from "./fingerprintTurn";

/** One member of a range: its stable turn id plus the content the explainer would see. */
export interface RangeMember {
  id: string;
  input: ExplainTurnInput;
}

/**
 * A stable digest for a whole range (group): the ordered member ids paired with each member's
 * `fingerprintTurn` digest. Changes when any member's recorded content changes, or when the member
 * set / ordering / range changes; like `fingerprintTurn`, it is unaffected by post-prompt file drift.
 */
export function fingerprintRange(members: RangeMember[]): string {
  const canonical = members.map((m) => m.id + "\u0001" + fingerprintTurn(m.input)).join("\u0000");
  return djb2(canonical);
}
