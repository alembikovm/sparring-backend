import { sql, type Kysely } from 'kysely';

export async function up(db: Kysely<any>): Promise<void> {
  await sql`create extension if not exists vector`.execute(db);

  await db.schema
    .createTable('task_embeddings')
    .addColumn('task_id', 'uuid', (col) =>
      col.primaryKey().references('tasks.id').onDelete('cascade'),
    )
    .addColumn('embedding', sql`vector(384)`, (col) => col.notNull())
    .addColumn('model', 'text', (col) => col.notNull())
    .addColumn('created_at', 'timestamptz', (col) =>
      col.notNull().defaultTo(sql`now()`),
    )
    .execute();

  await sql`
    create index task_embeddings_embedding_idx
    on task_embeddings using hnsw (embedding vector_cosine_ops)
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await db.schema.dropTable('task_embeddings').execute();
  await sql`drop extension if exists vector`.execute(db);
}
