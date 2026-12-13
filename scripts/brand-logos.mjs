import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'node_modules/@lobehub/icons-static-svg/icons')
const target = join(root, 'public/brands')

const FILES = [
  'anthropic',
  'aws-color',
  'bytedance-color',
  'claude-color',
  'claudecode-color',
  'cohere-color',
  'cursor',
  'deepseek-color',
  'elevenlabs',
  'gemini-color',
  'kimi-color',
  'mcp',
  'meta-color',
  'microsoft-color',
  'minimax-color',
  'mistral-color',
  'nvidia-color',
  'openai',
  'openrouter',
  'perplexity-color',
  'qwen-color',
  'xai',
  'zhipu-color',
]

mkdirSync(target, { recursive: true })
for (const file of FILES) copyFileSync(join(source, `${file}.svg`), join(target, `${file}.svg`))
writeFileSync(
  join(target, 'LICENSE.txt'),
  'Logos from @lobehub/icons-static-svg, MIT License, https://github.com/lobehub/lobe-icons\n',
)
