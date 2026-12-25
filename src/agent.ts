import {
  createHiddenNetwork,
  hiddenNetworkError,
  predictHiddenNetwork,
  trainHiddenNetwork,
  type HiddenNetwork,
  type NetworkExample,
} from "./Brain/network.ts";

import { runTool, type ToolInput, type Tools } from "./tools.ts";

export type Agent = {
  network: HiddenNetwork;
  actions: readonly string[];
};

export type ActionResult = {
  readonly action: string;
  readonly result: string;
  readonly ok: boolean;
};

export function createAgent(
  inputCount: number,
  hiddenCount: number,
  actions: readonly string[],
): Agent {
  return {
    network: createHiddenNetwork(inputCount, hiddenCount, actions.length),
    actions,
  };
}

export function decide(agent: Agent, inputs: readonly number[]): string {
  const outputs = predictHiddenNetwork(agent.network, inputs);

  if (outputs.length !== agent.actions.length) {
    throw new Error("Saídas da rede não combinam com as ações do agent.");
  }

  if (outputs.some((output) => !Number.isFinite(output))) {
    throw new Error("A rede devolveu saída inválida.");
  }

  let bestIndex = 0;
  let bestOutput = outputs[0];

  if (bestOutput === undefined) {
    throw new Error("Agent sem ações.");
  }

  for (let index = 1; index < outputs.length; index++) {
    const output = outputs[index];

    if (output === undefined) {
      throw new Error("Resposta não encontrada.");
    }

    if (output > bestOutput) {
      bestOutput = output;
      bestIndex = index;
    }
  }

  const action = agent.actions[bestIndex];

  if (action === undefined) {
    throw new Error("Ação não encontrada.");
  }

  return action;
}

export function trainAgent(
  agent: Agent,
  examples: readonly NetworkExample[],
  learningRate: number,
  epochs: number,
): void {
  trainHiddenNetwork(agent.network, examples, learningRate, epochs);
}

export function agentError(
  agent: Agent,
  examples: readonly NetworkExample[],
): number {
  return hiddenNetworkError(agent.network, examples);
}

export async function act(
  agent: Agent,
  tools: Tools,
  inputs: readonly number[],
  toolInput: ToolInput,
): Promise<ActionResult> {
  const action = decide(agent, inputs);

  try {
    const result = await runTool(tools, action, toolInput);
    return { action, result, ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { action, result: `Erro: ${message}`, ok: false };
  }
}
