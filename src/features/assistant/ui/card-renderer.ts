import { createContext, type ReactNode, useContext } from 'react'
import type { CardValue } from '../model/cards'

export type CardRenderContext = { workspaceId: string; compact: boolean }

export type CardRenderer = (value: CardValue, context: CardRenderContext) => ReactNode | null

const CardRendererContext = createContext<CardRenderer | null>(null)

export const CardRendererProvider = CardRendererContext.Provider

export function useCardRenderer(): CardRenderer | null {
  return useContext(CardRendererContext)
}
