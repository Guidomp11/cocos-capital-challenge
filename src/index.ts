import "reflect-metadata";
import { AppDataSource } from "./data-source.js";
import { env } from "./config/env.js";
import { createApp } from "./app.js";

async function main() {
  await AppDataSource.initialize();
  const app = createApp();
  const port = env.PORT;
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
