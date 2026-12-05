import { resolve } from 'node:path';
import { config } from 'dotenv';

/** Loads the repository root `.env` for local development. Hosting platforms inject real variables. */
config({ path: resolve(__dirname, '../../../../.env'), quiet: true });
