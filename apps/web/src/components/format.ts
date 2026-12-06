import { es } from '../i18n/es';

const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

/** Formats a decimal string as euros. The web never does arithmetic on money. */
export function formatMoney(value: string): string {
  return money.format(Number(value));
}

/** Formats AAAA-MM-DD as DD/MM/AAAA. */
export function formatDate(value: string | null): string {
  if (!value) return '—';
  const [year, month, day] = value.slice(0, 10).split('-');
  return `${day}/${month}/${year}`;
}

/** Formats an ISO timestamp as a local date and time. */
export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString('es-ES');
}

/** Spanish label of a settlement status code. */
export function settlementStatusLabel(status: number): string {
  return es.settlementStatus[status as keyof typeof es.settlementStatus] ?? String(status);
}

/** Spanish label of a request status code. */
export function requestStatusLabel(status: number): string {
  return es.requestStatus[status as keyof typeof es.requestStatus] ?? String(status);
}
