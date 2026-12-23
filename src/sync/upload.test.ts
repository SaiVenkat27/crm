import { describe, expect, it } from 'vitest';
import { isFatalUploadError, toSupabaseOp } from './upload';

describe('toSupabaseOp', () => {
  it('maps PUT to an upsert that includes the id', () => {
    expect(toSupabaseOp({ op: 'PUT', table: 'products', id: 'p1', opData: { name: 'Kurta' } })).toEqual({
      kind: 'upsert',
      table: 'products',
      id: 'p1',
      data: { id: 'p1', name: 'Kurta' },
    });
  });

  it('maps PATCH to an update of only the changed columns', () => {
    expect(toSupabaseOp({ op: 'PATCH', table: 'products', id: 'p1', opData: { name: 'Saree' } })).toEqual({
      kind: 'update',
      table: 'products',
      id: 'p1',
      data: { name: 'Saree' },
    });
  });

  it('maps DELETE to a delete by id', () => {
    expect(toSupabaseOp({ op: 'DELETE', table: 'products', id: 'p1' })).toEqual({
      kind: 'delete',
      table: 'products',
      id: 'p1',
      data: {},
    });
  });
});

describe('isFatalUploadError', () => {
  it.each(['22P02', '23505', '23503'])('treats postgres code %s as fatal (the data itself is invalid)', (code) => {
    expect(isFatalUploadError({ code })).toBe(true);
  });

  it('keeps permission errors (42501) queued: they can come from server misconfiguration, and discarding would lose shop data', () => {
    expect(isFatalUploadError({ code: '42501' })).toBe(false);
  });

  it('treats network errors and unknown errors as retryable', () => {
    expect(isFatalUploadError(new TypeError('Failed to fetch'))).toBe(false);
    expect(isFatalUploadError({ code: 'PGRST301' })).toBe(false);
  });
});
