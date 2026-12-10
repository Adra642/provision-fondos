import { EntityType, SettlementStatus } from '@provision/shared';
import { Prisma, type PrismaClient } from '../../generated/client';
import { fullName } from '../people/full-name';

/** The client handed to the work of an interactive transaction. */
export type TxClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$extends'
>;

/** Runs the work in one read-committed transaction; row locks serialise concurrent changes. */
export function runReadCommitted<T>(
  prisma: PrismaClient,
  work: (client: TxClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(work, {
    isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  });
}

/** Records one status change of a request or settlement. */
export function addHistory(
  db: TxClient,
  entity: EntityType,
  entityId: number,
  fromStatus: number | null,
  toStatus: number,
  actorId: number,
): Promise<unknown> {
  return db.statusHistory.create({
    data: { entity, entityId, fromStatus, toStatus, actorId },
  });
}

/** Records an observation made on a request or settlement. */
export function addObservation(
  db: TxClient,
  entity: EntityType,
  entityId: number,
  authorId: number,
  text: string,
): Promise<unknown> {
  return db.observation.create({ data: { entity, entityId, authorId, text } });
}

/**
 * Creates a settlement in Editing and logs its first status: on delivery, and again after a
 * rejection (decision 0004). Errors: the unique index fails while another one is not Rejected.
 */
export async function openSettlement(
  db: TxClient,
  requestId: number,
  creatorId: number,
): Promise<number> {
  const settlement = await db.settlement.create({ data: { requestId, creatorId } });
  await addHistory(
    db,
    EntityType.Settlement,
    settlement.id,
    null,
    SettlementStatus.Editing,
    creatorId,
  );
  return settlement.id;
}

/** Status history and observations of a record, oldest first, with the people's names. */
export async function timeline(db: TxClient, entity: EntityType, entityId: number) {
  const query = { where: { entity, entityId }, orderBy: { id: 'asc' as const } };
  const [history, observations] = await Promise.all([
    db.statusHistory.findMany(query),
    db.observation.findMany(query),
  ]);
  const people = await db.person.findMany({
    where: {
      id: { in: [...history.map((h) => h.actorId), ...observations.map((o) => o.authorId)] },
    },
  });
  const names = new Map(people.map((person) => [person.id, fullName(person)]));
  return {
    history: history.map((entry) => ({
      id: entry.id,
      fromStatus: entry.fromStatus,
      toStatus: entry.toStatus,
      actor: names.get(entry.actorId) ?? '',
      at: entry.createdAt.toISOString(),
    })),
    observations: observations.map((entry) => ({
      id: entry.id,
      author: names.get(entry.authorId) ?? '',
      text: entry.text,
      reply: entry.reply,
      at: entry.createdAt.toISOString(),
    })),
  };
}
