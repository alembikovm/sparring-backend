import { Module } from '@nestjs/common';
import { EmbeddingsModule } from '../embeddings/embeddings.module.js';
import { TasksService } from './tasks.service.js';
import { TasksController } from './tasks.controller.js';
import { TasksResolver } from './tasks.resolver.js';

@Module({
  imports: [EmbeddingsModule],
  controllers: [TasksController],
  providers: [TasksService, TasksResolver],
})
export class TasksModule {}
