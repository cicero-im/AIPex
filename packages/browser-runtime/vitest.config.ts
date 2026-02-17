import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 30000,
    pool: "threads",
    sequence: {
      concurrent: false,
    },
    silent: true,
    exclude: ["**/node_modules/**", "**/dist/**"],
    coverage: {
      provider: "v8",
      include: [
        "src/voice/**",
        "src/context/form-detection-provider.ts",
        "src/skill/built-in/form-assistant/**",
      ],
      reporter: ["text", "text-summary"],
      thresholds: {
        lines: 80,
        branches: 70,
      },
    },
  },
});
