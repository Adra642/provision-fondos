import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

const token = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export interface Bars {
  labels: string[];
  values: number[];
  format(value: number): string;
}

/**
 * Horizontal single-series bars in the theme's colors. Returns a cleanup, or nothing where
 * there is no canvas to draw on.
 */
export function drawBars(canvas: HTMLCanvasElement, data: Bars): (() => void) | undefined {
  if (!canvas.getContext('2d')) return undefined;
  const text = token('--color-muted');
  const chart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        {
          data: data.values,
          backgroundColor: token('--color-accent'),
          borderRadius: 4,
          maxBarThickness: 22,
        },
      ],
    },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      plugins: {
        tooltip: { callbacks: { label: (item) => data.format(Number(item.raw)) } },
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: { color: text, precision: 0 },
          grid: { color: token('--color-line') },
        },
        y: { ticks: { color: text }, grid: { display: false } },
      },
    },
  });
  return () => chart.destroy();
}
