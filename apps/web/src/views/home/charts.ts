import type { RequestsReport, SettlementsReport } from '@provision/shared';
import { formatMoney, requestStatusLabel, settlementStatusLabel } from '../../components/format';
import { renderTable } from '../../components/table';
import { cardClass } from '../../components/ui';
import { el } from '../../dom';
import { es } from '../../i18n/es';
import { THEME_EVENT } from '../../state/theme';
import type { Bars } from './draw-bars';

const c = es.home.charts;

interface ChartSpec extends Bars {
  title: string;
  unit: string;
}

/** Which charts the reports can fill; one with nothing to compare is left out. */
function specs(requests: RequestsReport, settlements: SettlementsReport | null): ChartSpec[] {
  const count = { unit: es.reports.count, format: String };
  // Number() only places the bar; every shown amount is formatted from it, never added up.
  const money = {
    unit: es.reports.amount,
    format: (value: number) => formatMoney(String(value)),
  };
  const found: ChartSpec[] = [
    {
      title: c.requestsByStatus,
      ...count,
      labels: requests.byStatus.map((r) => requestStatusLabel(r.status)),
      values: requests.byStatus.map((r) => r.count),
    },
    {
      title: c.settlementsByStatus,
      ...count,
      labels: settlements?.byStatus.map((r) => settlementStatusLabel(r.status)) ?? [],
      values: settlements?.byStatus.map((r) => r.count) ?? [],
    },
    {
      title: c.amountByLine,
      ...money,
      labels: requests.byLine.map((r) => r.label),
      values: requests.byLine.map((r) => Number(r.amount)),
    },
  ];
  // A single department is not a comparison.
  if (requests.byDepartment.length > 1) {
    found.push({
      title: c.amountByDepartment,
      ...money,
      labels: requests.byDepartment.map((r) => r.name),
      values: requests.byDepartment.map((r) => Number(r.amount)),
    });
  }
  return found.filter((spec) => spec.values.length > 0);
}

/**
 * Chart cards for the roles that supervise others. The chart library is downloaded only
 * when one is drawn, and each chart carries its figures as a table for screen readers.
 */
export function buildCharts(
  requests: RequestsReport,
  settlements: SettlementsReport | null,
): { element: HTMLElement; destroy(): void } {
  let disposed = false;
  const stops = new Map<HTMLCanvasElement, () => void>();
  const redraws: (() => void)[] = [];
  const cards = specs(requests, settlements).map((spec) => {
    const canvas = el('canvas', { attrs: { 'aria-hidden': 'true' } });
    const draw = (): void => {
      void import('./draw-bars').then(({ drawBars }) => {
        if (disposed) return;
        stops.get(canvas)?.();
        const stop = drawBars(canvas, spec);
        if (stop) stops.set(canvas, stop);
      });
    };
    redraws.push(draw);
    draw();
    const rows = spec.labels.map((label, i) => ({ label, value: spec.values[i] ?? 0 }));
    return el('section', { class: `${cardClass} min-w-0` }, [
      el('h3', { class: 'pb-2 font-medium', text: spec.title }),
      el('div', { class: 'relative h-56' }, [canvas]),
      el('div', { class: 'sr-only' }, [
        renderTable(
          [
            { header: spec.title, cell: (row: (typeof rows)[number]) => row.label },
            { header: spec.unit, cell: (row) => spec.format(row.value) },
          ],
          rows,
          es.reports.empty,
        ),
      ]),
    ]);
  });
  const redraw = (): void => {
    for (const draw of redraws) draw();
  };
  window.addEventListener(THEME_EVENT, redraw);
  return {
    element: el('div', { class: 'grid gap-3 xl:grid-cols-2' }, cards),
    destroy() {
      disposed = true;
      window.removeEventListener(THEME_EVENT, redraw);
      for (const stop of stops.values()) stop();
    },
  };
}
