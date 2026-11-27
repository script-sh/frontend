async function writeWithApi(text: string): Promise<boolean> {
  const clipboard: Clipboard | undefined = navigator.clipboard
  if (clipboard === undefined || typeof clipboard.writeText !== 'function') return false
  return clipboard.writeText(text).then(
    () => true,
    () => false,
  )
}

function writeWithSelection(text: string): boolean {
  if (typeof document.execCommand !== 'function') return false
  const previous = document.activeElement
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.setAttribute('aria-hidden', 'true')
  area.style.position = 'fixed'
  area.style.top = '0'
  area.style.left = '0'
  area.style.opacity = '0'
  document.body.append(area)
  area.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    area.remove()
    if (previous instanceof HTMLElement) previous.focus()
  }
}

export async function copyText(text: string): Promise<boolean> {
  if (await writeWithApi(text)) return true
  return writeWithSelection(text)
}
