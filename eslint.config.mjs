import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";
export default defineConfig([
  globalIgnores(["node_modules","eslint.config.mjs","main.js"]),
  ...obsidianmd.configs.recommended,
  { languageOptions:{ parserOptions:{ projectService:{ allowDefaultProject:["src/*.js"] } } } },
]);
