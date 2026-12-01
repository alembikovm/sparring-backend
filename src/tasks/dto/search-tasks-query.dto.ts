import { PickType } from '@nestjs/mapped-types';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { FindTasksQueryDto } from './find-tasks-query.dto.js';

export class SearchTasksQueryDto extends PickType(FindTasksQueryDto, [
  'userId',
  'topic',
  'level',
] as const) {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  q: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  limit: number = 5;
}
