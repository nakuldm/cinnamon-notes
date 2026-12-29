import path from 'node:path';
import { DynamicAIProvider, loadStoredAiConfig } from './ai/dynamicProvider.js';
import { createAIProvider } from './ai/providerFactory.js';
import { createApp } from './app.js';
import { config } from './config.js';
import { createDatabase } from './db/database.js';

const db = createDatabase(config.databasePath);
const aiConfigPath =
  process.env.AI_CONFIG_PATH ||
  (config.databasePath === ':memory:'
    ? path.resolve(process.cwd(), 'data', 'ai-config.json')
    : path.join(path.dirname(config.databasePath), 'ai-config.json'));

const storedConfig = loadStoredAiConfig(aiConfigPath);
const initialAiConfig = storedConfig
  ? {
      ...storedConfig,
      apiKey: storedConfig.apiKey || config.aiApiKey,
    }
  : {
      provider: config.aiProvider,
      apiKey: config.aiApiKey,
      baseUrl: config.aiBaseUrl,
      model: config.aiModel,
    };

const aiProvider = new DynamicAIProvider(
  createAIProvider(initialAiConfig),
  initialAiConfig,
  aiConfigPath
);

const app = createApp({
  db,
  aiProvider,
  serveStaticClient: config.nodeEnv === 'production',
  serverPort: config.port,
});

const server = app.listen(config.port, '127.0.0.1', () => {
  console.log(`Cinnamon Notes server running at http://127.0.0.1:${config.port}`);
  console.log(`SQLite database: ${config.databasePath}`);
  console.log(
    `${aiProvider.name} (${aiProvider.model} @ ${aiProvider.baseUrl}): ${
      aiProvider.isConfigured()
        ? 'API key configured'
        : 'API key missing — add any API key in Settings or set AI_API_KEY in .env'
    }`
  );
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
