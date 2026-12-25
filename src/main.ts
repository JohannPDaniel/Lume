import { createInterface } from "node:readline/promises";
import { createAI, saveWeights, stepAI } from "./ai.ts";
import { config } from "./config.ts";

import {
  answerLanguageBrainPrompt,
  learnLanguageBrainText,
  loadConfiguredLanguageBrain,
  saveConfiguredLanguageBrain,
} from "./Language/languageBrain.ts";

import { languageGrowthReport } from "./Language/routine.ts";

const mode = process.argv[2];

if (mode === "conversar") {
  const prompt = process.argv.slice(3).join(" ").trim();

  if (prompt === "") {
    throw new Error("Informe a pergunta depois de conversar.");
  }

  const brain = await loadConfiguredLanguageBrain();
  const answer = answerLanguageBrainPrompt(brain, prompt, 20);

  console.log(answer.text);
  console.log(`confiança: ${answer.confidence.toFixed(3)}`);
  console.log(`conhecido: ${answer.known ? "sim" : "não"}`);

  if (!answer.known) {
    const readline = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const lesson = await readline.question("Ensina uma frase para a Lume: ");
    readline.close();

    if (lesson.trim() !== "") {
      const training = learnLanguageBrainText(
        brain,
        lesson.trim(),
        config.languageLearningRate,
        config.languageEpochs,
      );

      await saveConfiguredLanguageBrain(brain);

      console.log("aprendi e guardei");
      console.log(training);
      console.log(languageGrowthReport(brain));
    }
  }
} else {
  const filePath = mode;

  if (filePath === undefined) {
    throw new Error("Informe o caminho do arquivo.");
  }

  const content = process.argv[3];

  const toolInput =
    content === undefined ? { path: filePath } : { path: filePath, content };

  const ai = await createAI(
    config.inputCount,
    config.hiddenCount,
    config.memoryPath,
    config.weightsPath,
    config.weightsSeedPath,
    config.memorySeedPath,
  );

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
}
