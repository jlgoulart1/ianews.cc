import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    include: ["tests/**/*.test.ts"],
    env: {
      UNSUBSCRIBE_SECRET: "segredo-de-teste",
      NEXT_PUBLIC_SITE_URL: "https://www.ianews.cc",
      EMAIL_DRY_RUN: "1",
    },
  },
});
