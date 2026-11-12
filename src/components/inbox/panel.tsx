import { useState, type FormEvent, type ReactNode } from "react"
import { Plus } from "@phosphor-icons/react"

import { BusyButton, Button } from "@/components/common/button"
import { fieldTone, TextInput } from "@/components/common/form"
import { t } from "@/lib/i18n"
import { useAddNote, useContact, useConversation, useCreateContact, useNotes, type Conversation } from "@/lib/inbox"
import { cn } from "@/lib/utils"
import { Avatar, ConversationAvatar, formatDateTime, MutationError, primaryIdentity } from "./ui"

// Each part is a soft tile of its own beside the thread.
const WIDGET = "rounded-xl bg-muted/50 p-3"
const QUIET = "text-[12.5px] text-muted-foreground"

/** Beside a conversation wide enough for both: who it's with, and the notes your team keeps on them. */
export function ConversationPanel({ conversationID }: { conversationID: string }) {
  const conversation = useConversation(conversationID).data
  if (!conversation) return null
  const contactID = conversation.contactID
  return (
    <aside aria-label={t("Customer")} className="hidden w-80 shrink-0 flex-col gap-3 overflow-y-auto p-3 xl:flex">
      {contactID === null ? (
        <Unlinked key={conversation.id} conversation={conversation} />
      ) : (
        // Keyed by contact, so a half-written note never carries over to the next person.
        <ContactWork key={contactID} contactID={contactID} />
      )}
    </aside>
  )
}

function Widget({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className={WIDGET}>
      <h3 className="mb-1 flex h-7 items-center justify-between gap-2 text-[13px] font-semibold text-foreground">
        {title}
        {action}
      </h3>
      {children}
    </section>
  )
}

/** A conversation with no contact yet: who it's with, and a contact made for them in one step. */
function Unlinked({ conversation }: { conversation: Conversation }) {
  const [creating, setCreating] = useState(false)
  return (
    <section aria-label={t("Customer")} className={WIDGET}>
      <div className="flex min-w-0 items-center gap-3">
        <ConversationAvatar
          name={conversation.title}
          seed={conversation.id}
          appID={conversation.appID}
          className="size-10"
        />
        <span className="min-w-0 flex-1">
          <span className="bidi-auto block truncate text-[15px] font-semibold text-foreground">
            {conversation.title}
          </span>
          <span className={cn("block truncate", QUIET)}>{t("Not linked to a contact")}</span>
        </span>
      </div>
      {conversation.linkable && !creating ? (
        <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => setCreating(true)}>
          <Plus size={12} weight="bold" aria-hidden />
          {t("Create contact")}
        </Button>
      ) : null}
      {creating ? <CreateContact conversation={conversation} onCancel={() => setCreating(false)} /> : null}
    </section>
  )
}

function CreateContact({ conversation, onCancel }: { conversation: Conversation; onCancel: () => void }) {
  const create = useCreateContact(conversation)
  const [name, setName] = useState(conversation.title)
  const [reach, setReach] = useState("")

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = reach.trim()
    create.mutate({
      displayName: name.trim(),
      identity: value === "" ? undefined : { kind: value.includes("@") ? "email" : "phone", value },
    })
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
      <TextInput
        aria-label={t("Name")}
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="h-8 text-[13px]"
      />
      <TextInput
        aria-label={t("Email or phone")}
        placeholder={t("Email or phone, optional")}
        value={reach}
        onChange={(event) => setReach(event.target.value)}
        className="h-8 text-[13px]"
      />
      <MutationError error={create.error} />
      <div className="flex justify-end gap-1.5">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {t("Cancel")}
        </Button>
        <BusyButton type="submit" size="sm" pending={create.isPending} disabled={!name.trim()}>
          {t("Create")}
        </BusyButton>
      </div>
    </form>
  )
}

function ContactWork({ contactID }: { contactID: string }) {
  const contact = useContact(contactID).data
  if (!contact) return null
  return (
    <>
      <section aria-label={t("Contact")} className={WIDGET}>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={contact.displayName} seed={contactID} className="size-10 rounded-lg text-[13px]" />
          <span className="min-w-0">
            <span className="bidi-auto block truncate text-[15px] font-semibold text-foreground">
              {contact.displayName}
            </span>
            <span className={cn("block truncate", QUIET)}>{primaryIdentity(contact)}</span>
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="inline-flex h-5 max-w-full items-center gap-1.5 rounded bg-background/70 px-1.5 text-[10.5px] font-medium text-muted-foreground">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: contact.lifecycleStage.color }}
            />
            <span className="bidi-auto truncate">{contact.lifecycleStage.name}</span>
          </span>
          {contact.tags.map((tag) => (
            <span
              key={tag.id}
              className="inline-flex h-5 max-w-full items-center gap-1.5 rounded border border-border/70 px-1.5 text-[10.5px] text-foreground"
            >
              <span className="size-1.5 shrink-0 rounded-sm" style={{ backgroundColor: tag.color }} />
              <span className="bidi-auto truncate">{tag.name}</span>
            </span>
          ))}
        </div>
      </section>
      {/* The server takes no new notes for an archived contact. */}
      <Notes contactID={contactID} archived={contact.archivedAt !== null} />
    </>
  )
}

function Notes({ contactID, archived }: { contactID: string; archived: boolean }) {
  const query = useNotes(contactID)
  const add = useAddNote(contactID)
  const [body, setBody] = useState("")
  const text = body.trim()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!text) return
    add.mutate(text, { onSuccess: () => setBody("") })
  }

  return (
    <Widget title={t("Notes")}>
      {archived ? null : (
        <form onSubmit={submit} className="space-y-2">
          <textarea
            aria-label={t("New note")}
            dir="auto"
            rows={2}
            value={body}
            placeholder={t("Write a note…")}
            onChange={(event) => setBody(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") event.currentTarget.form?.requestSubmit()
            }}
            className={cn(fieldTone("outline"), "max-h-48 resize-none py-2 font-sans text-sm [field-sizing:content]")}
          />
          <div className="flex items-center justify-end gap-3">
            <div className="me-auto min-w-0">
              <MutationError error={add.error} />
            </div>
            <BusyButton type="submit" size="sm" pending={add.isPending} disabled={!text} title={t("Add note (⌘⏎)")}>
              {t("Add note")}
            </BusyButton>
          </div>
        </form>
      )}
      <MutationError error={query.error} />
      <ul className="flex flex-col">
        {query.data?.items.map((note) => (
          <li key={note.id} className="py-2">
            <p className="flex min-w-0 items-center gap-2 text-xs font-medium text-muted-foreground">
              <span className="bidi-auto truncate">
                {note.createdBy.kind === "ai" ? note.createdBy.name : t("Your team")}
              </span>
              <span className="text-muted-foreground/45">·</span>
              <time dateTime={note.createdAt} className="shrink-0 font-normal tabular-nums text-muted-foreground/70">
                {formatDateTime(Date.parse(note.createdAt))}
              </time>
            </p>
            <p dir="auto" className="mt-1.5 whitespace-pre-wrap break-words text-[13.5px] leading-5 text-foreground/85">
              {note.body}
            </p>
          </li>
        ))}
      </ul>
      {query.isSuccess && query.data.items.length === 0 ? <p className={QUIET}>{t("No notes yet.")}</p> : null}
    </Widget>
  )
}
