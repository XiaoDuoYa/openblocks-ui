export const sites = {
  'chat.deepseek.com': {
    name: 'DeepSeek',
    composer:
      'textarea#chat-input,textarea[placeholder*="DeepSeek" i],textarea[data-testid="chat-input"]',
    assistant: '.ds-message .ds-markdown,.ds-markdown,[data-role=assistant]',
    send: '[data-testid="send-button"],button[type=submit],button[aria-label="发送"],[role=button][aria-label="Send"]',
    auto: true,
  },
  'chatgpt.com': {
    name: 'ChatGPT',
    composer: '#prompt-textarea[contenteditable=true],textarea#prompt-textarea',
    assistant: '[data-message-author-role=assistant]',
    send: '',
    auto: false,
  },
  'claude.ai': {
    name: 'Claude',
    composer: 'div.ProseMirror[contenteditable=true]',
    assistant:
      '[data-is-streaming] .font-claude-response,.font-claude-response,[data-testid=assistant-message]',
    send: '',
    auto: false,
  },
  'gemini.google.com': {
    name: 'Gemini',
    composer:
      'rich-textarea [contenteditable=true]:not(.ql-clipboard),rich-textarea [contenteditable=plaintext-only],.ql-editor[role=textbox][contenteditable=true]',
    codeShell:
      'code-block, .code-block, .code-block-container, .code-block-wrapper, [data-test-id="code-block"], [data-testid="code-block"]',
    assistant: 'model-response',
    send: '',
    auto: false,
  },
} as const
export type Site = keyof typeof sites
export const known = (host: string): host is Site => Object.hasOwn(sites, host)
export type Settings = { enabled: boolean; mode: 'manual' | 'auto' | 'render' }
export const key = (host: string) => 'ob:' + host
export const scriptId = (host: Site) => 'ob-' + host.replaceAll('.', '-')
export const origin = (host: Site) => 'https://' + host + '/*'
export function normalize(value: unknown): Settings {
  const data = value as Partial<Settings> | undefined
  return {
    enabled: data?.enabled === true,
    mode: data?.mode === 'auto' || data?.mode === 'render' ? data.mode : 'manual',
  }
}
export async function settings(host: Site): Promise<Settings> {
  return normalize((await chrome.storage.local.get(key(host)))[key(host)])
}
