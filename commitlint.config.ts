import type { UserConfig } from "@commitlint/types";

const config: UserConfig = {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 100],
    "trailer-exists": [2, "never", "Co-Authored-By:"],
  },
};

export default config;
