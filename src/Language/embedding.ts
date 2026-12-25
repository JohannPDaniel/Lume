export type Embedding = {
  dimension: number;
  vectors: number[][];
};

export function createEmbedding(
  tokenCount: number,
  dimension: number,
): Embedding {
  if (!Number.isInteger(tokenCount) || tokenCount <= 0) {
    throw new Error("A tabela precisa de pelo menos um token.");
  }

  if (!Number.isInteger(dimension) || dimension <= 0) {
    throw new Error("A listinha precisa de pelo menos um número.");
  }

  const vectors = Array.from({ length: tokenCount }, () =>
    Array.from({ length: dimension }, () => Math.random() * 2 - 1),
  );

  return { dimension, vectors };
}

export function ensureEmbeddingTokenCount(
  embedding: Embedding,
  tokenCount: number,
): boolean {
  if (!Number.isInteger(tokenCount) || tokenCount <= 0) {
    throw new Error("A quantidade de tokens precisa ser um número inteiro positivo.");
  }

  if (tokenCount < embedding.vectors.length) {
    throw new Error("A Lume não apaga listinha de token aprendido.");
  }

  if (tokenCount === embedding.vectors.length) {
    return false;
  }

  while (embedding.vectors.length < tokenCount) {
    embedding.vectors.push(
      Array.from({ length: embedding.dimension }, () => Math.random() * 2 - 1),
    );
  }

  return true;
}

export function embeddingVector(
  embedding: Embedding,
  tokenId: number,
): number[] {
  const vector = embedding.vectors[tokenId] ?? embedding.vectors[0];

  if (vector === undefined) {
    throw new Error("A tabela de listinhas está vazia.");
  }

  return [...vector];
}

export function contextVector(
  embedding: Embedding,
  tokenIds: readonly number[],
): number[] {
  const result = Array.from({ length: embedding.dimension }, () => 0);

  if (tokenIds.length === 0) {
    return result;
  }

  for (const tokenId of tokenIds) {
    const vector = embeddingVector(embedding, tokenId);

    for (let index = 0; index < embedding.dimension; index++) {
      const value = vector[index];
      const current = result[index];

      if (value === undefined || current === undefined) {
        throw new Error("Falta número nesta posição da listinha.");
      }

      result[index] = current + value;
    }
  }

  return result.map((value) => value / tokenIds.length);
}