import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType('Task')
export class TaskModel {
  @Field(() => ID)
  id: string;

  @Field(() => ID)
  userId: string;

  @Field(() => String)
  topic: string;

  @Field(() => String)
  level: string;

  @Field(() => String)
  title: string;

  @Field(() => String)
  prompt: string;

  @Field(() => String)
  starterCode: string;

  @Field(() => Boolean)
  isCustom: boolean;

  @Field(() => Date)
  createdAt: Date;
}
