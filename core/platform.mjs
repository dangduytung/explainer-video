import { pathToFileURL } from "node:url";

// On Windows, python3 can be a Microsoft Store shortcut even when Python is installed.
export const pythonExecutable = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");

export function isMain(moduleUrl) {
  return Boolean(process.argv[1]) && moduleUrl === pathToFileURL(process.argv[1]).href;
}
