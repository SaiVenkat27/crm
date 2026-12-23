// Pure mapping from PowerSync's local CRUD queue to Supabase writes.
// Kept free of PowerSync/Supabase imports so it is unit-testable in Node.

export interface CrudLike {
  op: 'PUT' | 'PATCH' | 'DELETE' | string;
  table: string;
  id: string;
  opData?: Record<string, unknown>;
}

export interface SupabaseOp {
  kind: 'upsert' | 'update' | 'delete';
  table: string;
  id: string;
  data: Record<string, unknown>;
}

export function toSupabaseOp(entry: CrudLike): SupabaseOp {
  const { op, table, id, opData = {} } = entry;
  switch (op) {
    case 'PUT':
      return { kind: 'upsert', table, id, data: { ...opData, id } };
    case 'PATCH':
      return { kind: 'update', table, id, data: { ...opData } };
    case 'DELETE':
      return { kind: 'delete', table, id, data: {} };
    default:
      throw new Error(`Unknown CRUD op: ${op}`);
  }
}

// Postgres error classes where the data itself is invalid, so every retry fails:
// 22 = data exception, 23 = integrity violation.
// 42501 (permission denied) is deliberately NOT fatal: it can be caused by server misconfiguration
// (e.g. missing grants), and discarding would silently lose shop data. Those stay queued and
// visible in the sync badge until the server is fixed.
const FATAL_CODE = /^(22...|23...)$/;

export function isFatalUploadError(err: unknown): boolean {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === 'string' && FATAL_CODE.test(code);
}
