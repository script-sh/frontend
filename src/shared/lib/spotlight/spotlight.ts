export const SPOTLIGHT_ATTRIBUTE = 'data-spotlight'
export const SPOTLIGHT_CLASS = 'spotlight'
export const SPOTLIGHT_WAIT_MS = 8000
export const SPOTLIGHT_SHOW_MS = 2700

export type SpotlightRequest = { key: string; pathname: string }

type Listener = (request: SpotlightRequest) => void

const listeners = new Set<Listener>()

export function requestSpotlight(key: string, href: string): void {
  const pathname = new URL(href, 'http://local').pathname
  for (const listener of listeners) listener({ key, pathname })
}

export function subscribeSpotlight(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export type SpotlightEnv = {
  root: HTMLElement
  pathname(): string
  reveal(element: HTMLElement): void
}

function target(env: SpotlightEnv, request: SpotlightRequest): HTMLElement | null {
  if (env.pathname() !== request.pathname) return null
  return env.root.querySelector<HTMLElement>(
    `[${SPOTLIGHT_ATTRIBUTE}="${CSS.escape(request.key)}"]`,
  )
}

export function awaitSpotlight(env: SpotlightEnv, request: SpotlightRequest): () => void {
  let done = false
  let observer: MutationObserver | null = null
  let deadline: ReturnType<typeof setTimeout> | null = null
  const finish = () => {
    done = true
    observer?.disconnect()
    if (deadline !== null) clearTimeout(deadline)
  }
  const attempt = () => {
    if (done) return
    const element = target(env, request)
    if (element === null) return
    finish()
    env.reveal(element)
  }
  attempt()
  if (!done) {
    observer = new MutationObserver(attempt)
    observer.observe(env.root, { childList: true, subtree: true })
    deadline = setTimeout(finish, SPOTLIGHT_WAIT_MS)
  }
  return finish
}
