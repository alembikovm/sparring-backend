import { EmbeddingsService } from '../../src/embeddings/embeddings.service.js';

export function createMockEmbeddings(vector = [0.6, 0.8]) {
  return {
    embedQuery: vi
      .fn<EmbeddingsService['embedQuery']>()
      .mockResolvedValue(vector),
    embedPassage: vi
      .fn<EmbeddingsService['embedPassage']>()
      .mockResolvedValue(vector),
  };
}
