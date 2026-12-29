import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeAiBaseUrl } from './ai/baseUrl.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Search candidate project root directories for .env (handles both tsx dev and compiled dist/)
const envCandidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '..', '.env'),
  path.resolve(__dirname, '..', '..', '.env'),
  path.resolve(__dirname, '..', '..', '..', '..', '.env'),
];

for (const candidate of envCandidates) {
  if (fs.existsSync(candidate)) {
    dotenv.config({ path: candidate });
  }
}

export const AI_PROVIDER_KINDS = [
  'openai-compatible',
  'anthropic',
  'gemini',
] as const;

export type AIProviderKind = (typeof AI_PROVIDER_KINDS)[number];

export interface AIConfig {
  provider: AIProviderKind;
  apiKey: string;
  baseUrl: string;
  model: string;
}

interface ProviderProfile {
  apiKey: readonly string[];
  baseUrl: readonly string[];
  model: readonly string[];
  defaults: {
    baseUrl: string;
    model: string;
  };
}

const PROVIDER_PROFILES: Record<AIProviderKind, ProviderProfile> = {
  'openai-compatible': {
    apiKey: ['OPENAI_API_KEY'],
    baseUrl: ['OPENAI_BASE_URL'],
    model: ['OPENAI_MODEL'],
    defaults: {
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
    },
  },
  anthropic: {
    apiKey: ['ANTHROPIC_API_KEY'],
    baseUrl: ['ANTHROPIC_BASE_URL'],
    model: ['ANTHROPIC_MODEL'],
    defaults: {
      baseUrl: 'https://api.anthropic.com/v1',
      model: 'claude-haiku-5-5',
    },
  },
  gemini: {
    apiKey: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
    baseUrl: ['GEMINI_BASE_URL', 'GOOGLE_GENERATIVE_AI_BASE_URL'],
    model: ['GEMINI_MODEL', 'GOOGLE_GENERATIVE_AI_MODEL'],
    defaults: {
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      model: 'gemini-3.8-flash',
    },
  },
};

const LEGACY_FREELLMAPI_PROFILE: ProviderProfile = {
  apiKey: ['FREELLMAPI_API_KEY', 'FREELLMAPI_UNIVERSAL_KEY'],
  baseUrl: ['FREELLMAPI_BASE_URL'],
  model: ['FREELLMAPI_MODEL'],
  defaults: {
    baseUrl: 'http://127.0.0.1:31415/v1',
    model: 'auto:fast',
  },
};

const OPENAI_COMPATIBLE_VENDOR_PROFILES: readonly ProviderProfile[] = [
  {
    apiKey: ['OPENROUTER_API_KEY'],
    baseUrl: ['OPENROUTER_BASE_URL'],
    model: ['OPENROUTER_MODEL'],
    defaults: {
      baseUrl: 'https://openrouter.ai/api/v1',
      model: 'openai/gpt-4o-mini',
    },
  },
  {
    apiKey: ['GROQ_API_KEY'],
    baseUrl: ['GROQ_BASE_URL'],
    model: ['GROQ_MODEL'],
    defaults: {
      baseUrl: 'https://api.groq.com/openai/v1',
      model: 'llama-3.3-70b-versatile',
    },
  },
  {
    apiKey: ['DEEPSEEK_API_KEY'],
    baseUrl: ['DEEPSEEK_BASE_URL'],
    model: ['DEEPSEEK_MODEL'],
    defaults: {
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
    },
  },
  {
    apiKey: ['TOGETHER_API_KEY'],
    baseUrl: ['TOGETHER_BASE_URL'],
    model: ['TOGETHER_MODEL'],
    defaults: {
      baseUrl: 'https://api.together.xyz/v1',
      model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    },
  },
  {
    apiKey: ['MISTRAL_API_KEY'],
    baseUrl: ['MISTRAL_BASE_URL'],
    model: ['MISTRAL_MODEL'],
    defaults: {
      baseUrl: 'https://api.mistral.ai/v1',
      model: 'mistral-small-latest',
    },
  },
  {
    apiKey: ['XAI_API_KEY'],
    baseUrl: ['XAI_BASE_URL'],
    model: ['XAI_MODEL'],
    defaults: {
      baseUrl: 'https://api.x.ai/v1',
      model: 'grok-3-mini',
    },
  },
];

function readNonBlank(
  env: NodeJS.ProcessEnv,
  name: string
): string | undefined {
  const value = env[name];
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function firstNonBlank(
  env: NodeJS.ProcessEnv,
  names: readonly string[]
): string | undefined {
  for (const name of names) {
    const value = readNonBlank(env, name);
    if (value !== undefined) {
      return value;
    }
  }
  return undefined;
}

function hasAnyAlias(
  env: NodeJS.ProcessEnv,
  names: readonly string[]
): boolean {
  return firstNonBlank(env, names) !== undefined;
}

function hasCanonicalProfileValue(env: NodeJS.ProcessEnv): boolean {
  return (
    env.AI_API_KEY_BASE64 !== undefined ||
    readNonBlank(env, 'AI_API_KEY') !== undefined ||
    readNonBlank(env, 'AI_BASE_URL') !== undefined ||
    readNonBlank(env, 'AI_MODEL') !== undefined
  );
}

function parseAIProvider(value: string): AIProviderKind {
  const normalized = value.trim().toLowerCase();
  if (
    normalized === 'openai-compatible' ||
    normalized === 'anthropic' ||
    normalized === 'gemini'
  ) {
    return normalized;
  }

  throw new Error(
    `AI_PROVIDER must be one of: ${AI_PROVIDER_KINDS.join(', ')}.`
  );
}

function inferAIProvider(env: NodeJS.ProcessEnv): AIProviderKind {
  const anthropicAliases = [
    ...PROVIDER_PROFILES.anthropic.apiKey,
    ...PROVIDER_PROFILES.anthropic.baseUrl,
    ...PROVIDER_PROFILES.anthropic.model,
  ];
  const geminiAliases = [
    ...PROVIDER_PROFILES.gemini.apiKey,
    ...PROVIDER_PROFILES.gemini.baseUrl,
    ...PROVIDER_PROFILES.gemini.model,
  ];
  const openAIAliases = [
    ...PROVIDER_PROFILES['openai-compatible'].apiKey,
    ...PROVIDER_PROFILES['openai-compatible'].baseUrl,
    ...PROVIDER_PROFILES['openai-compatible'].model,
  ];
  const legacyFreeLlmApiAliases = [
    ...LEGACY_FREELLMAPI_PROFILE.apiKey,
    ...LEGACY_FREELLMAPI_PROFILE.baseUrl,
    ...LEGACY_FREELLMAPI_PROFILE.model,
  ];

  if (hasAnyAlias(env, anthropicAliases)) {
    return 'anthropic';
  }
  if (hasAnyAlias(env, geminiAliases)) {
    return 'gemini';
  }
  if (hasAnyAlias(env, openAIAliases)) {
    return 'openai-compatible';
  }
  if (hasAnyAlias(env, legacyFreeLlmApiAliases)) {
    return 'openai-compatible';
  }

  return 'openai-compatible';
}

/**
 * Decodes a canonical AI_API_KEY_BASE64 value without modifying the decoded
 * UTF-8 text. Whitespace in the encoded representation is ignored.
 */
export function decodeAIApiKeyBase64(encodedValue: string): string {
  const encoded = encodedValue.trim().replace(/\s+/g, '');
  if (!encoded) {
    return '';
  }

  const hasValidPadding =
    !encoded.includes('=') || encoded.length % 4 === 0;
  if (
    encoded.length % 4 === 1 ||
    !hasValidPadding ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)
  ) {
    throw new Error('AI_API_KEY_BASE64 must be valid base64.');
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(
      Buffer.from(encoded, 'base64')
    );
  } catch {
    throw new Error('AI_API_KEY_BASE64 must decode to valid UTF-8.');
  }
}

function resolveAIApiKey(
  env: NodeJS.ProcessEnv,
  profile: ProviderProfile
): string {
  const encodedKey = env.AI_API_KEY_BASE64;
  if (encodedKey !== undefined) {
    // An explicitly configured encoded key is authoritative, even when it
    // decodes to an empty value. This avoids silently falling back to a
    // different credential than the one the operator selected.
    return decodeAIApiKeyBase64(encodedKey);
  }

  const canonicalKey = readNonBlank(env, 'AI_API_KEY');
  if (canonicalKey !== undefined) {
    return canonicalKey;
  }

  return firstNonBlank(env, profile.apiKey) ?? '';
}

function resolveProviderProfile(
  env: NodeJS.ProcessEnv,
  provider: AIProviderKind
): ProviderProfile {
  if (provider !== 'openai-compatible') {
    return PROVIDER_PROFILES[provider];
  }

  const openAIProfile = PROVIDER_PROFILES['openai-compatible'];
  const openAIAliases = [
    ...openAIProfile.apiKey,
    ...openAIProfile.baseUrl,
    ...openAIProfile.model,
  ];

  // OpenAI-compatible aliases take precedence when both profiles are
  // present. The unused legacy profile is ignored in full rather than mixed
  // with standard OpenAI-compatible values.
  if (hasAnyAlias(env, openAIAliases)) {
    return openAIProfile;
  }

  for (const vendorProfile of OPENAI_COMPATIBLE_VENDOR_PROFILES) {
    const vendorAliases = [
      ...vendorProfile.apiKey,
      ...vendorProfile.baseUrl,
      ...vendorProfile.model,
    ];
    if (hasAnyAlias(env, vendorAliases)) {
      return vendorProfile;
    }
  }

  const hasLegacyAliases = hasAnyAlias(env, [
    ...LEGACY_FREELLMAPI_PROFILE.apiKey,
    ...LEGACY_FREELLMAPI_PROFILE.baseUrl,
    ...LEGACY_FREELLMAPI_PROFILE.model,
  ]);
  if (!hasLegacyAliases) {
    return openAIProfile;
  }

  // Canonical values and the legacy profile describe different credential
  // scopes. Combining them can send a legacy key to a public endpoint (or a
  // canonical key to the legacy local service), so fail closed instead.
  if (hasCanonicalProfileValue(env)) {
    throw new Error(
      'Legacy FREELLMAPI_* aliases cannot be combined with canonical AI_API_KEY, AI_API_KEY_BASE64, AI_BASE_URL, or AI_MODEL values. Remove the stale values and configure one profile.'
    );
  }

  return LEGACY_FREELLMAPI_PROFILE;
}

/**
 * Resolves provider-neutral AI configuration from an environment object.
 * This function does not read or mutate global process state.
 */
export function resolveAIConfig(env: NodeJS.ProcessEnv): AIConfig {
  const explicitProvider = readNonBlank(env, 'AI_PROVIDER');
  const provider = explicitProvider
    ? parseAIProvider(explicitProvider)
    : inferAIProvider(env);
  const profile = resolveProviderProfile(env, provider);

  const rawBaseUrl =
    firstNonBlank(env, ['AI_BASE_URL', ...profile.baseUrl]) ??
    profile.defaults.baseUrl;
  const model =
    firstNonBlank(env, ['AI_MODEL', ...profile.model]) ??
    profile.defaults.model;

  return {
    provider,
    apiKey: resolveAIApiKey(env, profile),
    baseUrl: normalizeAiBaseUrl(rawBaseUrl),
    model,
  };
}

export interface AppConfig {
  port: number;
  nodeEnv: string;
  databasePath: string;
  aiProvider: AIProviderKind;
  aiApiKey: string;
  aiBaseUrl: string;
  aiModel: string;
}

export function loadConfig(): AppConfig {
  const rawDbPath = process.env.DATABASE_PATH || './data/cinnamon-notes.db';
  const resolvedDbPath =
    rawDbPath === ':memory:'
      ? ':memory:'
      : path.isAbsolute(rawDbPath)
        ? rawDbPath
        : path.resolve(process.cwd(), rawDbPath);
  const ai = resolveAIConfig(process.env);

  return {
    port: Number(process.env.PORT || 3002),
    nodeEnv: process.env.NODE_ENV || 'development',
    databasePath: resolvedDbPath,
    aiProvider: ai.provider,
    aiApiKey: ai.apiKey,
    aiBaseUrl: ai.baseUrl,
    aiModel: ai.model,
  };
}

export const config = loadConfig();
