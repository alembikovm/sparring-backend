import { ArgsType, Field, ID, Int } from '@nestjs/graphql';
import { IsIn, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import {
  TASK_LEVELS,
  TASK_TOPICS,
  type TaskLevel,
  type TaskTopic,
} from '../../database/database.types.js';

@ArgsType()
export class FindTasksArgs {
  @Field(() => ID, { nullable: true })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsIn(TASK_TOPICS)
  topic?: TaskTopic;

  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsIn(TASK_LEVELS)
  level?: TaskLevel;

  @Field(() => Int, { defaultValue: 20 })
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number;

  @Field(() => Int, { defaultValue: 0 })
  @IsInt()
  @Min(0)
  offset: number;
}
