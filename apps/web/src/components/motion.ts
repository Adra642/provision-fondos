/** Downloaded apart so it never delays the first screen. */
const library = () => import('./motion-lib');

/** Starts the download while data is still on its way. */
export function preloadMotion(): void {
  if (canAnimate()) void library();
}

/** False in test environments without the Web Animations API, and when the person opts out. */
function canAnimate(): boolean {
  return (
    typeof document.body.animate === 'function' &&
    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

/** Brings a group of elements in one after another. */
export function staggerIn(elements: HTMLElement[]): void {
  if (!canAnimate() || elements.length === 0) return;
  void library().then(({ animate, stagger }) => {
    animate(elements, { opacity: [0, 1], y: [12, 0] }, { delay: stagger(0.05), duration: 0.3 });
  });
}

/** Counts a whole number up to its value; the exact value is always what stays. */
export function countUp(target: HTMLElement, value: number): void {
  target.textContent = String(value);
  if (!canAnimate() || value === 0) return;
  void library().then(({ animate }) => {
    animate(0, value, {
      duration: 0.6,
      onUpdate: (current) => {
        target.textContent = String(Math.round(current));
      },
      onComplete: () => {
        target.textContent = String(value);
      },
    });
  });
}
