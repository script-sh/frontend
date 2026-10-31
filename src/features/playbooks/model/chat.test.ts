import { describe, expect, it } from 'vitest'
import { type ChatTurn, MAX_CHAT_TURNS, withExchange, withoutLastExchange } from './chat'

describe('chat history', () => {
  it('keeps the newest turns within what the server accepts, starting with a question', () => {
    let history: ChatTurn[] = []
    for (let n = 0; n < 10; n += 1)
      history = withExchange(history, `ask ${n}`, { content: `answer ${n}` })

    expect(history).toHaveLength(MAX_CHAT_TURNS)
    expect(history[0]).toMatchObject({ role: 'user', content: 'ask 4' })
    expect(history.at(-1)).toMatchObject({ role: 'assistant', content: 'answer 9' })
    expect(new Set(history.map((turn) => turn.id)).size).toBe(MAX_CHAT_TURNS)
  })

  it('undo takes back exactly the last exchange', () => {
    const one = withExchange([], 'ask 1', { content: 'answer 1' })
    expect(withoutLastExchange(withExchange(one, 'ask 2', { content: 'answer 2' }))).toEqual(one)
  })
})
