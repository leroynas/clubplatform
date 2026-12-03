import { existsSync } from "node:fs";

for (const f of [".env.local", ".env.accounts.local"]) {
  if (existsSync(f)) process.loadEnvFile(f);
}
