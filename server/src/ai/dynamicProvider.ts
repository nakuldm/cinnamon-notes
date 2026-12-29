import fs from 'node:fs';
import path from 'node:path';
import type { AIStatusResponse } from '../../../shared/types.js';
import { normalizeAiBaseUrl } from './baseUrl.js';
import type { AICompletionOptions, AIProvider } from './provider.js';
import {
  type AIProviderFactoryConfig,
  type AIProviderKind,
  createAIProvider,
} from './providerFactory.js';

export interface StoredAiConfig {
  provider: AIProviderKind;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface PublicAiConfig {
  provider: AIProviderKind;
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
}

export function loadStoredAiConfig(filePath: string): StoredAiConfig | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<StoredAiConfig>;
    if (
      raw &&
      (raw.provider === 'openai-compatible' ||
        raw.provider === 'anthropic' ||
        raw.provider === 'gemini') &&
      typeof raw.baseUrl === 'string' &&
      typeof raw.model === 'string'
    ) {
      return {
        provider: raw.provider,
        apiKey: typeof raw.apiKey === 'string' ? raw.apiKey : '',
        baseUrl: normalizeAiBaseUrl(raw.baseUrl),
        model: raw.model.trim(),
      };
    }
  } catch {
    // Ignore malformed config and fall back to defaults
  }
  return null;
}

export class DynamicAIProvider implements AIProvider {
  private inner: AIProvider;
  private currentConfig: StoredAiConfig;
  private readonly configPath?: string;

  constructor(initial: AIProvider, initialConfig: StoredAiConfig, configPath?: string) {
    this.inner = initial;
    this.currentConfig = { ...initialConfig };
    this.configPath = configPath;
  }

  get name(): string {
    return this.inner.name;
  }

  get model(): string {
    return this.inner.model;
  }

  get baseUrl(): string {
    return this.inner.baseUrl;
  }

  isConfigured(): boolean {
    return this.inner.isConfigured();
  }

  getPublicConfig(): PublicAiConfig {
    return {
      provider: this.currentConfig.provider,
      baseUrl: this.currentConfig.baseUrl,
      model: this.currentConfig.model,
      hasApiKey: this.currentConfig.apiKey.trim().length > 0,
    };
  }

  updateConfig(next: {
    provider: AIProviderKind;
    apiKey?: string;
    clearApiKey?: boolean;
    baseUrl: string;
    model: string;
  }): PublicAiConfig {
    const safeBaseUrl = normalizeAiBaseUrl(next.baseUrl);
    const trimmedModel = next.model.trim();
    if (!trimmedModel) {
      throw new Error('Model name is required.');
    }
    const resolvedKey = next.clearApiKey
      ? ''
      : typeof next.apiKey === 'string' && next.apiKey.trim().length > 0
        ? next.apiKey.trim()
        : this.currentConfig.apiKey;

    const updated: StoredAiConfig = {
      provider: next.provider,
      apiKey: resolvedKey,
      baseUrl: safeBaseUrl,
      model: trimmedModel,
    };

    const factoryCfg: AIProviderFactoryConfig = {
      provider: updated.provider,
      apiKey: updated.apiKey,
      baseUrl: updated.baseUrl,
      model: updated.model,
    };
    this.inner = createAIProvider(factoryCfg);
    this.currentConfig = updated;

    if (this.configPath) {
      const dir = path.dirname(this.configPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.configPath, JSON.stringify(updated, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
      });
    }

    return this.getPublicConfig();
  }

  complete(options: AICompletionOptions): Promise<string> {
    return this.inner.complete(options);
  }

  stream(options: AICompletionOptions): AsyncGenerator<string, void, unknown> {
    return this.inner.stream(options);
  }

  checkStatus(): Promise<AIStatusResponse> {
    return this.inner.checkStatus();
  }
}
