import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AIStatusResponse,
  FurnishingStyle,
  ThemeMode,
} from '../../../shared/types';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

type ProviderKind = 'openai-compatible' | 'anthropic' | 'gemini';

interface ProviderPreset {
  id: string;
  label: string;
  provider: ProviderKind;
  baseUrl: string;
  model: string;
  keyHint?: string;
}

const PROVIDER_PRESETS: readonly ProviderPreset[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    provider: 'openai-compatible',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    provider: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-haiku-5-5',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    provider: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: 'gemini-3.8-flash',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    provider: 'openai-compatible',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
  },
  {
    id: 'groq',
    label: 'Groq',
    provider: 'openai-compatible',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    provider: 'openai-compatible',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  {
    id: 'mistral',
    label: 'Mistral',
    provider: 'openai-compatible',
    baseUrl: 'https://api.mistral.ai/v1',
    model: 'mistral-small-latest',
  },
  {
    id: 'xai',
    label: 'xAI',
    provider: 'openai-compatible',
    baseUrl: 'https://api.x.ai/v1',
    model: 'grok-3-mini',
  },
  {
    id: 'ollama',
    label: 'Ollama Local',
    provider: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'llama3.2',
    keyHint: 'Use "ollama" if your local server does not require a key',
  },
  {
    id: 'freellmapi',
    label: 'FreeLLMAPI Local',
    provider: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:31415/v1',
    model: 'auto:fast',
  },
];

function detectPresetFromApiKey(rawKey: string): ProviderPreset | null {
  const key = rawKey.trim();
  if (key.length < 8) return null;
  if (key.startsWith('sk-ant-')) {
    return PROVIDER_PRESETS.find((p) => p.id === 'anthropic') ?? null;
  }
  if (key.startsWith('AIza')) {
    return PROVIDER_PRESETS.find((p) => p.id === 'gemini') ?? null;
  }
  if (key.startsWith('sk-or-')) {
    return PROVIDER_PRESETS.find((p) => p.id === 'openrouter') ?? null;
  }
  if (key.startsWith('gsk_')) {
    return PROVIDER_PRESETS.find((p) => p.id === 'groq') ?? null;
  }
  if (key.startsWith('xai-')) {
    return PROVIDER_PRESETS.find((p) => p.id === 'xai') ?? null;
  }
  if (key.startsWith('sk-proj-') || key.startsWith('sk-')) {
    return PROVIDER_PRESETS.find((p) => p.id === 'openai') ?? null;
  }
  return null;
}

export function SettingsPage() {
  const { preferences, updatePreferences, pushToast } = useApp();
  const [aiStatus, setAiStatus] = useState<AIStatusResponse | null>(null);
  const [testingAi, setTestingAi] = useState(false);
  const [aiEditable, setAiEditable] = useState(false);
  const [aiProvider, setAiProvider] = useState<ProviderKind>('openai-compatible');
  const [aiBaseUrl, setAiBaseUrl] = useState('https://api.openai.com/v1');
  const [aiModel, setAiModel] = useState('gpt-4o-mini');
  const [aiApiKey, setAiApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [hasSavedKey, setHasSavedKey] = useState(false);
  const [savingAi, setSavingAi] = useState(false);

  const detectedPreset = useMemo(
    () => detectPresetFromApiKey(aiApiKey),
    [aiApiKey]
  );

  const applyPreset = (preset: ProviderPreset) => {
    setAiProvider(preset.provider);
    setAiBaseUrl(preset.baseUrl);
    setAiModel(preset.model);
  };

  const checkAi = async (verify: boolean) => {
    setTestingAi(true);
    try {
      const status = await api.getAiStatus(verify);
      setAiStatus(status);
      if (verify) {
        pushToast(
          status.connected
            ? `Connected to ${status.provider} (${status.model}, ${status.latencyMs}ms).`
            : status.error || 'Could not verify the AI endpoint connection.',
          status.connected ? 'success' : 'error'
        );
      }
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'Status check failed.',
        'error'
      );
    } finally {
      setTestingAi(false);
    }
  };

  useEffect(() => {
    void checkAi(false);
    void api.getAiConfig().then((cfg) => {
      setAiEditable(cfg.editable);
      setAiProvider(cfg.provider);
      setAiBaseUrl(cfg.baseUrl);
      setAiModel(cfg.model);
      setHasSavedKey(cfg.hasApiKey);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveAiConfig = async () => {
    setSavingAi(true);
    try {
      const updated = await api.updateAiConfig({
        provider: aiProvider,
        apiKey: aiApiKey.trim() || undefined,
        baseUrl: aiBaseUrl.trim(),
        model: aiModel.trim(),
      });
      setHasSavedKey(updated.hasApiKey);
      setAiApiKey('');
      setShowApiKey(false);
      pushToast('AI settings saved.', 'success');
      await checkAi(true);
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'Could not save AI settings.',
        'error'
      );
    } finally {
      setSavingAi(false);
    }
  };

  const handleClearApiKey = async () => {
    setSavingAi(true);
    try {
      const updated = await api.updateAiConfig({
        provider: aiProvider,
        clearApiKey: true,
        baseUrl: aiBaseUrl.trim(),
        model: aiModel.trim(),
      });
      setHasSavedKey(updated.hasApiKey);
      setAiApiKey('');
      pushToast('Saved API key cleared.', 'success');
      await checkAi(false);
    } catch (err) {
      pushToast(
        err instanceof Error ? err.message : 'Could not clear API key.',
        'error'
      );
    } finally {
      setSavingAi(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-8 py-8 max-w-3xl mx-auto space-y-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
          Settings
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Customize appearance, real-time AI furnishing, and editor behavior.
        </p>
      </header>

      {/* AI Connection Status */}
      <section className="rounded-2xl bg-surface dark:bg-surface-dark border border-neutral-200/75 dark:border-neutral-800 shadow-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              AI Connection
            </h2>
            <p className="text-xs text-neutral-400 mt-0.5">
              Use any OpenAI-compatible, Anthropic, or Google Gemini API key —
              configure below or via <code>.env</code>.
            </p>
          </div>
          <button
            type="button"
            disabled={testingAi}
            onClick={() => void checkAi(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-canvas dark:bg-canvas-dark hover:bg-subtle dark:hover:bg-subtle-dark text-xs font-medium text-neutral-700 dark:text-neutral-200 transition-colors disabled:opacity-50"
          >
            {testingAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            Test Connection
          </button>
        </div>

        {aiStatus && (
          <div className="rounded-xl bg-canvas dark:bg-canvas-dark p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2">
              {aiStatus.connected ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : aiStatus.configured ? (
                <CheckCircle2 className="w-4 h-4 text-cinnamon-500" />
              ) : (
                <XCircle className="w-4 h-4 text-red-500" />
              )}
              <span className="font-medium text-neutral-800 dark:text-neutral-200">
                {aiStatus.connected
                  ? `Live connection verified (${aiStatus.latencyMs}ms)`
                  : aiStatus.configured
                    ? 'API key detected (click Test Connection to verify live)'
                    : 'API key not configured'}
              </span>
            </div>
            <div className="text-neutral-500 dark:text-neutral-400 space-y-0.5 pl-6">
              <div>Provider: {aiStatus.provider}</div>
              <div>Model: {aiStatus.model}</div>
              <div>Endpoint: {aiStatus.baseUrl}</div>
              {aiStatus.error && (
                <div className="text-red-500 pt-1">{aiStatus.error}</div>
              )}
            </div>
          </div>
        )}

        {aiEditable && (
          <div className="pt-3 border-t border-neutral-200/70 dark:border-neutral-800 space-y-3">
            <div className="space-y-2">
              <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                AI Provider &amp; API Key
              </span>
              <div className="flex flex-wrap gap-1.5">
                {PROVIDER_PRESETS.map((preset) => {
                  const active =
                    aiProvider === preset.provider &&
                    aiBaseUrl.trim().replace(/\/+$/, '') === preset.baseUrl;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg transition-colors ${
                        active
                          ? 'bg-cinnamon-500 text-white font-medium'
                          : 'bg-subtle/80 dark:bg-subtle-dark hover:bg-cinnamon-100 dark:hover:bg-cinnamon-500/20 text-neutral-700 dark:text-neutral-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-neutral-500 dark:text-neutral-400">API Format</span>
                <select
                  value={aiProvider}
                  onChange={(e) => setAiProvider(e.target.value as ProviderKind)}
                  className="w-full px-3 py-2 rounded-xl bg-canvas dark:bg-canvas-dark border border-neutral-200/90 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 outline-none focus:border-cinnamon-500"
                >
                  <option value="openai-compatible">
                    OpenAI-compatible (OpenAI, OpenRouter, Groq, DeepSeek, Ollama, Custom)
                  </option>
                  <option value="anthropic">Anthropic (Claude)</option>
                  <option value="gemini">Google Gemini</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-neutral-500 dark:text-neutral-400">Model</span>
                <input
                  type="text"
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value)}
                  placeholder="gpt-4o-mini"
                  className="w-full px-3 py-2 rounded-xl bg-canvas dark:bg-canvas-dark border border-neutral-200/90 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 outline-none focus:border-cinnamon-500"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-neutral-500 dark:text-neutral-400">Base URL</span>
                <input
                  type="text"
                  value={aiBaseUrl}
                  onChange={(e) => setAiBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="w-full px-3 py-2 rounded-xl bg-canvas dark:bg-canvas-dark border border-neutral-200/90 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 outline-none focus:border-cinnamon-500"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-neutral-500 dark:text-neutral-400">
                  API Key {hasSavedKey ? '(saved — leave blank to keep current)' : ''}
                </span>
                <div className="relative">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={aiApiKey}
                    onChange={(e) => setAiApiKey(e.target.value)}
                    placeholder={
                      hasSavedKey
                        ? '••••••••••••••••'
                        : 'Paste any API key (OpenAI, Anthropic, Gemini, OpenRouter, Groq, etc.)'
                    }
                    className="w-full pl-3 pr-9 py-2 rounded-xl bg-canvas dark:bg-canvas-dark border border-neutral-200/90 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 outline-none focus:border-cinnamon-500"
                  />
                  <button
                    type="button"
                    aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                    onClick={() => setShowApiKey((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                  >
                    {showApiKey ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                {detectedPreset &&
                  (detectedPreset.provider !== aiProvider ||
                    detectedPreset.baseUrl !== aiBaseUrl.trim().replace(/\/+$/, '')) && (
                    <button
                      type="button"
                      onClick={() => applyPreset(detectedPreset)}
                      className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-cinnamon-50 dark:bg-cinnamon-500/15 text-cinnamon-700 dark:text-cinnamon-300 hover:bg-cinnamon-100 dark:hover:bg-cinnamon-500/25 transition-colors"
                    >
                      <Sparkles className="w-3 h-3" />
                      Detected {detectedPreset.label} key — click to use{' '}
                      {detectedPreset.label} defaults
                    </button>
                  )}
              </label>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div>
                {hasSavedKey && (
                  <button
                    type="button"
                    disabled={savingAi}
                    onClick={() => void handleClearApiKey()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Key
                  </button>
                )}
              </div>
              <button
                type="button"
                disabled={savingAi}
                onClick={() => void handleSaveAiConfig()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cinnamon-500 hover:bg-cinnamon-600 text-white text-xs font-medium shadow-soft transition-colors disabled:opacity-50"
              >
                {savingAi && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Save &amp; Test Connection
              </button>
            </div>
          </div>
        )}
      </section>

      {/* AI Furnishing Preferences */}
      <section className="rounded-2xl bg-surface dark:bg-surface-dark border border-neutral-200/75 dark:border-neutral-800 shadow-card p-6 space-y-5">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Automatic AI Furnishing
        </h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Enable automatic furnishing
            </div>
            <div className="text-xs text-neutral-400">
              Quietly refine completed lines after you press Enter.
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.autoFurnishEnabled}
            onChange={(e) =>
              void updatePreferences({ autoFurnishEnabled: e.target.checked })
            }
            className="w-4 h-4 accent-cinnamon-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Intelligent formatting
            </div>
            <div className="text-xs text-neutral-400">
              Detect headings, lists, and checklists automatically when helpful.
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.intelligentFormatting}
            onChange={(e) =>
              void updatePreferences({
                intelligentFormatting: e.target.checked,
              })
            }
            className="w-4 h-4 accent-cinnamon-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Refinement style
            </div>
            <div className="text-xs text-neutral-400">
              How Cinnamon Notes polishes your prose.
            </div>
          </div>
          <select
            value={preferences.furnishStyle}
            onChange={(e) =>
              void updatePreferences({
                furnishStyle: e.target.value as FurnishingStyle,
              })
            }
            className="text-xs px-3 py-1.5 rounded-lg bg-canvas dark:bg-canvas-dark border border-neutral-200/80 dark:border-neutral-800 outline-none"
          >
            <option value="balanced">Balanced</option>
            <option value="concise">Concise</option>
            <option value="professional">Professional</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Processing delay ({preferences.furnishDebounceMs} ms)
            </div>
            <div className="text-xs text-neutral-400">
              Short debounce after pressing Enter before sending a line.
            </div>
          </div>
          <input
            type="range"
            min={300}
            max={600}
            step={20}
            value={preferences.furnishDebounceMs}
            onChange={(e) =>
              void updatePreferences({
                furnishDebounceMs: Number(e.target.value),
              })
            }
            className="w-36 accent-cinnamon-500"
          />
        </div>
      </section>

      {/* Appearance & Editor */}
      <section className="rounded-2xl bg-surface dark:bg-surface-dark border border-neutral-200/75 dark:border-neutral-800 shadow-card p-6 space-y-5">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Appearance & Editor
        </h2>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              Theme
            </div>
            <div className="text-xs text-neutral-400">
              Choose light, dark, or match your system.
            </div>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-subtle dark:bg-subtle-dark">
            {(['light', 'dark', 'system'] as ThemeMode[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => void updatePreferences({ theme: t })}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-colors ${
                  preferences.theme === t
                    ? 'bg-surface dark:bg-surface-dark text-neutral-900 dark:text-neutral-100 shadow-soft'
                    : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            Editor font size
          </div>
          <select
            value={preferences.editorFontSize}
            onChange={(e) =>
              void updatePreferences({
                editorFontSize: e.target.value as 'small' | 'medium' | 'large',
              })
            }
            className="text-xs px-3 py-1.5 rounded-lg bg-canvas dark:bg-canvas-dark border border-neutral-200/80 dark:border-neutral-800 outline-none"
          >
            <option value="small">Small</option>
            <option value="medium">Medium</option>
            <option value="large">Large</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            Editor line spacing
          </div>
          <select
            value={preferences.editorLineHeight}
            onChange={(e) =>
              void updatePreferences({
                editorLineHeight: e.target.value as
                  | 'compact'
                  | 'comfortable'
                  | 'relaxed',
              })
            }
            className="text-xs px-3 py-1.5 rounded-lg bg-canvas dark:bg-canvas-dark border border-neutral-200/80 dark:border-neutral-800 outline-none"
          >
            <option value="compact">Compact</option>
            <option value="comfortable">Comfortable</option>
            <option value="relaxed">Relaxed</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            Browser spellcheck
          </div>
          <input
            type="checkbox"
            checked={preferences.spellcheckEnabled}
            onChange={(e) =>
              void updatePreferences({ spellcheckEnabled: e.target.checked })
            }
            className="w-4 h-4 accent-cinnamon-500 cursor-pointer"
          />
        </div>
      </section>

      {/* Application Preferences */}
      <section className="rounded-2xl bg-surface dark:bg-surface-dark border border-neutral-200/75 dark:border-neutral-800 shadow-card p-6 space-y-5">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          Application
        </h2>

        <div className="flex items-center justify-between gap-4">
          <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
            Default starting view
          </div>
          <select
            value={preferences.defaultView}
            onChange={(e) =>
              void updatePreferences({
                defaultView: e.target.value as 'home' | 'notes' | 'tasks',
              })
            }
            className="text-xs px-3 py-1.5 rounded-lg bg-canvas dark:bg-canvas-dark border border-neutral-200/80 dark:border-neutral-800 outline-none"
          >
            <option value="home">Home</option>
            <option value="notes">Notes</option>
            <option value="tasks">Tasks</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
              In-app deadline reminders
            </div>
            <div className="text-xs text-neutral-400">
              Show a subtle reminder banner for due-today and overdue tasks while
              Cinnamon Notes is open.
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferences.remindersEnabled}
            onChange={(e) =>
              void updatePreferences({ remindersEnabled: e.target.checked })
            }
            className="w-4 h-4 accent-cinnamon-500 cursor-pointer"
          />
        </div>
      </section>
    </div>
  );
}
