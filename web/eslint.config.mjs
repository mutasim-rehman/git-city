import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Models, cameras and shader values are changed in place on every frame, as three.js wants it.
  // The rule is written for page state, so it is off where the 3D world is drawn. It stays on for pages and panels.
  {
    files: ["src/ink/**", "src/components/city/**", "src/components/GarageScreen.tsx", "src/components/Workshop.tsx", "src/game/content/**"],
    rules: { "react-hooks/immutability": "off" },
  },
  // Small tools that run in plain node.
  { files: ["scripts/**/*.cjs"], rules: { "@typescript-eslint/no-require-imports": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
