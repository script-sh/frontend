import type en from '@/shared/i18n/messages/en.json'
import type ru from '@/shared/i18n/messages/ru.json'

export type Messages = typeof en

type Expect<T extends true> = T
type Equal<X, Y> =
  (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false

export type RuMessagesMatchEnShape = Expect<Equal<Messages, typeof ru>>
