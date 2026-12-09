import {
  ArrowBendUpLeft,
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle,
  Clock,
  Paperclip,
  X,
} from "@phosphor-icons/react"
import type { Conversation, ConversationMessage, ConversationsUpdateParams } from "@superclerk/sdk"
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { clsx } from "clsx"
import { useRef, useState } from "react"

import { conversationQuery, superclerk } from "@/api"
import { Avatar, Button, Loading, Menu, MenuItem, More, Problem } from "@/components/ui"
import { CustomerSheet } from "@/inbox/customer"
import {
  answering,
  app,
  author,
  clock,
  conversationName,
  dayLabel,
  DELIVERY,
  formatPhone,
  hiddenUntil,
  returnTimes,
  upcoming,
} from "@/lib/inbox"

const Back = () => (
  <Link
    to="/"
    search={(current) => ({ ...current, conversation: undefined })}
    aria-label="Back to conversations"
    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/5 md:hidden"
  >
    <ArrowLeft className="size-4" />
  </Link>
)

/** One conversation with a customer: whether it's done, what was said, who answers it, and your reply. */
export function Thread({ conversationID }: { conversationID: string }) {
  const conversation = useQuery(conversationQuery(conversationID))
  if (!conversation.data)
    return (
      <section className="flex min-h-0 min-w-0 flex-1 flex-col p-3">
        <Back />
        <Loading query={conversation} />
      </section>
    )
  return <Open conversation={conversation.data} />
}

function Open({ conversation }: { conversation: Conversation }) {
  const name = conversationName(conversation)
  const [replyTo, setReplyTo] = useState<ConversationMessage>()
  // Every change to the conversation, whose answer shows on the next read; its last failure shows by the reply box.
  const change = useMutation({ mutationFn: (run: () => Promise<unknown>) => run() })
  const update = (body: Omit<ConversationsUpdateParams, "expectedRevision">) =>
    change.mutate(() =>
      superclerk.conversations.update(conversation.id, { expectedRevision: conversation.revision, ...body }),
    )
  // Nobody answers a conversation that is off, and there is nothing to reply with.
  const off = conversation.responder.kind === "off"
  return (
    <section aria-label={name} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-2 px-3 py-2.5 sm:px-6 sm:pt-5">
        <Back />
        {/* Where the customer has no room beside the conversation, their name opens them, as in a chat app. */}
        <CustomerSheet conversationID={conversation.id}>
          <button
            type="button"
            title="Customer details"
            className="-m-1 flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg p-1 text-left hover:bg-foreground/5 xl:pointer-events-none"
          >
            <Avatar
              name={name}
              seed={conversation.contactID ?? conversation.id}
              appID={conversation.appID}
              className="size-8"
            />
            <span className="min-w-0 flex-1">
              <span dir="auto" className="block truncate text-sm font-semibold">
                {name}
              </span>
              {/* Which of the business's accounts it came in on, such as the line a customer texted. */}
              <span className="block truncate text-[11px] text-muted-foreground">
                {app(conversation.appID).name} · {formatPhone(conversation.accountLabel)}
              </span>
            </span>
          </button>
        </CustomerSheet>
        <Status conversation={conversation} pending={change.isPending} onChange={update} />
      </header>
      <Transcript conversation={conversation} replyTo={replyTo} onReplyTo={off ? undefined : setReplyTo} />
      <div className="mx-auto w-full max-w-3xl px-4 empty:hidden sm:px-6">
        <Problem error={change.error} />
      </div>
      <Answering
        conversation={conversation}
        pending={change.isPending}
        onTakeOver={() => change.mutate(() => superclerk.conversations.takeOver(conversation.id))}
        onHandBack={() => change.mutate(() => superclerk.conversations.handBack(conversation.id))}
      />
      {!off && <Composer conversation={conversation} replyTo={replyTo} onReplyTo={setReplyTo} />}
    </section>
  )
}

/** Resolve a conversation or hide it for now; a resolved one reopens. The customer's next message brings either back. */
function Status({
  conversation,
  pending,
  onChange,
}: {
  conversation: Conversation
  pending: boolean
  onChange: (change: Pick<Conversation, "status" | "snoozedUntil">) => void
}) {
  if (conversation.status === "resolved")
    return (
      <span className="flex items-center gap-2">
        <span className="flex items-center gap-1 text-xs text-emerald-700 max-sm:hidden dark:text-emerald-400">
          <CheckCircle weight="fill" className="size-3.5" />
          Resolved
        </span>
        <Button
          variant="ghost"
          size="sm"
          pending={pending}
          onClick={() => onChange({ status: "open", snoozedUntil: null })}
        >
          <ArrowCounterClockwise weight="bold" className="size-3.5" />
          Reopen
        </Button>
      </span>
    )
  const hidden = conversation.status === "waiting"
  return (
    <span className="flex items-center gap-1">
      <Menu
        label="Bring it back"
        trigger={
          <Button variant="ghost" size="sm" disabled={pending} className="max-w-56">
            <Clock weight={hidden ? "fill" : "regular"} className="size-3.5 shrink-0" />
            <span className="truncate">{hidden ? hiddenUntil(conversation) : "Hide for now"}</span>
          </Button>
        }
      >
        <MenuItem onSelect={() => onChange({ status: "waiting", snoozedUntil: null })}>When they reply</MenuItem>
        {returnTimes().map((choice) => (
          <MenuItem
            key={choice.label}
            onSelect={() => onChange({ status: "waiting", snoozedUntil: new Date(choice.at).toISOString() })}
          >
            {choice.label}
            <span className="ml-auto pl-4 text-xs text-muted-foreground">{upcoming(choice.at)}</span>
          </MenuItem>
        ))}
        {hidden && (
          <MenuItem onSelect={() => onChange({ status: "open", snoozedUntil: null })}>Bring back now</MenuItem>
        )}
      </Menu>
      <Button
        variant="success"
        size="sm"
        pending={pending}
        onClick={() => onChange({ status: "resolved", snoozedUntil: null })}
      >
        <Check weight="bold" className="size-3.5" />
        Resolve
      </Button>
    </span>
  )
}

/**
 * What was said, newest at the bottom. The list scrolls from its end (column-reverse), so it opens on the newest message
 * and stays there as new ones arrive, while one scrolled back to read stays put. A reply on its way reads again every
 * second until it's sent or not.
 */
function Transcript({
  conversation,
  replyTo,
  onReplyTo,
}: {
  conversation: Conversation
  replyTo: ConversationMessage | undefined
  // Absent where nobody may reply.
  onReplyTo?: (message: ConversationMessage | undefined) => void
}) {
  const query = useInfiniteQuery({
    queryKey: ["messages", conversation.id],
    queryFn: async ({ pageParam }) =>
      (await superclerk.conversations.messages.list(conversation.id, { limit: 50, cursor: pageParam })).body,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    refetchInterval: (current) =>
      current.state.data?.pages.some((page) => page.items.some((message) => message.status === "sending"))
        ? 1_000
        : 5_000,
  })
  // Newest first, as the API pages them.
  const messages = query.data?.pages.flatMap((page) => page.items)
  if (!messages) return <Loading query={query} />
  return (
    <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain">
      <ol className="mx-auto flex w-full max-w-3xl flex-col-reverse gap-1 px-4 pt-2 pb-4 sm:px-6">
        {messages.map((message, index) => {
          const older = messages[index + 1]
          const day = dayLabel(Date.parse(message.createdAt))
          return (
            <li key={message.id} className="flex flex-col-reverse">
              <Message
                message={message}
                conversation={conversation}
                replying={replyTo?.id === message.id}
                onReply={
                  onReplyTo && message.direction === "received" && message.deletedAt === null
                    ? () => onReplyTo(replyTo?.id === message.id ? undefined : message)
                    : undefined
                }
              />
              {(!older || dayLabel(Date.parse(older.createdAt)) !== day) && (
                <p className="py-3 text-center text-[11px] font-medium text-muted-foreground">{day}</p>
              )}
            </li>
          )
        })}
        <li>
          <More query={query} />
        </li>
      </ol>
      {messages.length === 0 && <p className="m-auto text-sm text-muted-foreground">No messages yet.</p>}
    </div>
  )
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
  const delivery = DELIVERY[message.status]
  return (
    <div className={clsx("group flex flex-col gap-1 py-1.5", received ? "items-start" : "items-end")}>
      <p className="flex items-center gap-1.5 px-1 text-[11px] text-muted-foreground">
        <span dir="auto" className="max-w-56 truncate font-medium">
          {author(message, conversation)}
        </span>
        · <time dateTime={message.createdAt}>{clock(Date.parse(message.createdAt))}</time>
      </p>
      <div className={clsx("flex max-w-[85%] items-end gap-1.5", !received && "flex-row-reverse")}>
        <div
          className={clsx(
            "min-w-0 rounded-2xl px-3.5 py-2 text-[14px] leading-[1.45]",
            received ? "rounded-tl-md bg-foreground/[0.055]" : "rounded-tr-md bg-brand/10",
            message.status === "not_sent" && "opacity-70",
            replying && "ring-2 ring-brand/50",
          )}
        >
          {message.deletedAt ? (
            <p className="text-muted-foreground italic">They deleted this message</p>
          ) : (
            <>
              {message.template && (
                <p className="mb-1 text-[11px] font-medium text-muted-foreground">Template · {message.template.name}</p>
              )}
              <p dir="auto" className="break-words whitespace-pre-wrap empty:hidden">
                {message.text}
              </p>
              {message.attachments.length > 0 && (
                <ul className="mt-1 flex flex-wrap gap-1">
                  {message.attachments.map((attachment, index) => (
                    <li
                      key={index}
                      className="inline-flex max-w-full items-center gap-1 rounded-md bg-background/70 px-1.5 py-0.5 text-[11.5px] text-muted-foreground"
                    >
                      <Paperclip className="size-3 shrink-0" />
                      <span className="truncate">{attachment.filename ?? attachment.contentType ?? "Attachment"}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        {onReply && (
          <button
            type="button"
            onClick={onReply}
            aria-label="Reply to this message"
            title="Reply to this message"
            className="mb-0.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-foreground/5 hover:text-foreground focus-visible:opacity-100"
          >
            <ArrowBendUpLeft className="size-3.5" />
          </button>
        )}
      </div>
      {delivery && (
        <p role="status" className={clsx("max-w-[85%] px-1 text-[11.5px]", delivery.tone)}>
          {delivery.words}
          {message.failure && `: ${message.failure}`}
        </p>
      )}
    </div>
  )
}

/** Who answers the conversation, in one line above the reply box, and the one thing to do about it. */
function Answering({
  conversation,
  pending,
  onTakeOver,
  onHandBack,
}: {
  conversation: Conversation
  pending: boolean
  onTakeOver: () => void
  onHandBack: () => void
}) {
  const agent = conversation.agent.name
  const state = answering(conversation.responder, agent)
  return (
    <div
      role="status"
      className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-x-2 gap-y-1 px-4 pt-2 pb-1.5 text-[12.5px] text-muted-foreground sm:px-6"
    >
      <span aria-hidden className={clsx("size-1.5 shrink-0 rounded-full", state.dot)} />
      <p className="min-w-48 flex-1 break-words">
        <span dir="auto" className="font-medium text-foreground/85">
          {state.title}
        </span>
        {state.detail && ` · ${state.detail}`}
      </p>
      {state.takeOver && (
        <Button variant="ghost" size="sm" disabled={pending} onClick={onTakeOver}>
          Take over
        </Button>
      )}
      {state.handBack && (
        <Button variant="secondary" size="sm" disabled={pending} onClick={onHandBack}>
          Hand back to {agent}
        </Button>
      )}
    </div>
  )
}

type Attempt = { words: string; inReplyTo?: string; key: string }

// What you began writing in each conversation, kept while you look at others.
const drafts = new Map<string, string>()
// Each conversation's reply on its way or whose answer was lost. Sending the same words again reuses its key, so the
// reply goes out once; one that went out clears it, so the same words after that are a new reply.
const attempts = new Map<string, Attempt>()

/** Your reply, sent from the account the customer wrote to. Enter sends; Shift+Enter starts a new line. */
function Composer({
  conversation,
  replyTo,
  onReplyTo,
}: {
  conversation: Conversation
  replyTo: ConversationMessage | undefined
  onReplyTo: (message: ConversationMessage | undefined) => void
}) {
  const box = useRef<HTMLTextAreaElement>(null)
  const reply = useMutation({
    mutationFn: ({ words, inReplyTo, key }: Attempt) =>
      superclerk.conversations.messages.create(conversation.id, { text: words, inReplyTo }, { idempotencyKey: key }),
    // Here, so a reply that goes out after you moved to another conversation leaves nothing behind to send twice.
    onSuccess: () => {
      drafts.delete(conversation.id)
      attempts.delete(conversation.id)
    },
  })
  const send = () => {
    const words = box.current!.value.trim()
    const inReplyTo = replyTo?.id
    if (!words || reply.isPending) return
    const last = attempts.get(conversation.id)
    const attempt = {
      words,
      inReplyTo,
      key: last?.words === words && last.inReplyTo === inReplyTo ? last.key : crypto.randomUUID(),
    }
    attempts.set(conversation.id, attempt)
    // The words stay in the box until the reply shows in the conversation, so one that fails is there to send again.
    reply.mutate(attempt, {
      onSuccess: () => {
        box.current!.value = ""
        onReplyTo(undefined)
      },
    })
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
      className="mx-auto w-full max-w-3xl shrink-0 px-3 pb-3 sm:px-6 sm:pb-5"
    >
      <div className="rounded-2xl bg-foreground/[0.045] p-2 focus-within:bg-foreground/[0.06]">
        {replyTo && (
          <div className="mb-1.5 flex items-center gap-2 rounded-lg bg-background/70 px-2.5 py-1.5 text-xs">
            <ArrowBendUpLeft className="size-3 shrink-0 text-muted-foreground" />
            <span dir="auto" className="min-w-0 flex-1 truncate text-foreground/80">
              {replyTo.text || "Attachment"}
            </span>
            <button
              type="button"
              aria-label="Don't reply to this message"
              onClick={() => onReplyTo(undefined)}
              className="flex size-5 cursor-pointer items-center justify-center rounded text-muted-foreground hover:text-foreground"
            >
              <X weight="bold" className="size-3" />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            ref={box}
            dir="auto"
            rows={1}
            aria-label={`Reply on ${app(conversation.appID).name}`}
            placeholder="Reply…"
            defaultValue={drafts.get(conversation.id)}
            readOnly={reply.isPending}
            onChange={(event) => drafts.set(conversation.id, event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
              event.preventDefault()
              send()
            }}
            className="peer max-h-48 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-[14px] leading-6 outline-none [field-sizing:content] placeholder:text-muted-foreground read-only:opacity-60"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={reply.isPending}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-foreground text-background peer-placeholder-shown:opacity-30 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ArrowUp weight="bold" className="size-4" />
          </button>
        </div>
      </div>
      <div className="px-2 pt-2 empty:hidden">
        <Problem error={reply.error} />
      </div>
    </form>
  )
}
