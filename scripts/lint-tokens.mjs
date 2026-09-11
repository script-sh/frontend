#!/usr/bin/env node

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, sep } from 'node:path'

const SRC_DIR = join(import.meta.dirname, '..', 'src')
const ALLOWED_DIR = join(SRC_DIR, 'shared', 'styles')
const CHECKED_EXTENSIONS = new Set(['.ts', '.tsx', '.css'])

const COLOR_LITERAL_PATTERN = /#[0-9a-fA-F]{3,8}\b|\brgb\(|\brgba\(|\bhsl\(|\boklch\(/

function walk(dir, files) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      if (fullPath === ALLOWED_DIR) continue
      walk(fullPath, files)
    } else if (CHECKED_EXTENSIONS.has(extname(fullPath))) {
      files.push(fullPath)
    }
  }
  return files
}

const violations = []
for (const file of walk(SRC_DIR, [])) {
  const content = readFileSync(file, 'utf8')
  for (const [index, line] of content.split('\n').entries()) {
    if (COLOR_LITERAL_PATTERN.test(line)) {
      violations.push(`${relative(process.cwd(), file)}:${index + 1}: ${line.trim()}`)
    }
  }
}

if (violations.length > 0) {
  console.error('lint:tokens — colour literal(s) found outside src/shared/styles/:\n')
  for (const violation of violations) console.error(`  ${violation}`)
  console.error(`\n${violations.length} violation(s). Use var(--token-name) instead.`)
  process.exit(1)
}

console.log(
  `lint:tokens — clean (checked src/**/*.{ts,tsx,css} outside ${relative(join(SRC_DIR, '..'), ALLOWED_DIR)}${sep})`,
)
