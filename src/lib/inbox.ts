import type { Contact, Conversation, ConversationMessage, InboxAccount } from "@superclerk/sdk"

/**
 * The apps the Inbox answers, by the name and logo people know them by. Three connect here with their own sign-in; the
 * others each have a setup of their own in Superclerk's app.
 */
export const Apps = [
  { id: "whatsapp", name: "WhatsApp", logo: "/logos/whatsapp.svg", connects: false },
  { id: "instagram", name: "Instagram", logo: "/logos/instagram.png", connects: true },
  { id: "facebook-page", name: "Messenger", logo: "/logos/facebook.svg", connects: true },
  { id: "telegram", name: "Telegram", logo: "/logos/telegram.svg", connects: false },
  { id: "gmail", name: "Gmail", logo: "/logos/gmail.svg", connects: true },
  { id: "website", name: "Website chat", logo: "/logos/website.svg", connects: false },
  { id: "telnyx", name: "Text messages", logo: "/logos/phone.svg", connects: false },
]

/** An app by its ID. One Superclerk's Inbox started answering after this copy was built shows by its ID and the bell. */
export const app = (id: string) =>
  Apps.find((item) => item.id === id) ?? { id, name: id, logo: "/favicon.svg", connects: false }

export const SUPERCLERK_INBOX = "https://app.superclerk.com/inbox"

/** An account in the Inbox as a link's `channel` names it: its connection, and the account where it holds several. */
export const accountKey = ({
  connectionID,
  providerAccountID,
}: Pick<InboxAccount, "connectionID" | "providerAccountID">) =>
  providerAccountID === null ? connectionID : `${connectionID}:${providerAccountID}`

/** A phone number as people read it: a US or Canadian number in groups, +1 415 555 0142; any other stays as dialed. */
export const formatPhone = (value: string) => value.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, "+1 $1 $2 $3")

/**
 * Who a conversation is with, as every part of the Inbox names them: the linked contact, else what the channel calls
 * them without its app's prefix ("WhatsApp · Ana" is Ana).
 */
export const conversationName = ({ contactName, title }: Pick<Conversation, "contactName" | "title">) =>
  formatPhone(contactName ?? title.split(" · ").at(-1)!)

const IDENTITY_ORDER = ["email", "phone", "provider_user"]

/** The way to reach a contact first: email, then phone, then the app they wrote from. */
export function reach({ identities }: Pick<Contact, "identities">) {
  const [first] = [...identities].sort((a, b) => IDENTITY_ORDER.indexOf(a.kind) - IDENTITY_ORDER.indexOf(b.kind))
  if (!first) return "No email or phone"
  return first.kind === "provider_user" ? `${app(first.provider!).name} contact` : formatPhone(first.value)
}

const format = (options: Intl.DateTimeFormatOptions) => (at: number) =>
  new Intl.DateTimeFormat(undefined, options).format(at)
export const clock = format({ hour: "numeric", minute: "2-digit" })
export const dayLabel = format({ weekday: "long", month: "long", day: "numeric" })
export const dateTime = format({ month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })

/** How long ago, as a list says it: Now, 5m, 3h, 2d, then the date. */
export function ago(iso: string) {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60_000)
  if (minutes < 1) return "Now"
  if (minutes < 60) return `${minutes}m`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`
  if (minutes < 10080) return `${Math.floor(minutes / 1440)}d`
  return format({ month: "short", day: "numeric" })(Date.parse(iso))
}

/** A time in the coming days as people say it: the time alone today, with its weekday this week, else its date. */
export function upcoming(at: number) {
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.round((midnight(new Date(at)) - midnight(new Date())) / 86_400_000)
  if (days < 0 || days > 6) return dateTime(at)
  return format({ weekday: days === 0 ? undefined : "short", hour: "numeric", minute: "2-digit" })(at)
}

/** When a hidden conversation comes back: at a time, or with the customer's next message. */
export const hiddenUntil = ({ snoozedUntil }: Pick<Conversation, "snoozedUntil">) =>
  snoozedUntil === null ? "Hidden until they reply" : `Hidden until ${upcoming(Date.parse(snoozedUntil))}`

/** When a hidden conversation can come back, as a mail client's snooze offers: in an hour, or at 9 on a coming morning. */
export function returnTimes(now = new Date()) {
  const morning = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 9).getTime()
  return [
    { label: "In 1 hour", at: now.getTime() + 3_600_000 },
    { label: "Tomorrow", at: morning(1) },
    { label: "Next week", at: morning((8 - now.getDay()) % 7 || 7) },
  ]
}

// How long the AI steps back after someone on your team replies: Superclerk's staff pause.
const STAFF_PAUSE_MINUTES = 10
const HELD = "bg-foreground/60"
const IDLE = "bg-muted-foreground/50"

/**
 * Who answers a conversation, in the words each place shows: a row's note, the line above the reply box, and whether a
 * person can take it over or hand it back from there. A hand-off's reason is the AI's own words: what a person has to do.
 */
export function answering(responder: Conversation["responder"], agent: string) {
  switch (responder.kind) {
    case "ai":
      return {
        dot: "bg-emerald-500",
        note: null,
        title: `${agent} answers`,
        detail: `Replying pauses it for ${STAFF_PAUSE_MINUTES} minutes`,
        takeOver: true,
        handBack: false,
      }
    case "testers_only":
      return {
        dot: IDLE,
        note: "Channel in testing",
        title: "This channel is in testing, so only testers get answers.",
        detail: null,
        takeOver: true,
        handBack: false,
      }
    case "paused": {
      const time = upcoming(Date.parse(responder.until))
      const title = `${agent} is paused until ${time}`
      return { dot: HELD, note: `AI back at ${time}`, title, detail: null, takeOver: true, handBack: true }
    }
    case "team":
      return {
        dot: HELD,
        note: "Your team",
        title: "You have this chat",
        detail: `${agent} stays out until you hand it back.`,
        takeOver: false,
        handBack: true,
      }
    case "handed_off":
      return {
        dot: "bg-amber-500",
        note: "Handed off",
        title: responder.reason,
        detail: null,
        takeOver: false,
        handBack: true,
      }
    case "ai_off":
      return {
        dot: IDLE,
        note: "No AI",
        title: "AI doesn't answer messages here",
        detail: "New messages wait for your team.",
        takeOver: false,
        handBack: false,
      }
    case "off":
      return {
        dot: IDLE,
        note: "Off",
        title: "Nobody answers here: the account or this conversation is turned off.",
        detail: null,
        takeOver: false,
        handBack: false,
      }
  }
}

/** A word or two before a row's last message: why it isn't simply the AI answering an open conversation. */
export function rowNote(conversation: Conversation) {
  if (conversation.responder.kind === "off") return "Off"
  if (conversation.status === "resolved") return "Resolved"
  if (conversation.status === "waiting") return hiddenUntil(conversation)
  return answering(conversation.responder, conversation.agent.name).note
}

/** Who wrote a message, as the transcript names them. */
export const author = (message: ConversationMessage, conversation: Conversation) =>
  ({
    customer: conversationName(conversation),
    ai: conversation.agent.name,
    staff: "Your team",
    workflow: "Automated",
    automated: "Automated",
  })[message.author]

/** What became of a reply that hasn't plainly gone out, in its tone. */
export const DELIVERY: Partial<Record<ConversationMessage["status"], { words: string; tone: string }>> = {
  sending: { words: "Sending…", tone: "text-muted-foreground" },
  not_sent: { words: "Not sent", tone: "text-destructive" },
  outcome_unknown: {
    words: "May have reached them; check before sending again",
    tone: "text-amber-700 dark:text-amber-300",
  },
}

/** A new tag's colour: the next of a few that read on both themes. */
export const TAG_COLORS = ["#2563eb", "#059669", "#d97706", "#dc2626", "#7c3aed", "#db2777", "#0891b2", "#64748b"]
