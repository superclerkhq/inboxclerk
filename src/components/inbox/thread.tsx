import { useRef, useState, type FormEvent } from "react"
import { Link } from "@tanstack/react-router"
import { ArrowBendUpLeft, ArrowLeft, ArrowUp, Paperclip, X } from "@phosphor-icons/react"

import { Button } from "@/components/common/button"
import { ErrorState, LoadingState } from "@/components/common/empty-state"
import { errorMessage } from "@/lib/errors"
import { t } from "@/lib/i18n"
import {
  appTitle,
  conversationName,
  formatPhone,
  useConversation,
  useMessages,
  useReply,
  useResponder,
  useUpdateConversation,
  type Conversation,
  type ConversationMessage,
} from "@/lib/inbox"
import { cn } from "@/lib/utils"
import { ConversationStatusActions } from "./conversation-status"
import { ConversationAvatar, formatUpcoming, LoadMore, MutationError } from "./ui"

// How long the AI steps back after someone on your team replies (Superclerk's staff pause).
const STAFF_REPLY_PAUSE_MINUTES = 10

/** One conversation with a customer: who answers it, whether it's done, what was said, and your reply. */
export function Thread({ conversationID }: { conversationID: string }) {
  const query = useConversation(conversationID)
  const conversation = query.data
  if (!conversation)
    return (
      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <BackLink className="m-3" />
        {query.error ? (
          <ErrorState
            message={errorMessage(query.error, t("Could not load the conversation"))}
            onRetry={() => void query.refetch()}
          />
        ) : (
          <LoadingState message={t("Loading conversation…")} />
        )}
      </section>
    )
  // Keyed by conversation, so a half-written reply never carries over to the next customer.
  return <OpenThread key={conversation.id} conversation={conversation} />
}

function BackLink({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      search={(current) => ({ ...current, conversation: undefined })}
      aria-label={t("Back to conversations")}
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/50 hover:text-foreground md:hidden",
        className,
      )}
    >
      <ArrowLeft size={16} />
    </Link>
  )
}

function OpenThread({ conversation }: { conversation: Conversation }) {
  const messages = useMessages(conversation.id)
  const responder = useResponder(conversation.id)
  const update = useUpdateConversation()
  const [replyTo, setReplyTo] = useState<ConversationMessage>()
  const name = conversationName(conversation)
  // Nobody answers a conversation that is off, and there is nothing to reply with.
  const off = conversation.responder.kind === "off"
  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-background" aria-label={name}>
      <header className="shrink-0 px-3 py-2.5 sm:px-6 sm:pb-2 sm:pt-6">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2 lg:flex-nowrap lg:gap-x-3">
          <BackLink />
          <ConversationAvatar
            name={name}
            seed={conversation.contactID ?? conversation.id}
            appID={conversation.appID}
            className="size-8"
          />
          <div className="min-w-0 flex-1">
            <h2 className="bidi-auto truncate text-sm font-semibold text-foreground">{name}</h2>
            {/* Which of the business's accounts it came in on, such as the line a customer texted. */}
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {[appTitle(conversation.appID), formatPhone(conversation.accountLabel)].join(" · ")}
            </p>
          </div>
          <div className="flex w-full items-center justify-end gap-1 sm:w-auto sm:shrink-0">
            <ConversationStatusActions
              conversation={conversation}
              pending={update.isPending}
              onChange={(change) =>
                update.mutate({
                  conversationID: conversation.id,
                  body: { expectedRevision: conversation.revision, ...change },
                })
              }
            />
          </div>
        </div>
      </header>
      <div className="mx-auto w-full max-w-3xl px-4 empty:hidden sm:px-6">
        <MutationError error={update.error} />
      </div>
      <Transcript
        conversation={conversation}
        query={messages}
        replyTo={replyTo}
        onReplyTo={off ? undefined : (message) => setReplyTo(replyTo?.id === message.id ? undefined : message)}
      />
      {/* Who answers, and what went wrong changing it, stay beside the reply box however far back the thread is
      scrolled. */}
      <div className="mx-auto w-full max-w-3xl px-4 empty:hidden sm:px-6">
        <MutationError error={responder.error} />
      </div>
      <ResponderLine
        conversation={conversation}
        pending={responder.isPending}
        onChange={(next) => responder.mutate(next)}
      />
      {off ? null : (
        <Composer
          conversation={conversation}
          replyTo={replyTo}
          onReplied={() => setReplyTo(undefined)}
          onCancelReply={() => setReplyTo(undefined)}
        />
      )}
    </section>
  )
}

const HELD = "bg-foreground/60"
const IDLE = "bg-muted-foreground/50"
// Each state's dot, and whether someone can take the conversation over or hand it back from there.
const STATE: Record<Conversation["responder"]["kind"], { dot: string; takeOver?: true; handBack?: true }> = {
  ai: { dot: "bg-emerald-500", takeOver: true },
  testers_only: { dot: IDLE, takeOver: true },
  paused: { dot: HELD, takeOver: true, handBack: true },
  team: { dot: HELD, handBack: true },
  handed_off: { dot: "bg-amber-500", handBack: true },
  ai_off: { dot: IDLE },
  off: { dot: IDLE },
}

// Who answers now, in a few words, and what it means for the next message. A hand-off's reason is the AI's own words:
// what a person has to do.
function responderWords(responder: Conversation["responder"], agent: string) {
  switch (responder.kind) {
    case "ai":
      return {
        title: t("{agent} answers", { agent }),
        detail: t("Replying pauses it for {count} minutes", { count: STAFF_REPLY_PAUSE_MINUTES }),
      }
    case "testers_only":
      return { title: t("This channel is in testing, so only testers get answers."), detail: null }
    case "paused":
      return {
        title: t("{agent} is paused until {time}", { agent, time: formatUpcoming(Date.parse(responder.until)) }),
        detail: null,
      }
    case "team":
      return { title: t("You have this chat"), detail: t("{agent} stays out until you hand it back.", { agent }) }
    case "handed_off":
      return { title: responder.reason, detail: null }
    case "ai_off":
      return { title: t("AI doesn't answer messages here"), detail: t("New messages wait for your team.") }
    case "off":
      return { title: t("Nobody answers here: the account or this conversation is turned off."), detail: null }
  }
}

/** Who answers the conversation, in one line above the reply box, and the one thing to do about it. */
function ResponderLine({
  conversation,
  pending,
  onChange,
}: {
  conversation: Conversation
  pending: boolean
  onChange: (responder: "team" | "ai") => void
}) {
  const { responder } = conversation
  const agent = conversation.agent.name
  const words = responderWords(responder, agent)
  const state = STATE[responder.kind]
  return (
    <div role="status" className="mx-auto w-full max-w-3xl px-4 pb-1.5 pt-2 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-muted-foreground">
        <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", state.dot)} />
        <p className="min-w-0 flex-1 break-words">
          <span dir={responder.kind === "handed_off" ? "auto" : undefined} className="font-medium text-foreground/85">
            {words.title}
          </span>
          {words.detail ? <span> · {words.detail}</span> : null}
        </p>
        {state.takeOver ? (
          <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => onChange("team")}>
            {t("Take over")}
          </Button>
        ) : null}
        {state.handBack ? (
          <Button type="button" variant="secondary" size="sm" disabled={pending} onClick={() => onChange("ai")}>
            {t("Hand back to {agent}", { agent })}
          </Button>
        ) : null}
      </div>
    </div>
  )
}

type MessagesQuery = ReturnType<typeof useMessages>

const dayLabel = (timestamp: number) =>
  new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(timestamp)
const timeLabel = (timestamp: number) =>
  new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(timestamp)
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString()

/**
 * What was said, newest at the bottom. The list scrolls from its end (column-reverse), so it opens on the newest message
 * and stays there as new ones arrive, while one scrolled back to read stays put.
 */
function Transcript({
  conversation,
  query,
  replyTo,
  onReplyTo,
}: {
  conversation: Conversation
  query: MessagesQuery
  replyTo: ConversationMessage | undefined
  // Absent where nobody may reply.
  onReplyTo?: (message: ConversationMessage) => void
}) {
  // Newest first, as the API pages them.
  const messages = query.data?.pages.flatMap((page) => page.items) ?? []
  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain">
      <ol className="mx-auto flex w-full max-w-3xl flex-col-reverse gap-1 px-4 pb-4 pt-2 sm:px-6">
        {messages.map((message, index) => {
          const at = Date.parse(message.createdAt)
          const older = messages[index + 1]
          return (
            <li key={message.id} className="flex flex-col-reverse">
              <Message
                message={message}
                conversation={conversation}
                replying={replyTo?.id === message.id}
                onReply={
                  onReplyTo && message.direction === "received" && message.deletedAt === null
                    ? () => onReplyTo(message)
                    : undefined
                }
              />
              {older === undefined || !sameDay(Date.parse(older.createdAt), at) ? (
                <p className="py-3 text-center text-[11px] font-medium text-muted-foreground">{dayLabel(at)}</p>
              ) : null}
            </li>
          )
        })}
        {query.hasNextPage ? (
          <li>
            <LoadMore
              label={t("Load earlier messages")}
              loading={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            />
          </li>
        ) : null}
      </ol>
      {query.isPending ? <LoadingState message={t("Loading messages…")} /> : null}
      {query.error ? (
        <p role="alert" className="px-6 py-3 text-center text-xs text-destructive">
          {errorMessage(query.error, t("Could not load messages"))}
        </p>
      ) : null}
      {query.isSuccess && messages.length === 0 ? (
        <p className="m-auto text-sm text-muted-foreground">{t("No messages yet.")}</p>
      ) : null}
    </div>
  )
}

function authorLabel(message: ConversationMessage, conversation: Conversation) {
  if (message.author === "ai") return conversation.agent.name
  if (message.author === "staff") return t("Your team")
  if (message.author === "customer") return conversationName(conversation)
  return t("Automated")
}

function sentStatus(message: ConversationMessage) {
  if (message.status === "sending") return { text: t("Sending…"), tone: "text-muted-foreground" }
  if (message.status === "not_sent")
    return {
      text: message.failure ? t("Not sent: {reason}", { reason: message.failure }) : t("Not sent"),
      tone: "text-destructive",
    }
  if (message.status === "outcome_unknown")
    return {
      text: message.failure
        ? t("May have reached them; check before sending again: {reason}", { reason: message.failure })
        : t("May have reached them; check before sending again"),
      tone: "text-amber-700 dark:text-amber-300",
    }
  return undefined
}

function Message({
  message,
  conversation,
  replying,
  onReply,
}: {
  message: ConversationMessage
  conversation: Conversation
  replying: boolean
  onReply?: () => void
}) {
  const received = message.direction === "received"
  const at = Date.parse(message.createdAt)
  const status = received ? undefined : sentStatus(message)
  return (
    <div className={cn("group flex w-full flex-col gap-1 py-1.5", received ? "items-start" : "items-end")}>
      <p className="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
        <span className="bidi-auto max-w-56 truncate font-medium">{authorLabel(message, conversation)}</span>
        <span aria-hidden>·</span>
        <time dateTime={message.createdAt}>{timeLabel(at)}</time>
      </p>
      <div className={cn("flex max-w-[85%] items-end gap-1.5", received ? "flex-row" : "flex-row-reverse")}>
        <div
          className={cn(
            "min-w-0 rounded-2xl px-3.5 py-2 text-[14px] leading-[1.45]",
            received
              ? "rounded-ss-md bg-foreground/[0.055] text-foreground"
              : "rounded-se-md bg-brand-subtle text-foreground",
            message.status === "not_sent" && "opacity-70",
            replying && "ring-2 ring-brand/50",
          )}
        >
          {message.deletedAt !== null ? (
            <p className="italic text-muted-foreground">{t("They deleted this message")}</p>
          ) : (
            <>
              {message.template ? (
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">
                  {t("Template · {name}", { name: message.template.name })}
                </p>
              ) : null}
              {message.text ? (
                <p dir="auto" className="whitespace-pre-wrap break-words">
                  {message.text}
                </p>
              ) : null}
              {message.attachments.length > 0 ? (
                <ul className="mt-1 flex flex-wrap gap-1">
                  {message.attachments.map((attachment, index) => (
                    <li
                      key={index}
                      className="inline-flex max-w-full items-center gap-1 rounded-md bg-background/70 px-1.5 py-0.5 text-[11.5px] text-muted-foreground"
                    >
                      <Paperclip size={11} aria-hidden />
                      <span className="truncate">
                        {attachment.filename ?? attachment.contentType ?? t("Attachment")}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          )}
        </div>
        {onReply ? (
          <button
            type="button"
            onClick={onReply}
            aria-label={t("Reply to this message")}
            title={t("Reply to this message")}
            className="mb-0.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-foreground/[0.05] hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
          >
            <ArrowBendUpLeft size={14} aria-hidden />
          </button>
        ) : null}
      </div>
      {status ? (
        <p
          role={message.status === "sending" ? "status" : "alert"}
          className={cn("max-w-[85%] px-1 text-[11.5px]", status.tone)}
        >
          {status.text}
        </p>
      ) : null}
    </div>
  )
}

/** Your reply, sent from the account the customer wrote to. Enter sends; Shift+Enter starts a new line. */
function Composer({
  conversation,
  replyTo,
  onReplied,
  onCancelReply,
}: {
  conversation: Conversation
  replyTo: ConversationMessage | undefined
  onReplied: () => void
  onCancelReply: () => void
}) {
  const reply = useReply(conversation.id)
  const [text, setText] = useState("")
  // A retry of the same words keeps its key, so a reply whose answer was lost goes out once; new words get a new one.
  const attempt = useRef<{ text: string; inReplyTo?: string; idempotencyKey: string }>(undefined)
  const app = appTitle(conversation.appID)

  function send(event?: FormEvent) {
    event?.preventDefault()
    const words = text.trim()
    if (!words || reply.isPending) return
    const inReplyTo = replyTo?.id
    const previous = attempt.current
    const idempotencyKey =
      previous?.text === words && previous.inReplyTo === inReplyTo ? previous.idempotencyKey : crypto.randomUUID()
    attempt.current = { text: words, inReplyTo, idempotencyKey }
    reply.mutate(
      { text: words, inReplyTo, idempotencyKey },
      {
        onSuccess: () => {
          attempt.current = undefined
          setText("")
          onReplied()
        },
      },
    )
  }

  return (
    <form onSubmit={send} className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-3 sm:px-6 sm:pb-5">
      <div className="rounded-2xl bg-foreground/[0.045] p-2 focus-within:bg-foreground/[0.06]">
        {replyTo ? (
          <div className="mb-1.5 flex min-w-0 items-center gap-2 rounded-lg bg-background/70 px-2.5 py-1.5 text-xs">
            <ArrowBendUpLeft size={12} aria-hidden className="shrink-0 text-muted-foreground" />
            <span dir="auto" className="min-w-0 flex-1 truncate text-foreground/80">
              {replyTo.text || t("Attachment")}
            </span>
            <button
              type="button"
              aria-label={t("Don't reply to this message")}
              onClick={onCancelReply}
              className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground"
            >
              <X size={11} weight="bold" aria-hidden />
            </button>
          </div>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            dir="auto"
            rows={1}
            aria-label={t("Reply on {app}", { app })}
            placeholder={t("Reply…")}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
              event.preventDefault()
              send()
            }}
            className="max-h-48 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] leading-6 text-foreground outline-none [field-sizing:content] placeholder:text-muted-foreground/80"
          />
          <button
            type="submit"
            aria-label={t("Send")}
            disabled={!text.trim() || reply.isPending}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-foreground text-background transition-opacity disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ArrowUp size={16} weight="bold" aria-hidden />
          </button>
        </div>
      </div>
      {reply.error ? (
        <p role="alert" className="mt-2 px-2 text-xs text-destructive">
          {errorMessage(reply.error, t("Your reply didn't go out. Try again."))}
        </p>
      ) : null}
    </form>
  )
}
