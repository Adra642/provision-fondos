import { describe, expect, it } from 'vitest';
import { RequestStatus, SettlementStatus } from './index';

describe('status codes', () => {
  it('match the codes written in docs/dominio.md', () => {
    expect(RequestStatus.Authorized).toBe(5);
    expect(RequestStatus.Cancelled).toBe(6);
    expect(SettlementStatus.Approved).toBe(1);
    expect(SettlementStatus.Authorized).toBe(2);
    expect(SettlementStatus.SentToControl).toBe(6);
  });
});
