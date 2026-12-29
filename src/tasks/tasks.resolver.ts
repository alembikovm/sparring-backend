import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import type { Task } from '../database/database.types.js';
import { FindTasksArgs } from './dto/find-tasks.args.js';
import { TaskModel } from './models/task.model.js';
import { TasksService } from './tasks.service.js';

@Resolver(() => TaskModel)
export class TasksResolver {
  constructor(private readonly tasksService: TasksService) {}

  @Query(() => [TaskModel])
  tasks(@Args() args: FindTasksArgs): Promise<Task[]> {
    return this.tasksService.findAll(args);
  }

  @Query(() => TaskModel)
  task(@Args('id', { type: () => ID }) id: string): Promise<Task> {
    return this.tasksService.findOne(id);
  }
}
