import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { TasksService } from '../tasks/tasks.service.js';

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
try {
  const count = await app.get(TasksService).reindexEmbeddings();
  console.log(`Пересчитано векторов: ${count}`);
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await app.close();
  process.exit();
}
