import { describe, expect, it } from 'vitest';
import { es } from '../i18n/es';
import { progressBar, requestProgress, settlementProgress } from './progress';

const entry = (fromStatus: number, toStatus: number) => ({
  fromStatus,
  toStatus,
  actor: 'a@fondos.test',
  at: '2026-12-10T10:00:00.000Z',
});

describe('process stage', () => {
  it.each([
    [0, 0, 'active'],
    [1, 1, 'active'],
    [5, 2, 'active'],
    [2, 3, 'done'],
    [3, 0, 'warning'],
    [4, 0, 'danger'],
    [6, 0, 'danger'],
  ])('places request status %i on stage %i', (status, current, tone) => {
    expect(requestProgress(status)).toMatchObject({ current, tone });
  });

  it('keeps a settlement observed by Control at the manager stage', () => {
    expect(settlementProgress(3, 'CONTROL', [])).toMatchObject({ current: 2, tone: 'warning' });
    expect(settlementProgress(3, 'AREA', [])).toMatchObject({ current: 0, tone: 'warning' });
  });

  it('leaves a rejected settlement where it was rejected', () => {
    expect(settlementProgress(4, null, [entry(5, 4)]).current).toBe(1);
    expect(settlementProgress(4, null, [entry(6, 4)]).current).toBe(3);
  });

  it('marks only the current stage and names it after the real status', () => {
    const bar = progressBar(es.process.request, requestProgress(3));
    const current = bar.querySelectorAll('[aria-current="step"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent).toContain(es.requestStatus[3]);
  });
});
