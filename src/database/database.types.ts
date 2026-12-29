import type { Generated, Insertable, Selectable, Updateable } from 'kysely';

export interface UsersTable {
  id: Generated<string>;
  email: string;
  name: string;
  passwordHash: string | null;
  createdAt: Generated<Date>;
}

export type User = Selectable<UsersTable>;
export type NewUser = Insertable<UsersTable>;

export interface RefreshTokensTable {
  id: Generated<string>;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Generated<Date>;
}

export const TASK_TOPICS = [
  'JavaScript',
  'React',
  'Vue',
  'Angular',
  'Svelte',
  'CSS',
  'TypeScript',
  'Design Patterns',
] as const;
export type TaskTopic = (typeof TASK_TOPICS)[number];

export const TASK_LEVELS = ['easy', 'medium', 'hard'] as const;
export type TaskLevel = (typeof TASK_LEVELS)[number];

export interface TasksTable {
  id: Generated<string>;
  userId: string;
  topic: TaskTopic;
  level: TaskLevel;
  title: string;
  prompt: string;
  starterCode: Generated<string>;
  isCustom: Generated<boolean>;
  createdAt: Generated<Date>;
}

export type Task = Selectable<TasksTable>;
export type NewTask = Insertable<TasksTable>;
export type TaskUpdate = Updateable<TasksTable>;

export interface SubmissionsTable {
  id: Generated<string>;
  taskId: string;
  code: string;
  createdAt: Generated<Date>;
}

export interface EvaluationsTable {
  id: Generated<string>;
  submissionId: string;
  passed: boolean;
  score: number;
  feedback: string;
  tips: Generated<string[]>;
  model: string;
  createdAt: Generated<Date>;
}

export interface TaskEmbeddingsTable {
  taskId: string;
  embedding: string;
  model: string;
  createdAt: Generated<Date>;
}

export interface DB {
  users: UsersTable;
  refreshTokens: RefreshTokensTable;
  tasks: TasksTable;
  submissions: SubmissionsTable;
  evaluations: EvaluationsTable;
  taskEmbeddings: TaskEmbeddingsTable;
}
