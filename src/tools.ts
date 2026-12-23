import { access, readFile, writeFile } from "node:fs/promises";

export type ToolInput = Readonly<Record<string, string>>;

export type Tool = {
  readonly name: string;
  readonly run: (input: ToolInput) => Promise<string>;
};

export type Tools = Map<string, Tool>;

export function createTools(): Tools {
  return new Map();
}

export function addTool(tools: Tools, tool: Tool): void {
  tools.set(tool.name, tool);
}

export async function runTool(
  tools: Tools,
  name: string,
  input: ToolInput,
): Promise<string> {
  const tool = tools.get(name);

  if (tool === undefined) {
    throw new Error(`Ferramenta não encontrada: ${name}`);
  }

  return tool.run(input);
}

export function createReadFileTool(): Tool {
  return {
    name: "ler",
    run: (input: ToolInput): Promise<string> => {
      const path = input.path;

      if (path === undefined) {
        throw new Error("Informe o caminho do arquivo.");
      }

      return readFile(path, "utf8");
    },
  };
}

export function createWriteFileTool(): Tool {
  return {
    name: "escrever",
    run: async (input: ToolInput): Promise<string> => {
      const path = input.path;
      const content = input.content;

      if (path === undefined) {
        throw new Error("Informe o caminho do arquivo.");
      }

      if (content === undefined) {
        throw new Error("Informe o conteúdo do arquivo.");
      }

      await writeFile(path, content, { encoding: "utf8", flag: "wx" });
      
      return `Arquivo escrito: ${path}`;
    },
  };
}

export function createEditFileTool(): Tool {
  return {
    name: "editar",
    run: async (input: ToolInput): Promise<string> => {
      const path = input.path;
      const content = input.content;

      if (path === undefined) {
        throw new Error("Informe o caminho do arquivo.");
      }

      if (content === undefined) {
        throw new Error("Informe o conteúdo do arquivo.");
      }

      await access(path);
      await writeFile(path, content, "utf8");

      return `Arquivo editado: ${path}`;
    },
  };
}

export function createAskTool(): Tool {
  return {
    name: "perguntar",
    run: async (input: ToolInput): Promise<string> => {
      const path = input.path;

      if (path === undefined) {
        throw new Error("Informe o caminho do arquivo.");
      }

      return `O que devo escrever em ${path}?`;
    },
  };
}