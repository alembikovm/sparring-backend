import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Database } from '../src/database/database.js';
import { EmbeddingsService } from '../src/embeddings/embeddings.service.js';
import { createMockDatabase, sentQuery } from './utils/mock-database.js';
import { createMockEmbeddings } from './utils/mock-embeddings.js';

describe('Tasks GraphQL (e2e)', () => {
  let app: INestApplication<App>;
  let mock: ReturnType<typeof createMockDatabase>;

  const taskId = '22222222-2222-4222-8222-222222222222';
  const taskRow = {
    id: taskId,
    user_id: '11111111-1111-4111-8111-111111111111',
    topic: 'React',
    level: 'easy',
    title: 'Counter',
    prompt: 'Make a counter component',
    starter_code: '',
    is_custom: false,
    created_at: new Date('2026-10-13T10:00:00Z'),
  };

  const gql = (query: string, variables?: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post('/graphql')
      .send({ query, variables })
      .expect(200);

  beforeEach(async () => {
    mock = createMockDatabase();
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(Database)
      .useValue(mock.db)
      .overrideProvider(EmbeddingsService)
      .useValue(createMockEmbeddings())
      .compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('tasks', () => {
    it('возвращает только запрошенные поля', async () => {
      mock.executeQuery.mockResolvedValueOnce({ rows: [taskRow] });

      const { body } = await gql('{ tasks { id title createdAt } }');

      expect(body).toEqual({
        data: {
          tasks: [
            {
              id: taskId,
              title: 'Counter',
              createdAt: '2026-10-13T10:00:00.000Z',
            },
          ],
        },
      });
    });

    it('передаёт фильтры и значения по умолчанию в SQL', async () => {
      await gql('query ($topic: String) { tasks(topic: $topic) { id } }', {
        topic: 'Vue',
      });

      const { sql, parameters } = sentQuery(mock.executeQuery);
      expect(sql).toContain('"topic" = $1');
      expect(parameters).toEqual(['Vue', 20, 0]);
    });

    it('отклоняет невалидную тему через ValidationPipe', async () => {
      const { body } = await gql('{ tasks(topic: "Cobol") { id } }');

      expect(body.data).toBeNull();
      expect(body.errors[0].extensions.code).toBe('BAD_REQUEST');
      expect(mock.executeQuery).not.toHaveBeenCalled();
    });
  });

  describe('task', () => {
    it('возвращает задачу по id', async () => {
      mock.executeQuery.mockResolvedValueOnce({ rows: [taskRow] });

      const { body } = await gql(
        'query ($id: ID!) { task(id: $id) { title starterCode isCustom } }',
        { id: taskId },
      );

      expect(body.data.task).toEqual({
        title: 'Counter',
        starterCode: '',
        isCustom: false,
      });
    });

    it('возвращает ошибку со статусом 404, если задачи нет', async () => {
      const { body } = await gql('query ($id: ID!) { task(id: $id) { id } }', {
        id: taskId,
      });

      expect(body.errors[0].extensions).toMatchObject({ status: 404 });
    });
  });
});
