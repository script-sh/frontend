export const RESERVED_USERNAMES: ReadonlySet<string> = new Set([
  'about',
  'account',
  'admin',
  'administrator',
  'api',
  'assets',
  'auth',
  'billing',
  'blog',
  'callback',
  'cdn',
  'create',
  'css',
  'delete',
  'docs',
  'edit',
  'explore',
  'favicon',
  'feed',
  'forbidden',
  'health',
  'healthz',
  'help',
  'images',
  'img',
  'invite',
  'js',
  'legal',
  'login',
  'logout',
  'me',
  'messages',
  'mod',
  'moderator',
  'new',
  'news',
  'notifications',
  'null',
  'oauth',
  'official',
  'openapi',
  'playbook',
  'playbooks',
  'pricing',
  'privacy',
  'public',
  'pull',
  'redoc',
  'register',
  'robots',
  'root',
  'script-sh',
  'scriptsh',
  'search',
  'security',
  'self',
  'settings',
  'signin',
  'signup',
  'sitemap',
  'staff',
  'static',
  'status',
  'step',
  'steps',
  'support',
  'system',
  'terms',
  'true',
  'false',
  'undefined',
  'user',
  'users',
  'u',
  'webhook',
  'webhooks',
  'well-known',
])

export const REFRESH_LOCK_NAME = 'sh:auth-refresh'

export const ROTATION_GRACE_MS = 10_000

export const REFRESH_TIMEOUT_MS = 5_000

export const REFRESH_RETRY_WINDOW_MS = ROTATION_GRACE_MS - REFRESH_TIMEOUT_MS

export const MAX_REQUEST_BYTES = 1_048_576

export const MAX_STEPS_PER_VERSION = 256

export const MAX_TITLE_LENGTH = 200

export const PLAYBOOK_PAGE_SIZE = 20

export const DRAFT_KEY_PREFIX = 'sh:draft:'

export const DRAFT_DEFERRED_SUFFIX = ':deferred'

export const DRAFT_DEBOUNCE_MS = 400

export const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1_000
