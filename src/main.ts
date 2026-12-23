import { createInterface } from "node:readline/promises";
import { createAI, saveWeights, stepAI } from "./ai.ts";
import { config } from "./config.ts";

const ai = await createAI(
  config.inputCount,
  config.hiddenCount,
  config.memoryPath,
  config.weightsPath,
  config.weightsSeedPath,
  config.memorySeedPath,
);

const filePath = process.argv[2];

if (filePath === undefined) {
  throw new Error("Informe o caminho do arquivo.");
}

const content = process.argv[3];

const toolInput =
  content === undefined ? { path: filePath } : { path: filePath, content };

const actionResult = await stepAI(ai, toolInput);

console.log(actionResult.action);
console.log(actionResult.result);

if (actionResult.action === "perguntar" && actionResult.ok) {
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await readline.question("Resposta: ");
  readline.close();

  if (answer.trim() !== "") {
    const secondResult = await stepAI(ai, {
      path: filePath,
      content: answer,
    });
    console.log(secondResult.action);
    console.log(secondResult.result);
  }
}

console.log(ai.memory.entries.length);
console.log(ai.memory.entries.at(-1));

await saveWeights(ai);

console.log("pesos guardados");
