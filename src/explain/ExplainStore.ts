export interface Explanation {
  sessionId: string;
  /** Range start turn id. For a single-turn explanation, equals `endRequestId`. */
  startRequestId: string;
  /** Range end turn id. For a single-turn explanation, equals `startRequestId`. */
  endRequestId: string;
  /** Legacy single-turn alias, kept on single-turn records so older readers still resolve them. */
  requestId?: string;
  content: string;
  createdAt: string;
  modelId?: string;
  partial?: boolean;
  /** Digest of the range's recorded content when generated; a mismatch on serve means it changed. */
  fingerprint?: string;
}

interface ExplainMeta {
  modelId?: string;
  partial?: boolean;
  fingerprint?: string;
}

/** On-disk shape: legacy records may predate range keys (only `requestId`). Normalized on hydrate. */
export type StoredExplanation = Omit<Explanation, "startRequestId" | "endRequestId"> & {
  startRequestId?: string;
  endRequestId?: string;
};

export class ExplainStore {
  private explanations: Explanation[] = [];

  constructor(private readonly onChange: (all: Explanation[]) => void = () => {}) {}

  hydrate(initial: StoredExplanation[]): void {
    this.explanations = initial.map(normalize);
  }

  // ---- range API (a single turn is a range of size one) ----

  setRange(
    sessionId: string,
    startId: string,
    endId: string,
    content: string,
    meta: ExplainMeta = {},
  ): Explanation {
    const existing = this.getRange(sessionId, startId, endId);
    if (existing) {
      existing.content = content;
      existing.createdAt = new Date().toISOString();
      existing.modelId = meta.modelId;
      existing.partial = meta.partial;
      existing.fingerprint = meta.fingerprint;
      this.onChange(this.list());
      return existing;
    }
    const record: Explanation = {
      sessionId,
      startRequestId: startId,
      endRequestId: endId,
      content,
      createdAt: new Date().toISOString(),
      modelId: meta.modelId,
      partial: meta.partial,
      fingerprint: meta.fingerprint,
    };
    if (startId === endId) record.requestId = startId;
    this.explanations.push(record);
    this.onChange(this.list());
    return record;
  }

  getRange(sessionId: string, startId: string, endId: string): Explanation | undefined {
    return this.explanations.find(
      (e) => e.sessionId === sessionId && e.startRequestId === startId && e.endRequestId === endId,
    );
  }

  hasRange(sessionId: string, startId: string, endId: string): boolean {
    return this.getRange(sessionId, startId, endId) !== undefined;
  }

  removeRange(sessionId: string, startId: string, endId: string): void {
    const before = this.explanations.length;
    this.explanations = this.explanations.filter(
      (e) => !(e.sessionId === sessionId && e.startRequestId === startId && e.endRequestId === endId),
    );
    if (this.explanations.length !== before) this.onChange(this.list());
  }

  // ---- single-turn API (delegates to the range API) ----

  set(
    sessionId: string,
    requestId: string,
    content: string,
    meta: ExplainMeta = {},
  ): Explanation {
    return this.setRange(sessionId, requestId, requestId, content, meta);
  }

  get(sessionId: string, requestId: string): Explanation | undefined {
    return this.getRange(sessionId, requestId, requestId);
  }

  has(sessionId: string, requestId: string): boolean {
    return this.hasRange(sessionId, requestId, requestId);
  }

  remove(sessionId: string, requestId: string): void {
    this.removeRange(sessionId, requestId, requestId);
  }

  list(): Explanation[] {
    return [...this.explanations];
  }
}

/** Backfill range endpoints for legacy records that were persisted with only `requestId`. */
function normalize(e: StoredExplanation): Explanation {
  if (e.startRequestId != null && e.endRequestId != null) {
    return { ...e, startRequestId: e.startRequestId, endRequestId: e.endRequestId };
  }
  const id = e.requestId ?? "";
  return { ...e, startRequestId: id, endRequestId: id };
}
