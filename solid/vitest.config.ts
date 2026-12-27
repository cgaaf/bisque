import path from "node:path";
import { mergeConfig } from "vitest/config";
import base from "../vite.config.ts";
import { onSolid } from "./vitest.shared.ts";

export default mergeConfig(base, { root: path.resolve(import.meta.dirname, ".."), plugins: [onSolid()] });
