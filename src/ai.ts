import { constants } from "node:fs";
import { copyFile, readFile, stat, writeFile } from "node:fs/promises";
import {
  ensureHiddenCount,
  type HiddenNetwork,
  type NetworkExample,
} from "./Brain/network.ts";

import {
  act,
  agentError,
  createAgent,
  trainAgent,
  type ActionResult,
  type Agent,
} from "./agent.ts";

import {
  lastAttemptFailed,
  loadMemory,
  remember,
  saveMemoryEntry,
  type Memory,
} from "./memory.ts";

import {
  addTool,
  createAskTool,
  createEditFileTool,
  createListDirectoryTool,
  createReadFileTool,
  createTools,
  createWriteFileTool,
  resolveAllowedPath,
  type ToolInput,
  type Tools,
} from "./tools.ts";

export type AI = {
  inputCount: number;
  agent: Agent;
  tools: Tools;
  memory: Memory;
  memoryPath: string;
  weightsPath: string;
};

export type SavedWeights = {
  inputCount: number;
  hiddenCount: number;
  actions: readonly string[];
  network: HiddenNetwork;
};

export type SavedExamples = {
  inputs: readonly string[];
  actions: readonly string[];
  examples: readonly NetworkExample[];
};

export type TrainingResult = {
  errorBefore: number;
  errorAfter: number;
};

export async function createAI(
  inputCount: number,
  hiddenCount: number,
  memoryPath: string,
  weightsPath: string,
  weightsSeedPath: string,
  memorySeedPath: string,
  fresh: boolean = false,
): Promise<AI> {
  const tools = createTools();

  addTool(tools, createReadFileTool());
  addTool(tools, createWriteFileTool());
  addTool(tools, createEditFileTool());
  addTool(tools, createAskTool());
  addTool(tools, createListDirectoryTool());

  const agent = createAgent(inputCount, hiddenCount, [...tools.keys()]);

  if (!fresh) {
    await ensureSeedFile(weightsPath, weightsSeedPath);
    await loadWeights(agent, inputCount, hiddenCount, weightsPath);
  }

  await ensureSeedFile(memoryPath, memorySeedPath);

  const memory = await loadMemory(memoryPath);

  return { inputCount, agent, tools, memory, memoryPath, weightsPath };
}

async function observe(
  memory: Memory,
  toolInput: ToolInput,
): Promise<number[]> {
  const path = toolInput.path;

  if (path === undefined) {
    throw new Error("Informe o caminho do arquivo.");
  }

  const allowedPath = resolveAllowedPath(path);
  let fileExists = 1;
  let isDirectory = 0;

  try {
    const stats = await stat(allowedPath);
    isDirectory = stats.isDirectory() ? 1 : 0;
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;

    if (code !== "ENOENT") {
      throw error;
    }

    fileExists = 0;
  }

  const hasContent =
    toolInput.content !== undefined && toolInput.content !== "" ? 1 : 0;

  const lastFailed = lastAttemptFailed(memory, path);

  return [fileExists, hasContent, lastFailed, isDirectory];
}

export async function stepAI(
  ai: AI,
  toolInput: ToolInput,
): Promise<ActionResult> {
  let inputs: number[];

  try {
    inputs = await observe(ai.memory, toolInput);
  } catch (error) {
    const actionResult: ActionResult = {
      action: "observar",
      result: `Erro: ${error instanceof Error ? error.message : String(error)}`,
      ok: false,
    };

    const entry = remember(
      ai.memory,
      actionResult.action,
      toolInput,
      actionResult.result,
      actionResult.ok,
    );
    await saveMemoryEntry(entry, ai.memoryPath);
    await saveWeights(ai);

    return actionResult;
  }

  const actionResult = await act(ai.agent, ai.tools, inputs, toolInput);

  const entry = remember(
    ai.memory,
    actionResult.action,
    toolInput,
    actionResult.result,
    actionResult.ok,
  );
  await saveMemoryEntry(entry, ai.memoryPath);

  return actionResult;
}

export async function saveWeights(ai: AI): Promise<void> {
  const firstHidden = ai.agent.network.hiddenNeurons[0];

  if (firstHidden === undefined) {
    throw new Error("A rede não tem neurônios escondidos.");
  }

  const saved = {
    inputCount: firstHidden.weights.length,
    hiddenCount: ai.agent.network.hiddenNeurons.length,
    actions: ai.agent.actions,
    network: ai.agent.network,
  };

  await writeFile(
    ai.weightsPath,
    JSON.stringify(saved, null, 2) + "\n",
    "utf8",
  );
}

async function ensureSeedFile(
  livePath: string,
  seedPath: string,
): Promise<void> {
  try {
    await copyFile(seedPath, livePath, constants.COPYFILE_EXCL);
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error.code === "ENOENT" || error.code === "EEXIST")
    ) {
      return;
    }
    throw error;
  }
}

async function loadWeights(
  agent: Agent,
  inputCount: number,
  hiddenCount: number,
  weightsPath: string,
): Promise<void> {
  let text: string;

  try {
    text = await readFile(weightsPath, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return;
    }
    throw error;
  }

  if (text.trim() === "") {
    return;
  }

  const saved = JSON.parse(text) as {
    inputCount?: number;
    hiddenCount?: number;
    actions?: string[];
    network?: Partial<HiddenNetwork> & { neurons?: unknown };
  };

  if (
    !saved.network ||
    !Array.isArray(saved.network.hiddenNeurons) ||
    !Array.isArray(saved.network.outputNeurons)
  ) {
    return;
  }

  if (
    saved.inputCount === undefined ||
    saved.hiddenCount === undefined ||
    saved.actions === undefined ||
    saved.inputCount > inputCount ||
    saved.hiddenCount > hiddenCount ||
    saved.actions.length > agent.actions.length ||
    !saved.actions.every((action, index) => action === agent.actions[index]) ||
    saved.network.hiddenNeurons.length !== saved.hiddenCount ||
    saved.network.outputNeurons.length !== saved.actions.length ||
    !saved.network.hiddenNeurons.every(
      (neuron) => neuron.weights.length === saved.inputCount,
    ) ||
    !saved.network.outputNeurons.every(
      (neuron) => neuron.weights.length === saved.hiddenCount,
    )
  ) {
    throw new Error("Os pesos salvos não combinam com a IA atual.");
  }

  const hiddenNeurons = saved.network.hiddenNeurons;
  const outputNeurons = saved.network.outputNeurons;

  for (const neuron of hiddenNeurons) {
    while (neuron.weights.length < inputCount) {
      neuron.weights.push(0);
    }
  }

  agent.network = { hiddenNeurons, outputNeurons };

  ensureHiddenCount(agent.network, hiddenCount);

  while (outputNeurons.length < agent.actions.length) {
    outputNeurons.push({
      weights: Array.from({ length: hiddenCount }, () => 0),
      bias: 0,
    });
  }
}

async function loadExamples(
  ai: AI,
  examplesPath: string,
): Promise<readonly NetworkExample[]> {
  const text = await readFile(examplesPath, "utf8");

  if (text.trim() === "") {
    throw new Error("Arquivo de exemplos vazio.");
  }

  const saved = JSON.parse(text) as SavedExamples;

  const sameActions =
    saved.actions.length === ai.agent.actions.length &&
    saved.actions.every((action, index) => action === ai.agent.actions[index]);

  const expectedInputs = [
    "fileExists",
    "hasContent",
    "lastFailed",
    "isDirectory",
  ];

  const sameInputs =
    saved.inputs.length === expectedInputs.length &&
    saved.inputs.every((input, index) => input === expectedInputs[index]);
  
  const sameExamples =
    saved.examples.length > 0 &&
    saved.examples.every(
      (example) =>
        example.inputs.length === ai.inputCount &&
        example.outputs.length === ai.agent.actions.length,
    );

  if (!sameInputs || !sameActions || !sameExamples) {
    throw new Error("Os exemplos salvos não combinam com a IA atual.");
  }

  return saved.examples;
}

export async function trainAI(
  ai: AI,
  examplesPath: string,
  learningRate: number,
  epochs: number,
): Promise<TrainingResult> {
  const examples = await loadExamples(ai, examplesPath);

  const errorBefore = agentError(ai.agent, examples);
  trainAgent(ai.agent, examples, learningRate, epochs);
  const errorAfter = agentError(ai.agent, examples);

  return { errorBefore, errorAfter };
}

export async function saveSeed(
  ai: AI,
  weightsSeedPath: string,
  memorySeedPath: string,
): Promise<void> {
  await copyFile(ai.weightsPath, weightsSeedPath);
  await copyFile(ai.memoryPath, memorySeedPath);
}
