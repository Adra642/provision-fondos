import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import {
  RequestAction as Action,
  ParameterKey,
  type RequestAction,
  type RequestDetail,
  type RequestInput,
  type RequestOptions,
  RequestStatus,
  type RequestSummary,
} from '@provision/shared';
import type { CurrentUser } from '../../auth/auth.types';
import { readScopeFor } from '../../auth/read-scope.policy';
import {
  addDays,
  Clock,
  currentPeriod,
  toDateString,
  todayInMadrid,
} from '../../common/time/clock';

import { BudgetAvailabilityPolicy } from './budget-availability.policy';
import { allowedActions, canMoveFrom, isActor, transitionFor } from './request-transitions';
import { type RequestRow, RequestsRepository, type RequestsTx } from './requests.repository';

const ACTIONS_THAT_NEED_ATTENTION: readonly RequestAction[] = [
  Action.Approve,
  Action.Authorize,
  Action.Deliver,
];

/**
 * Business rules of the funds request lifecycle (docs/dominio.md section 2).
 * Every transition runs in one transaction that re-reads the row with a lock and checks
 * scope (404), actor (403), state (409) and business rules (422), in that order.
 */
@Injectable()
export class RequestsService {
  private readonly budgetPolicy = new BudgetAvailabilityPolicy();

  constructor(
    private readonly repository: RequestsRepository,
    private readonly clock: Clock,
  ) {}

  /** Lists what the person may read; `inbox` keeps only requests waiting for their action. */
  async list(user: CurrentUser, inbox: boolean): Promise<RequestSummary[]> {
    const rows = await this.repository.list(readScopeFor(user));
    const summaries = rows.map((row) => this.toSummary(row, user));
    if (!inbox) return summaries;
    return summaries.filter((summary) => this.needsAttention(user, summary));
  }

  /** Errors: 404 when the request does not exist or is outside the person's scope. */
  async get(user: CurrentUser, id: number): Promise<RequestDetail> {
    const row = await this.repository.findVisible(id, readScopeFor(user));
    if (!row) throw new NotFoundException('Request not found');
    return this.toDetail(row, user);
  }

  /** Lines the person can choose and the maximum number of days for spending. */
  async options(user: CurrentUser): Promise<RequestOptions> {
    const maxSpendDays = await this.repository.intParameter(ParameterKey.MaxSpendDays);
    if (user.departmentId === null) return { maxSpendDays, lines: [] };
    const lines = await this.repository.lineOptions(
      currentPeriod(this.clock.now()),
      user.departmentId,
    );
    return {
      maxSpendDays,
      lines: lines.map((line) => ({
        breakdownId: line.breakdownId,
        lineId: line.lineId,
        label: `${line.line.breakdown.name} · ${line.line.name}`,
      })),
    };
  }

  /**
   * Creates a request in Editing for the signed-in General user.
   * Errors: 422 when the department has no manager, days exceed the maximum or the line
   * is not in the department's budget.
   */
  async create(user: CurrentUser, input: RequestInput): Promise<RequestDetail> {
    if (user.departmentId === null) throw new ForbiddenException('No department');
    const department = await this.repository.departmentWithManager(user.departmentId);
    if (!department?.managerId) {
      throw new UnprocessableEntityException('Your department has no manager yet');
    }
    await this.assertRules(user.departmentId, input);
    const today = todayInMadrid(this.clock.now());
    const row = await this.repository.create({
      title: input.title,
      description: input.description,
      amount: input.amount,
      requesterId: user.personId,
      breakdownId: input.breakdownId,
      lineId: input.lineId,
      neededDate: new Date(input.neededDate),
      spendDays: input.spendDays,
      requestDate: today,
    });
    await this.repository.runInTransaction((tx) =>
      tx.addHistory(row.id, null, RequestStatus.Editing, user.personId),
    );
    return this.toDetail(row, user);
  }

  /**
   * Edits a request in Editing or Observed. An Observed request returns to Editing and the
   * optional reply is stored on the last observation.
   * Errors: 403 not the requester, 409 wrong state, 422 broken rule.
   */
  async update(user: CurrentUser, id: number, input: RequestInput): Promise<RequestDetail> {
    await this.run(user, id, Action.Edit, async (tx, row) => {
      await this.assertRules(row.requester.departmentId, input);
      await tx.update(id, {
        title: input.title,
        description: input.description,
        amount: input.amount,
        breakdownId: input.breakdownId,
        lineId: input.lineId,
        neededDate: new Date(input.neededDate),
        spendDays: input.spendDays,
      });
      if (row.status === RequestStatus.Observed) {
        if (input.reply) await tx.replyToLastObservation(id, input.reply);
        return RequestStatus.Editing;
      }
      return null;
    });
    return this.get(user, id);
  }

  /**
   * Runs one of approve, observe, reject, cancel, authorize or deliver.
   * Errors: 404, 403, 409, and 422 (observation missing, insufficient balance).
   */
  async perform(
    user: CurrentUser,
    id: number,
    action: RequestAction,
    observation?: string,
  ): Promise<RequestDetail> {
    await this.run(user, id, action, async (tx, row, now) => {
      switch (action) {
        case Action.Approve:
          await tx.update(id, { approverId: user.personId, approvedAt: now });
          return RequestStatus.Approved;
        case Action.Observe:
          if (!observation) throw new UnprocessableEntityException('Observation is required');
          await tx.addObservation(id, user.personId, observation);
          return RequestStatus.Observed;
        case Action.Reject:
          return RequestStatus.Rejected;
        case Action.Cancel:
          return RequestStatus.Cancelled;
        case Action.Authorize:
          await this.authorize(tx, row, user, now);
          return RequestStatus.Authorized;
        case Action.Deliver:
          await this.deliver(tx, row, user, now);
          return RequestStatus.Delivered;
        default:
          throw new UnprocessableEntityException('Unsupported action');
      }
    });
    return this.get(user, id);
  }

  private async authorize(
    tx: RequestsTx,
    row: RequestRow,
    user: CurrentUser,
    now: Date,
  ): Promise<void> {
    const departmentId = row.requester.departmentId;
    if (departmentId === null)
      throw new UnprocessableEntityException('Requester has no department');
    const lines = await tx.budgetLines(currentPeriod(now), departmentId);
    const result = this.budgetPolicy.check(row.amount, lines);
    if (!result.sufficient) {
      throw new UnprocessableEntityException({
        message: 'Insufficient budget balance',
        details: { available: result.available.toFixed(2), requested: row.amount.toFixed(2) },
      });
    }
    await tx.update(row.id, { authorizerId: user.personId, authorizedAt: now });
  }

  private async deliver(
    tx: RequestsTx,
    row: RequestRow,
    user: CurrentUser,
    now: Date,
  ): Promise<void> {
    const extraDays = await tx.intParameter(ParameterKey.ExtraSettlementDays);
    const delivery = todayInMadrid(now);
    const maxSpend = addDays(delivery, row.spendDays);
    await tx.update(row.id, {
      payerId: user.personId,
      paidAt: now,
      deliveryDate: delivery,
      maxSpendDate: maxSpend,
      maxSettlementDate: addDays(maxSpend, extraDays),
    });
    await tx.createSettlement(row.id, row.requesterId);
  }

  /** Shared skeleton of every transition: lock, scope, actor, state, apply, history. */
  private async run(
    user: CurrentUser,
    id: number,
    action: RequestAction,
    apply: (tx: RequestsTx, row: RequestRow, now: Date) => Promise<RequestStatus | null>,
  ): Promise<void> {
    const transition = transitionFor(action);
    if (!transition) throw new UnprocessableEntityException('Unknown action');
    const now = this.clock.now();
    await this.repository.runInTransaction(async (tx) => {
      const locked = await tx.lock(id, readScopeFor(user));
      if (!locked?.visible) throw new NotFoundException('Request not found');
      const { row } = locked;
      const facts = {
        status: row.status,
        requesterId: row.requesterId,
        requesterDepartmentId: row.requester.departmentId,
      };
      if (!isActor(transition.actor, user, facts))
        throw new ForbiddenException('Not allowed to do this');
      if (!canMoveFrom(transition, row.status)) {
        throw new ConflictException(`Cannot ${action} a request in status ${row.status}`);
      }
      const newStatus = await apply(tx, row, now);
      if (newStatus === null) return;
      await tx.update(id, { status: newStatus });
      await tx.addHistory(id, row.status, newStatus, user.personId);
    });
  }

  private async assertRules(departmentId: number | null, input: RequestInput): Promise<void> {
    const maxDays = await this.repository.intParameter(ParameterKey.MaxSpendDays);
    if (input.spendDays > maxDays) {
      throw new UnprocessableEntityException(`Spend days cannot exceed ${maxDays}`);
    }
    if (departmentId === null)
      throw new UnprocessableEntityException('Requester has no department');
    const exists = await this.repository.budgetLineExists(
      currentPeriod(this.clock.now()),
      departmentId,
      input.breakdownId,
      input.lineId,
    );
    if (!exists)
      throw new UnprocessableEntityException('The budget line is not in your department budget');
  }

  private needsAttention(user: CurrentUser, summary: RequestSummary): boolean {
    if (summary.allowedActions.some((action) => ACTIONS_THAT_NEED_ATTENTION.includes(action)))
      return true;
    return summary.requester.id === user.personId && summary.status === RequestStatus.Observed;
  }

  private toSummary(row: RequestRow, user: CurrentUser): RequestSummary {
    const department = row.requester.department;
    return {
      id: row.id,
      title: row.title,
      status: row.status,
      amount: row.amount.toFixed(2),
      requestDate: toDateString(row.requestDate),
      requester: { id: row.requesterId, name: fullName(row.requester) },
      department: department ? { id: department.id, name: department.name } : null,
      allowedActions: allowedActions(user, {
        status: row.status,
        requesterId: row.requesterId,
        requesterDepartmentId: row.requester.departmentId,
      }),
    };
  }

  private async toDetail(row: RequestRow, user: CurrentUser): Promise<RequestDetail> {
    const extras = await this.repository.detailExtras(row.id);
    const names = new Map(extras.people.map((person) => [person.id, fullName(person)]));
    const date = (value: Date | null) => (value ? toDateString(value) : null);
    return {
      ...this.toSummary(row, user),
      description: row.description,
      breakdownId: row.breakdownId,
      lineId: row.lineId,
      lineName: row.budgetLine.name,
      neededDate: toDateString(row.neededDate),
      spendDays: row.spendDays,
      deliveryDate: date(row.deliveryDate),
      maxSpendDate: date(row.maxSpendDate),
      maxSettlementDate: date(row.maxSettlementDate),
      settlementId: extras.settlementId,
      history: extras.history.map((entry) => ({
        id: entry.id,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        actor: names.get(entry.actorId) ?? '',
        at: entry.createdAt.toISOString(),
      })),
      observations: extras.observations.map((entry) => ({
        id: entry.id,
        author: names.get(entry.authorId) ?? '',
        text: entry.text,
        reply: entry.reply,
        at: entry.createdAt.toISOString(),
      })),
    };
  }
}

function fullName(person: {
  firstName: string | null;
  lastName1: string | null;
  lastName2: string | null;
  email: string;
}): string {
  const name = [person.firstName, person.lastName1, person.lastName2].filter(Boolean).join(' ');
  return name || person.email;
}
