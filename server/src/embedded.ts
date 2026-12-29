import type { AddressInfo } from 'node:net';
import { DynamicAIProvider, loadStoredAiConfig } from './ai/dynamicProvider.js';
import { createAIProvider } from './ai/providerFactory.js';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createDatabase } from './db/database.js';

export interface EmbeddedServerOptions {
  databasePath: string;
  aiConfigPath: string;
  staticClientDir: string;
  port?: number;
}

export interface EmbeddedServerHandle {
  url: string;
  port: number;
  close: () => Promise<void>;
}

export async function startEmbeddedServer(
  options: EmbeddedServerOptions
): Promise<EmbeddedServerHandle> {
  const envConfig = loadConfig();
  const stored = loadStoredAiConfig(options.aiConfigPath);

  const initialConfig = stored ?? {
    provider: envConfig.aiProvider,
    apiKey: envConfig.aiApiKey,
    baseUrl: envConfig.aiBaseUrl,
    model: envConfig.aiModel,
  };

  const baseProvider = createAIProvider(initialConfig);
  const dynamicProvider = new DynamicAIProvider(
    baseProvider,
    initialConfig,
    options.aiConfigPath
  );

  const db = createDatabase(options.databasePath);
  const app = createApp({
    db,
    aiProvider: dynamicProvider,
    serveStaticClient: true,
    staticClientDir: options.staticClientDir,
    serverPort: options.port ?? 0,
  });

  return new Promise<EmbeddedServerHandle>((resolve, reject) => {
    const server = app.listen(options.port ?? 0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo | null;
      const actualPort = addr?.port ?? options.port ?? 3002;
      resolve({
        url: `http://127.0.0.1:${actualPort}`,
        port: actualPort,
        close: () =>
          new Promise<void>((done) => {
            server.close(() => {
              try {
                db.close();
              } catch {
                // ignore close errors
              }
              done();
            });
          }),
      });
    });

    server.on('error', (err) => {
      try {
        db.close();
      } catch {
        // ignore
      }
      reject(err);
    });
  });
}
