export type ProviderKey = 'antigravity' | 'anthropic' | 'gemini' | 'glm' | 'kimi' | 'openai';

interface ModelDetail {
  name: string;
  provider: ProviderKey;
}

export const PROVIDER_LABELS: Record<ProviderKey, string> = {
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  gemini: 'Gemini',
  glm: 'GLM',
  kimi: 'Kimi',
  antigravity: 'Antigravity',
};

export const MODEL_DETAILS: Record<string, ModelDetail> = {
  'claude-opus-4-8': { name: 'Opus 4.8', provider: 'anthropic' },
  'claude-opus-4-7': { name: 'Opus 4.7', provider: 'anthropic' },
  'claude-opus-4-6': { name: 'Opus 4.6', provider: 'anthropic' },
  'claude-opus-4-5': { name: 'Opus 4.5', provider: 'anthropic' },
  'claude-opus-5': { name: 'Opus 5', provider: 'anthropic' },
  'claude-opus-5-5': { name: 'Opus 5.5', provider: 'anthropic' },
  'claude-sonnet-4-6': { name: 'Sonnet 4.6', provider: 'anthropic' },
  'claude-sonnet-4-5': { name: 'Sonnet 4.5', provider: 'anthropic' },
  'claude-sonnet-5': { name: 'Sonnet 5', provider: 'anthropic' },
  'claude-sonnet-5-5': { name: 'Sonnet 5.5', provider: 'anthropic' },
  'claude-haiku-4-5': { name: 'Haiku 4.5', provider: 'anthropic' },
  'claude-haiku-4-5-20251001': { name: 'Haiku 4.5', provider: 'anthropic' },
  'claude-haiku-5-5': { name: 'Haiku 5.5', provider: 'anthropic' },
  'claude-3.5-haiku': { name: 'Haiku 3.5', provider: 'anthropic' },
  'gpt-5.6-astra': { name: 'GPT-5.6 Astra', provider: 'openai' },
  'gpt-5.6-sol': { name: 'GPT-5.6 Sol', provider: 'openai' },
  'gpt-5.6-terra': { name: 'GPT-5.6 Terra', provider: 'openai' },
  'gpt-5.6-luna': { name: 'GPT-5.6 Luna', provider: 'openai' },
  'gpt-5.5': { name: 'GPT-5.5', provider: 'openai' },
  'gpt-5.4-mini': { name: 'GPT-5.4 Mini', provider: 'openai' },
  'gpt-5.4': { name: 'GPT-5.4', provider: 'openai' },
  'gpt-5.3-codex': { name: 'GPT-5.3 Codex', provider: 'openai' },
  'gpt-5.3-codex-spark': { name: 'GPT-5.3 Codex Spark', provider: 'openai' },
  'gpt-5.2': { name: 'GPT-5.2', provider: 'openai' },
  'gpt-5.2-codex': { name: 'GPT-5.2 Codex', provider: 'openai' },
  'gpt-5.1-codex': { name: 'GPT-5.1 Codex', provider: 'openai' },
  'gpt-5.1-codex-max': { name: 'GPT-5.1 Codex Max', provider: 'openai' },
  'gpt-5-codex': { name: 'GPT-5 Codex', provider: 'openai' },
  'codex-auto-review': { name: 'Codex Auto Review', provider: 'openai' },
  'gemini-3-flash-preview': { name: 'Gemini 3 Flash', provider: 'gemini' },
  'gemini-3-pro-preview': { name: 'Gemini 3 Pro', provider: 'gemini' },
  'gemini-3.1-pro-preview-customtools': { name: 'Gemini 3.1 Pro', provider: 'gemini' },
  'antigravity-gemini-3.1-pro': { name: 'Antigravity Gemini 3.1 Pro', provider: 'antigravity' },
  'claude-fable-5': { name: 'Fable 5', provider: 'anthropic' },
  'claude-fable-5-1': { name: 'Fable 5.1', provider: 'anthropic' },
  'claude-fable-5-2': { name: 'Fable 5.2', provider: 'anthropic' },
  'glm-4.7': { name: 'GLM 4.7', provider: 'glm' },
  'glm-4.7-free': { name: 'GLM 4.7', provider: 'glm' },
  'kimi-k2.5-free': { name: 'Kimi K2.5', provider: 'kimi' },
  web_search: { name: 'Codex Web Search', provider: 'openai' },
};

export function formatFallbackModelName(modelName: string): string {
  return modelName
    .replace(/(\d)-(\d)/g, '$1.$2')
    .replace(/-\d{8}$/, '')
    .split('-')
    .map((part) => {
      if (part === 'gpt' || part === 'glm') return part.toUpperCase();
      if (part === 'claude') return 'Claude';
      if (part === 'gemini') return 'Gemini';
      if (part === 'kimi') return 'Kimi';
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

export function getModelDetails(name: string) {
  const key = name.replace(/^\[pi\] /, '');
  return MODEL_DETAILS[key] ?? { name: formatFallbackModelName(key), provider: null };
}
