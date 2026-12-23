import { access, readFile, writeFile } from "node:fs/promises";
import type { Network, NetworkExample } from "./Brain/network.ts";
import {
  act,
  agentError,
  createAgent,
  trainAgent,
  type ActionResult,
  type Agent,
} from "./agent.ts";

import {
  loadMemory,
  remember,
  saveMemoryEntry,
  type Memory,
} from "./memory.ts";

import {
  addTool,
  createAskTool,
  createEditFileTool,
  createReadFileTool,
  createTools,
  createWriteFileTool,
  resolveAllowedPath,
  type ToolInput,
  type Tools,
} from "./tools.ts";

import { createNeuron } from "./Brain/brain.ts";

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
  actions: readonly string[];
  network: Network;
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
  memoryPath: string,
  weightsPath: string,
): Promise<AI> {
  const tools = createTools();

  addTool(tools, createReadFileTool());
  addTool(tools, createWriteFileTool());
  addTool(tools, createEditFileTool());
  addTool(tools, createAskTool());

  const agent = createAgent(inputCount, [...tools.keys()]);
  await loadWeights(agent, inputCount, weightsPath);
  const memory = await loadMemory(memoryPath);

  return { inputCount, agent, tools, memory, memoryPath, weightsPath };
}

async function observe(toolInput: ToolInput): Promise<number[]> {
  const path = toolInput.path;

  if (path === undefined) {
    throw new Error("Informe o caminho do arquivo.");
  }

  const allowedPath = resolveAllowedPath(path);
  let fileExists = 1;

  try {
    await access(allowedPath);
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

  return [fileExists, hasContent];
}

export async function stepAI(
  ai: AI,
  toolInput: ToolInput,
): Promise<ActionResult> {
  let inputs: number[];

  try {
    inputs = await observe(toolInput);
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
  const saved: SavedWeights = {
    inputCount: ai.inputCount,
    actions: ai.agent.actions,
    network: ai.agent.network,
  };

  await writeFile(
    ai.weightsPath,
    JSON.stringify(saved, null, 2) + "\n",
    "utf8",
  );
}

async function loadWeights(
  agent: Agent,
  inputCount: number,
  weightsPath: string,
): Promise<void> {
  let text: string;

  try {
    text = await readFile(weightsPath, "utf8");
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined;

    if (code === "ENOENT") {
      return;
    }

    throw error;
  }

  if (text.trim() === "") {
    return;
  }

  const saved = JSON.parse(text) as SavedWeights;

  const savedActionsAreStart =
    saved.actions.length <= agent.actions.length &&
    saved.actions.every((action, index) => action === agent.actions[index]);

  const sameNetwork =
    saved.network.neurons.length === saved.actions.length &&
    saved.network.neurons.every(
      (neuron) => neuron.weights.length === saved.inputCount,
    );

  if (saved.inputCount > inputCount || !savedActionsAreStart || !sameNetwork) {
    throw new Error("Os pesos salvos não combinam com a IA atual.");
  }

  for (const neuron of saved.network.neurons) {
    while (saved.network.neurons.length < agent.actions.length) {
      saved.network.neurons.push(createNeuron(inputCount));
    }
  }

  agent.network = saved.network;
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

  const sameExamples =
    saved.examples.length > 0 &&
    saved.examples.every(
      (example) =>
        example.inputs.length === ai.inputCount &&
        example.outputs.length === ai.agent.actions.length,
    );

  if (saved.inputs.length !== ai.inputCount || !sameActions || !sameExamples) {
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
