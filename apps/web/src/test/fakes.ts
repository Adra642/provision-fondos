import type { MeResponse } from '@provision/shared';
import { createApiClient } from '../api/client';
import type { AuthResult, AuthService, OAuthProvider } from '../auth/auth';
import type { View } from '../router/router';

/** In-memory AuthService for tests. */
export class FakeAuth implements AuthService {
  signedIn = false;
  token: string | null = null;
  calls: string[] = [];
  nextResult: AuthResult = { ok: true };
  private listeners = new Set<(signedIn: boolean) => void>();

  async getAccessToken() {
    return this.token;
  }
  async hasSession() {
    return this.signedIn;
  }
  async signInWithPassword(email: string, password: string) {
    this.calls.push(`password:${email}:${password}`);
    return this.nextResult;
  }
  async signUp(email: string, password: string) {
    this.calls.push(`signup:${email}:${password}`);
    return this.nextResult;
  }
  async signInWithOAuth(provider: OAuthProvider) {
    this.calls.push(`oauth:${provider}`);
    return this.nextResult;
  }
  async signOut() {
    this.calls.push('signout');
    this.setSession(false);
  }
  async requestPasswordReset(email: string) {
    this.calls.push(`reset:${email}`);
    return this.nextResult;
  }
  async updatePassword(password: string) {
    this.calls.push(`password-change:${password}`);
    return this.nextResult;
  }
  onChange(listener: (signedIn: boolean) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  /** Simulates the provider starting or ending a session. */
  setSession(signedIn: boolean) {
    this.signedIn = signedIn;
    this.token = signedIn ? 'token-123' : null;
    for (const listener of this.listeners) listener(signedIn);
  }
}

export function meFixture(overrides: Partial<MeResponse> = {}): MeResponse {
  return {
    id: 1,
    email: 'usuario@fondos.test',
    fullName: 'Ulises Comercial Perez',
    active: true,
    department: { id: 3, name: 'COMERCIAL' },
    roles: ['GENERAL'],
    hasSettlements: true,
    ...overrides,
  };
}

/** Fetch replacement that answers GET /me with the given status and body. */
export function fetchReturning(status: number, body: unknown): typeof fetch {
  return (async () =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;
}

/** Flushes pending promises and timers. */
export const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

export interface RecordedCall {
  method: string;
  path: string;
  body: unknown;
}

type Answer = { status: number; body?: unknown };
type Route = (call: RecordedCall) => Answer | undefined;

/**
 * ApiClient backed by a routing function; records every call so tests can assert on the
 * requests the views send. A missing answer is a test error (status 500).
 */
export function createRecordingApi(route: Route) {
  const calls: RecordedCall[] = [];
  const fetchImpl = (async (url: string, init?: RequestInit) => {
    const call: RecordedCall = {
      method: init?.method ?? 'GET',
      path: String(url).replace('http://api.test', ''),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    calls.push(call);
    const answer = route(call) ?? {
      status: 500,
      body: { statusCode: 500, error: 'x', message: 'unrouted' },
    };
    return new Response(answer.status === 204 ? null : JSON.stringify(answer.body ?? null), {
      status: answer.status,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  const api = createApiClient({
    baseUrl: 'http://api.test',
    getToken: async () => 'tok',
    fetchImpl,
  });
  return { api, calls };
}

export function requestSummaryFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: 7,
    title: 'Viaje a cliente',
    status: 0,
    amount: '300.00',
    requestDate: '2026-12-07',
    requester: { id: 1, name: 'Ulises Comercial Perez' },
    department: { id: 3, name: 'COMERCIAL' },
    allowedActions: [],
    ...overrides,
  };
}

export function requestDetailFixture(overrides: Record<string, unknown> = {}) {
  return {
    ...requestSummaryFixture(),
    description: 'Visita comercial',
    breakdownId: 1,
    lineId: 1,
    lineName: 'Transporte',
    neededDate: '2026-12-20',
    spendDays: 5,
    deliveryDate: null,
    maxSpendDate: null,
    maxSettlementDate: null,
    settlementId: null,
    history: [
      { id: 1, fromStatus: null, toStatus: 0, actor: 'Ulises', at: '2026-12-07T10:00:00.000Z' },
    ],
    observations: [],
    ...overrides,
  };
}

export function settlementSummaryFixture(overrides: Record<string, unknown> = {}) {
  return {
    id: 12,
    requestId: 7,
    requestTitle: 'Viaje a cliente',
    requestAmount: '300.00',
    status: 0,
    observationOrigin: null,
    requester: { id: 1, name: 'Ulises Comercial Perez' },
    department: { id: 3, name: 'COMERCIAL' },
    date: '2026-12-07',
    overdue: false,
    allowedActions: [],
    ...overrides,
  };
}

export function settlementLineFixture(overrides: Record<string, unknown> = {}) {
  return {
    lineNumber: 1,
    documentTypeId: 1,
    documentTypeName: 'Factura',
    isRefund: false,
    documentNumber: 'F-2026-001',
    documentDate: '2026-12-08',
    outsideWindow: false,
    totalAmount: '121.00',
    vatAmount: '21.00',
    status: 0,
    budget: null,
    expenseTypeId: 1,
    expenseTypeName: 'Transporte',
    description: 'Taxi',
    hasReceipt: false,
    ...overrides,
  };
}

export function settlementDetailFixture(overrides: Record<string, unknown> = {}) {
  return {
    ...settlementSummaryFixture(),
    maxSpendDate: '2026-12-12',
    maxSettlementDate: '2026-12-22',
    canEditLines: false,
    lines: [],
    totals: { expenses: '0.00', refunds: '0.00', requestAmount: '300.00', difference: '-300.00' },
    closing: { result: 'OUT_OF_LIMIT', amount: '300.00', limit: '100.00' },
    entries: [],
    assignmentLines: [],
    history: [
      { id: 1, fromStatus: null, toStatus: 0, actor: 'Ulises', at: '2026-12-07T10:00:00.000Z' },
    ],
    observations: [],
    ...overrides,
  };
}

export function settlementOptionsFixture() {
  return {
    documentTypes: [
      { id: 1, name: 'Factura', hasVat: true, isRefund: false },
      { id: 2, name: 'Boleta', hasVat: false, isRefund: false },
      { id: 3, name: 'Ingreso de dinero', hasVat: false, isRefund: true },
    ],
    expenseTypes: [{ id: 1, name: 'Transporte', defaultDescription: 'Desplazamiento' }],
  };
}

const emptyBreakdown = { count: 0, amount: '0.00' };

export function dashboardFixture(overrides: Record<string, unknown> = {}) {
  return {
    executed: { settlements: 2, amount: '640.00' },
    inProgress: { requests: 3, settlements: 1, amount: '900.00' },
    observed: { requests: 1, settlements: 2 },
    cancelled: { requests: 4 },
    rejected: { requests: 1, settlements: 1 },
    reimbursements: { count: 1, amount: '50.00' },
    deductions: { count: 1, amount: '25.00' },
    ...overrides,
  };
}

export function requestsReportFixture() {
  return {
    total: { count: 2, amount: '500.00' },
    byStatus: [{ status: 0, count: 2, amount: '500.00' }],
    byDepartment: [{ departmentId: 3, name: 'COMERCIAL', count: 2, amount: '500.00' }],
    byLine: [
      {
        breakdownId: 1,
        lineId: 1,
        label: 'Gastos de viaje · Transporte',
        count: 2,
        amount: '500.00',
      },
    ],
  };
}

export function settlementsReportFixture() {
  return {
    total: { count: 1, amount: '300.00' },
    byStatus: [{ status: 2, count: 1, amount: '300.00' }],
    byDepartment: [{ departmentId: 3, name: 'COMERCIAL', count: 1, amount: '300.00' }],
    byLine: [
      {
        breakdownId: 1,
        lineId: 1,
        label: 'Gastos de viaje · Transporte',
        count: 1,
        amount: '300.00',
      },
    ],
    reimbursements: emptyBreakdown,
    deductions: emptyBreakdown,
  };
}

/** Empties the document and gives the view under test a fresh element to render into. */
export function mountContainer(): HTMLElement {
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  return container;
}

/** Renders a view against a recording API and waits for its first load. */
export async function openView(
  container: HTMLElement,
  view: (api: ReturnType<typeof createRecordingApi>['api']) => View,
  route: Route,
  params: Record<string, string> = {},
  navigate: (path: string) => void = () => {},
) {
  const recorder = createRecordingApi(route);
  view(recorder.api)(container, { path: '/', params, navigate });
  await settle();
  return recorder;
}
