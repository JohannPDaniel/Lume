import { access, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { config } from "./config.ts";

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

      return readFile(resolveAllowedPath(path), "utf8");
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

      await writeFile(resolveAllowedPath(path), content, {
        encoding: "utf8",
        flag: "wx",
      });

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

      await access(resolveAllowedPath(path));
      await writeFile(resolveAllowedPath(path), content, "utf8");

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

      resolveAllowedPath(path);

      return `O que devo escrever em ${path}?`;
    },
  };
}

export function resolveAllowedPath(path: string): string {
  const workspacePath = resolve(config.workspacePath);
  const targetPath = resolve(path);

  const workspaceCheck = workspacePath.toLowerCase();
  const targetCheck = targetPath.toLowerCase();

  if (
    targetCheck !== workspaceCheck &&
    !targetCheck.startsWith(workspaceCheck + sep)
  ) {
    throw new Error(`Caminho fora da pasta permitida: ${path}`);
  }

  return targetPath;
}

export function createListDirectoryTool(): Tool {
  return {
    name: "listar",
    run: async (input: ToolInput): Promise<string> => {
      if (input.path === undefined) {
        throw new Error("Informe o caminho da pasta.");
      }

      const path = resolveAllowedPath(input.path);

      const entries = await readdir(path, { withFileTypes: true });

      if (entries.length === 0) {
        return "Pasta vazia.";
      }

      return entries
        .map((entry) => (entry.isDirectory() ? `${entry.name}/` : entry.name))
        .sort()
        .join("\n");
    },
  };
}
