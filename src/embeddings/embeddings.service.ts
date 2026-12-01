import { Injectable } from '@nestjs/common';
import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
} from '@huggingface/transformers';

export const EMBEDDING_MODEL = 'Xenova/multilingual-e5-small';
export const EMBEDDING_DIMENSIONS = 384;

env.cacheDir = '.cache/models';

const createExtractor = pipeline as (
  task: 'feature-extraction',
  model: string,
  options: { dtype: 'q8' },
) => Promise<FeatureExtractionPipeline>;

@Injectable()
export class EmbeddingsService {
  private extractor?: Promise<FeatureExtractionPipeline>;

  embedQuery(text: string): Promise<number[]> {
    return this.embed(`query: ${text}`);
  }

  embedPassage(text: string): Promise<number[]> {
    return this.embed(`passage: ${text}`);
  }

  private async embed(text: string): Promise<number[]> {
    const extractor = await this.getExtractor();
    const output = await extractor(text, {
      pooling: 'mean',
      normalize: true,
    });
    return Array.from(output.data as Float32Array);
  }

  private getExtractor(): Promise<FeatureExtractionPipeline> {
    this.extractor ??= createExtractor('feature-extraction', EMBEDDING_MODEL, {
      dtype: 'q8',
    }).catch((e: unknown) => {
      this.extractor = undefined;
      throw e;
    });
    return this.extractor;
  }
}

export function toPgVector(vector: number[]): string {
  return `[${vector.join(',')}]`;
}
