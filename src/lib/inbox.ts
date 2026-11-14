import type {
  Conversation,
  ConversationMessage,
  ConversationsUpdateParams,
  InboxAccount,
  InboxSettings,
} from "@superclerk/sdk"
import {
  keepPreviousData,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import { superclerk } from "@/api/client"

export type { Conversation, ConversationMessage, InboxAccount, InboxSettings }
export type InboxView = "needs_you" | "ai" | "all"

/** The apps the Inbox answers, by the logo and name people know them by. */
const INBOX_APPS: Record<string, { title: string; logo: string }> = {
  whatsapp: { title: "WhatsApp", logo: "/logos/whatsapp.svg" },
  instagram: { title: "Instagram", logo: "/logos/instagram.png" },
  "facebook-page": { title: "Messenger", logo: "/logos/facebook.svg" },
  telegram: { title: "Telegram", logo: "/logos/telegram.svg" },
  gmail: { title: "Gmail", logo: "/logos/gmail.svg" },
  website: { title: "Website chat", logo: "/logos/website.svg" },
  telnyx: { title: "Phone line", logo: "/logos/phone.svg" },
}

/** A phone number as people read it: a US or Canadian number in groups, +1 415 555 0142; any other stays as dialed. */
export function formatPhone(value: string) {
  const match = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(value)
  return match ? `+1 ${match[1]} ${match[2]} ${match[3]}` : value
}

/**
 * Who a conversation is with, as every part of the inbox names them: the linked contact, else what the channel calls
 * them without its app's prefix ("WhatsApp · Ana" is Ana), and a phone number as people read it.
 */
export function conversationName(conversation: Pick<Conversation, "contactName" | "title">) {
  return formatPhone(conversation.contactName ?? conversation.title.split(" · ").at(-1)!)
}

export const appTitle = (appID: string) => INBOX_APPS[appID]?.title ?? appID
export const appLogo = (appID: string) => INBOX_APPS[appID]?.logo

/**
 * The apps that connect here with their own sign-in. WhatsApp, Telegram, a website and a phone line each have a setup
 * of their own, which Superclerk's app walks through.
 */
export const CONNECTABLE_APPS = ["instagram", "facebook-page", "gmail"] as const
export const SUPERCLERK_INBOX = "https://app.superclerk.com/inbox"

// The Inbox changes on the server's side too, as customers write and the AI answers, so what's on screen rechecks.
const LIVE_MS = 10_000

/** One account in the Inbox, by its connection and, where a connection holds several, the account. */
export const accountKey = (account: Pick<InboxAccount, "connectionID" | "providerAccountID">) =>
  account.providerAccountID === null ? account.connectionID : `${account.connectionID}:${account.providerAccountID}`

function accountTarget(key: string) {
  const [connectionID, ...rest] = key.split(":")
  return { connectionID: connectionID!, providerAccountID: rest.length === 0 ? null : rest.join(":") }
}

const inboxKeys = {
  all: ["inbox"] as const,
  conversations: ["inbox", "conversations"] as const,
  conversation: (id: string) => ["inbox", "conversation", id] as const,
  messages: (id: string) => ["inbox", "messages", id] as const,
  accounts: ["inbox", "accounts"] as const,
  contact: (id: string) => ["contacts", id] as const,
  notes: (id: string) => ["contacts", id, "notes"] as const,
}

/** Every page of a list the workspace keeps short, such as its Inbox accounts. */
async function everyItem<Item>(list: (cursor?: string) => Promise<{ items: Item[]; nextCursor: string | null }>) {
  const items: Item[] = []
  let cursor: string | undefined
  do {
    const page = await list(cursor)
    items.push(...page.items)
    cursor = page.nextCursor ?? undefined
  } while (cursor !== undefined)
  return items
}

export const accountsQuery = queryOptions({
  queryKey: inboxKeys.accounts,
  queryFn: () => everyItem((cursor) => superclerk.inbox.accounts.list({ limit: 100, cursor })),
  refetchInterval: LIVE_MS,
})

export function useConversations(input: { view: InboxView; search: string; channel: string | undefined }) {
  const target = input.channel === undefined ? undefined : accountTarget(input.channel)
  return useInfiniteQuery({
    queryKey: [...inboxKeys.conversations, input],
    queryFn: ({ pageParam }) =>
      superclerk.conversations.list({
        view: input.view,
        search: input.search.trim() || undefined,
        connectionID: target?.connectionID,
        providerAccountID: target?.providerAccountID ?? undefined,
        limit: 50,
        cursor: pageParam,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
    refetchInterval: LIVE_MS,
  })
}

export function useConversation(conversationID: string) {
  return useQuery({
    queryKey: inboxKeys.conversation(conversationID),
    queryFn: () => superclerk.conversations.get(conversationID),
    refetchInterval: LIVE_MS,
  })
}

/** A conversation's messages, newest page first; a reply on its way rechecks every second until it's sent or not. */
export function useMessages(conversationID: string) {
  return useInfiniteQuery({
    queryKey: inboxKeys.messages(conversationID),
    queryFn: ({ pageParam }) =>
      superclerk.conversations.messages.list(conversationID, { limit: 50, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    refetchInterval: (query) =>
      query.state.data?.pages.some((page) => page.items.some((message) => message.status === "sending"))
        ? 1_000
        : 5_000,
  })
}

/** What changed a conversation changes the lists it's in, and their counts, too. */
function useConversationChanged() {
  const client = useQueryClient()
  return (conversation: Conversation) => {
    client.setQueryData(inboxKeys.conversation(conversation.id), conversation)
    void client.invalidateQueries({ queryKey: inboxKeys.conversations })
    void client.invalidateQueries({ queryKey: inboxKeys.accounts })
  }
}

export function useReply(conversationID: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: { text: string; inReplyTo?: string; idempotencyKey: string }) =>
      superclerk.conversations.messages.create(
        conversationID,
        { text: input.text, inReplyTo: input.inReplyTo },
        { idempotencyKey: input.idempotencyKey },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: inboxKeys.messages(conversationID) })
      void client.invalidateQueries({ queryKey: inboxKeys.conversation(conversationID) })
      void client.invalidateQueries({ queryKey: inboxKeys.conversations })
    },
  })
}

/** Takes the conversation for your team, or gives it back to the AI. */
export function useResponder(conversationID: string) {
  const changed = useConversationChanged()
  return useMutation({
    mutationFn: (responder: "team" | "ai") =>
      responder === "team"
        ? superclerk.conversations.takeOver(conversationID)
        : superclerk.conversations.handBack(conversationID),
    onSuccess: changed,
  })
}

export function useUpdateConversation() {
  const changed = useConversationChanged()
  return useMutation({
    mutationFn: ({ conversationID, body }: { conversationID: string; body: ConversationsUpdateParams }) =>
      superclerk.conversations.update(conversationID, body),
    onSuccess: changed,
  })
}

export function useContact(contactID: string) {
  return useQuery({
    queryKey: inboxKeys.contact(contactID),
    queryFn: () => superclerk.contacts.get(contactID),
    refetchInterval: LIVE_MS,
  })
}

export function useNotes(contactID: string) {
  return useQuery({
    queryKey: inboxKeys.notes(contactID),
    queryFn: () => superclerk.contacts.notes.list(contactID, { limit: 50 }),
  })
}

export function useAddNote(contactID: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: string) => superclerk.contacts.notes.create(contactID, { body }),
    onSuccess: () => void client.invalidateQueries({ queryKey: inboxKeys.notes(contactID) }),
  })
}

/** A new contact for the person a conversation is with, linked to it. */
export function useCreateContact(conversation: Conversation) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: { displayName: string; identity?: { kind: "email" | "phone"; value: string } }) =>
      superclerk.contacts.create({
        ...input,
        conversationID: conversation.id,
        expectedConversationRevision: conversation.revision,
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: inboxKeys.conversation(conversation.id) })
      void client.invalidateQueries({ queryKey: inboxKeys.conversations })
    },
  })
}

export function useTemplates() {
  return useQuery({
    queryKey: ["inbox", "templates"],
    queryFn: () => everyItem((cursor) => superclerk.inbox.templates.list({ limit: 100, cursor })),
    staleTime: Infinity,
  })
}

type AccountTarget = Pick<InboxAccount, "connectionID" | "providerAccountID">
const accountQuery = (account: AccountTarget) => ({ providerAccountID: account.providerAccountID ?? undefined })

export function useSetUpAI() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      account: AccountTarget
      templateID: string
      version: number
      replace: boolean
      settings?: InboxSettings
      idempotencyKey: string
    }) =>
      superclerk.inbox.accounts.ai.create(
        input.account.connectionID,
        {
          ...accountQuery(input.account),
          templateID: input.templateID,
          version: input.version,
          replace: input.replace,
          settings: input.settings,
        },
        { idempotencyKey: input.idempotencyKey },
      ),
    onSuccess: () => void client.invalidateQueries({ queryKey: inboxKeys.all }),
  })
}

export function useRemoveFromInbox() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (account: AccountTarget) =>
      superclerk.inbox.accounts.remove(account.connectionID, accountQuery(account)),
    onSuccess: () => void client.invalidateQueries({ queryKey: inboxKeys.all }),
  })
}

export function useAccountSettings(account: AccountTarget, enabled: boolean) {
  return useQuery({
    queryKey: ["inbox", "settings", accountKey(account)],
    queryFn: () => superclerk.inbox.accounts.settings.get(account.connectionID, accountQuery(account)),
    enabled,
  })
}

export function useSaveSettings(account: AccountTarget) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: { expectedRevision: number; settings: InboxSettings }) =>
      superclerk.inbox.accounts.settings.update(account.connectionID, { ...accountQuery(account), ...input }),
    onSuccess: (saved) => client.setQueryData(["inbox", "settings", accountKey(account)], saved),
  })
}

/** Sends the person to the app's own sign-in, and back to Channels. */
export function useConnect() {
  return useMutation({
    mutationFn: (target: { appID: string } | { connectionID: string }) =>
      superclerk.connect.links.create({
        ...target,
        headless: true,
        returnURL: new URL("/?page=channels", window.location.origin).href,
      }),
    onSuccess: (link) => window.location.assign(link.url),
  })
}
