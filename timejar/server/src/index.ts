import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { CapsuleStore } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT ?? 3001);
const dataFile =
  process.env.DATA_FILE ?? path.resolve(__dirname, '../data/capsules.json');

const store = new CapsuleStore({ filePath: dataFile, seed: true });
await store.init();

const app = createApp(store);
app.listen(port, '0.0.0.0', () => {
  console.log(`TimeJar server listening on http://0.0.0.0:${port}`);
});
