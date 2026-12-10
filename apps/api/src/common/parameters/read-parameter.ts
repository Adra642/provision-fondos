import type { ParameterKey } from '@provision/shared';
import type { TxClient } from '../workflow/workflow-log';

/** Value of a system parameter. Errors: rejects when the parameter does not exist. */
export async function readParameter(db: TxClient, key: ParameterKey): Promise<string> {
  const parameter = await db.parameter.findUniqueOrThrow({ where: { key } });
  return parameter.value;
}
