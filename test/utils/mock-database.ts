import {
  CamelCasePlugin,
  DummyDriver,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
  type CompiledQuery,
  type DatabaseConnection,
  type QueryResult,
} from 'kysely';
import { Database } from '../../src/database/database.js';

type ExecuteQuery = (query: CompiledQuery) => Promise<QueryResult<unknown>>;

export function createMockDatabase() {
  const executeQuery = vi
    .fn<ExecuteQuery>()
    .mockResolvedValue({ rows: [], numAffectedRows: 0n });

  const connection: DatabaseConnection = {
    executeQuery: executeQuery as DatabaseConnection['executeQuery'],
    streamQuery: () => {
      throw new Error('streamQuery не поддерживается мок-базой');
    },
  };

  class MockDriver extends DummyDriver {
    override async acquireConnection() {
      return connection;
    }
  }

  const db = new Database({
    dialect: {
      createAdapter: () => new PostgresAdapter(),
      createDriver: () => new MockDriver(),
      createIntrospector: (kysely) => new PostgresIntrospector(kysely),
      createQueryCompiler: () => new PostgresQueryCompiler(),
    },
    plugins: [new CamelCasePlugin()],
  });

  return { db, executeQuery };
}

export function sentQuery(
  executeQuery: ReturnType<typeof createMockDatabase>['executeQuery'],
  n = 0,
) {
  const query = executeQuery.mock.calls[n]?.[0];
  if (!query) throw new Error(`Запрос #${n} не отправлялся`);
  return { sql: query.sql, parameters: query.parameters };
}
