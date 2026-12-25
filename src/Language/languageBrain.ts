import { access } from "node:fs/promises";
import { config } from "../config.ts";
import {
  learnLanguageTextWithMemory,
  loadLanguageMemory,
  saveLanguageMemory,
  type LanguageMemory,
} from "./memory.ts";

import {
  ensureLanguageModelVocabulary,
  generateTokenIds,
  loadLanguageModel,
  predictNextTokenWithConfidence,
  saveLanguageModel,
  type LanguageModel,
  type LanguageTrainingResult,
} from "./model.ts";

import {
  decodeTokens,
  encodeKnownText,
  loadVocabulary,
  saveVocabulary,
  type Vocabulary,
} from "./vocabulary.ts";

export type LanguageBrainPaths = {
  vocabularyPath: string;
  languageModelPath: string;
  languageMemoryPath: string;
};

export type LanguageBrain = {
  vocabulary: Vocabulary;
  model: LanguageModel;
  memory: LanguageMemory;
};

export type LanguageGeneration = {
  text: string;
  confidence: number;
  known: boolean;
};

export async function loadLanguageBrain(
  paths: LanguageBrainPaths,
  embeddingDimension: number,
  hiddenCount: number,
  contextSize: number,
): Promise<LanguageBrain> {
  const vocabulary = await loadVocabulary(paths.vocabularyPath);
  const model = await loadLanguageModel(
    paths.languageModelPath,
    vocabulary,
    embeddingDimension,
    hiddenCount,
    contextSize,
  );
  const memory = await loadLanguageMemory(paths.languageMemoryPath);

  return { vocabulary, model, memory };
}

export async function saveLanguageBrain(
  brain: LanguageBrain,
  paths: LanguageBrainPaths,
): Promise<void> {
  await saveVocabulary(brain.vocabulary, paths.vocabularyPath);
  await saveLanguageModel(brain.model, paths.languageModelPath);
  await saveLanguageMemory(brain.memory, paths.languageMemoryPath);
}

export function learnLanguageBrainText(
  brain: LanguageBrain,
  text: string,
  learningRate: number,
  epochs: number,
): LanguageTrainingResult {
  return learnLanguageTextWithMemory(
    brain.model,
    brain.vocabulary,
    brain.memory,
    text,
    brain.model.contextSize,
    learningRate,
    epochs,
  );
}

export function generateLanguageBrainText(
  brain: LanguageBrain,
  prompt: string,
  maxNewTokens: number,
): string {
  const promptIds =
    prompt.trim() === "" ? [] : encodeKnownText(brain.vocabulary, prompt);

  const generatedIds = generateTokenIds(
    brain.model,
    [1, ...promptIds],
    maxNewTokens,
    brain.model.contextSize,
  );

  return decodeTokens(brain.vocabulary, generatedIds)
    .join(" ")
    .replace(/\s+([,.!?;:])/g, "$1");
}

export function languageBrainLivePaths(): LanguageBrainPaths {
  return {
    vocabularyPath: config.vocabularyPath,
    languageModelPath: config.languageModelPath,
    languageMemoryPath: config.languageMemoryPath,
  };
}

export function languageBrainSeedPaths(): LanguageBrainPaths {
  return {
    vocabularyPath: config.vocabularySeedPath,
    languageModelPath: config.languageModelSeedPath,
    languageMemoryPath: config.languageMemorySeedPath,
  };
}

async function existingLanguagePath(
  livePath: string,
  seedPath: string,
): Promise<string> {
  try {
    await access(livePath);
    return livePath;
  } catch {
    try {
      await access(seedPath);
      return seedPath;
    } catch {
      return livePath;
    }
  }
}

export async function saveConfiguredLanguageBrainSeed(
  brain: LanguageBrain,
): Promise<void> {
  await saveLanguageBrain(brain, languageBrainSeedPaths());
}

export async function loadConfiguredLanguageBrain(): Promise<LanguageBrain> {
  const livePaths = languageBrainLivePaths();
  const seedPaths = languageBrainSeedPaths();

  const paths: LanguageBrainPaths = {
    vocabularyPath: await existingLanguagePath(
      livePaths.vocabularyPath,
      seedPaths.vocabularyPath,
    ),
    languageModelPath: await existingLanguagePath(
      livePaths.languageModelPath,
      seedPaths.languageModelPath,
    ),
    languageMemoryPath: await existingLanguagePath(
      livePaths.languageMemoryPath,
      seedPaths.languageMemoryPath,
    ),
  };

  return loadLanguageBrain(
    paths,
    config.embeddingDimension,
    config.hiddenCount,
    config.languageContextSize,
  );
}

export async function saveConfiguredLanguageBrain(
  brain: LanguageBrain,
): Promise<void> {
  await saveLanguageBrain(brain, languageBrainLivePaths());
}

function effectiveLanguageMinimumConfidence(
  brain: LanguageBrain,
  minimumConfidence: number,
): number {
  const randomConfidence = 1 / Math.max(1, brain.vocabulary.tokens.length);

  return Math.min(minimumConfidence, Math.max(0.05, randomConfidence * 3));
}

function containsTokenSequence(sequence: number[], part: number[]): boolean {
  if (part.length === 0) {
    return true;
  }

  for (let start = 0; start <= sequence.length - part.length; start++) {
    if (part.every((tokenId, index) => sequence[start + index] === tokenId)) {
      return true;
    }
  }

  return false;
}

function promptExistsInMemory(
  brain: LanguageBrain,
  promptIds: number[],
): boolean {
  return brain.memory.sentences.some((sentence) =>
    containsTokenSequence(
      encodeKnownText(brain.vocabulary, sentence),
      promptIds,
    ),
  );
}

export function generateLanguageBrainTextWithConfidence(
  brain: LanguageBrain,
  prompt: string,
  maxNewTokens: number,
  minimumConfidence: number,
): LanguageGeneration {
  if (brain.memory.sentences.length === 0) {
    return { text: "Não sei ainda.", confidence: 0, known: false };
  }

  const effectiveMinimumConfidence = effectiveLanguageMinimumConfidence(
    brain,
    minimumConfidence,
  );

  const promptIds =
    prompt.trim() === "" ? [] : encodeKnownText(brain.vocabulary, prompt);

  if (promptIds.includes(0) || !promptExistsInMemory(brain, promptIds)) {
    return { text: "Não sei ainda.", confidence: 0, known: false };
  }

  ensureLanguageModelVocabulary(brain.model, brain.vocabulary);
  
  const sequence = [1, ...promptIds];
  const generatedIds: number[] = [];
  let weakestConfidence = 1;

  for (let count = 0; count < maxNewTokens; count++) {
    const prediction = predictNextTokenWithConfidence(
      brain.model,
      sequence.slice(-brain.model.contextSize),
    );

    if (prediction.tokenId === 2) {
      break;
    }

    if (prediction.probability < effectiveMinimumConfidence) {
      return {
        text: "Não sei ainda.",
        confidence: prediction.probability,
        known: false,
      };
    }

    weakestConfidence = Math.min(weakestConfidence, prediction.probability);
    generatedIds.push(prediction.tokenId);
    sequence.push(prediction.tokenId);
  }

  return {
    text: decodeTokens(brain.vocabulary, generatedIds)
      .join(" ")
      .replace(/\s+([,.!?;:])/g, "$1"),
    confidence: generatedIds.length === 0 ? 0 : weakestConfidence,
    known: generatedIds.length > 0,
  };
}

export function answerLanguageBrainPrompt(
  brain: LanguageBrain,
  prompt: string,
  maxNewTokens: number,
): LanguageGeneration {
  return generateLanguageBrainTextWithConfidence(
    brain,
    prompt,
    maxNewTokens,
    config.languageMinimumConfidence,
  );
}
