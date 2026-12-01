import { Kysely } from 'kysely';
import type { DB } from './database.types.js';

export class Database extends Kysely<DB> {}
