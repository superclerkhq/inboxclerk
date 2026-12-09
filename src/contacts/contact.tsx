import { CaretDown, ChatCircle, Check, Envelope, Phone, Plus, X } from "@phosphor-icons/react"
import type { Contact, Conversation } from "@superclerk/sdk"
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { clsx } from "clsx"
import { useRef, useState } from "react"

import { all, stagesQuery, superclerk, tagsQuery, useDebounced } from "@/api"
import { FormDialog } from "@/components/form-dialog"
import {
  Avatar,
  Button,
  chipClass,
  Field,
  FIELD,
  fields,
  Loading,
  Logo,
  Menu,
  MenuItem,
  More,
  Pill,
  Problem,
  TextInput,
  TILE,
} from "@/components/ui"
import { ago, app, conversationName, dateTime, formatPhone, reach, rowNote, TAG_COLORS } from "@/lib/inbox"

const KIND_ICON = { email: Envelope, phone: Phone, provider_user: ChatCircle }
const PHONE_HINT = "A phone number starts with + and its country code, such as +14155552671."

/** A small ✕ that shows on hover over its row, for taking one thing off. */
const RemoveButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="ml-auto flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 max-md:opacity-100"
  >
    <X weight="bold" className="size-3" />
  </button>
)

/** An email when it holds an @, else a phone number. */
const identity = (value: string) => ({ kind: value.includes("@") ? ("email" as const) : ("phone" as const), value })

// The workspace's stages and tags are read while their menu is open, so a contact on screen costs no polling for them.
function StageItems({ current, onPick }: { current: string; onPick: (stageID: string) => void }) {
  return useQuery(stagesQuery).data?.map((stage) => (
    <MenuItem key={stage.id} onSelect={() => onPick(stage.id)}>
      <span className="size-2 rounded-full" style={{ backgroundColor: stage.color }} />
      {stage.name}
      {stage.id === current && <Check className="ml-auto size-3.5" />}
    </MenuItem>
  ))
}

function TagItems({ contact, onPick }: { contact: Contact; onPick: (tagID: string) => void }) {
  return useQuery(tagsQuery)
    .data?.filter((tag) => !contact.tags.some((own) => own.id === tag.id))
    .map((tag) => (
      <MenuItem key={tag.id} onSelect={() => onPick(tag.id)}>
        <span className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
        {tag.name}
      </MenuItem>
    ))
}

/** A contact's stage, tags and ways to reach them, each changed in place while the contact isn't archived. */
export function ContactFields({ contact }: { contact: Contact }) {
  const change = useMutation({ mutationFn: (run: () => Promise<unknown>) => run() })
  const [adding, setAdding] = useState<"tag" | "reach">()
  const locked = contact.archivedAt !== null
  return (
    <section aria-label="Details" className={clsx(TILE, "space-y-3 text-xs")}>
      <div className="flex flex-wrap items-center gap-1.5">
        {locked ? (
          <Pill color={contact.lifecycleStage.color}>{contact.lifecycleStage.name}</Pill>
        ) : (
          <Menu
            label="Stage"
            trigger={
              <button type="button" className="inline-flex cursor-pointer items-center gap-0.5 rounded-full">
                <Pill color={contact.lifecycleStage.color}>{contact.lifecycleStage.name}</Pill>
                <CaretDown className="size-3 text-muted-foreground" />
              </button>
            }
          >
            <StageItems
              current={contact.lifecycleStage.id}
              onPick={(lifecycleStageID) =>
                change.mutate(() =>
                  superclerk.contacts.update(contact.id, { expectedRevision: contact.revision, lifecycleStageID }),
                )
              }
            />
          </Menu>
        )}
        {contact.tags.map((tag) => (
          <Pill
            key={tag.id}
            color={tag.color}
            onRemove={
              locked
                ? undefined
                : () => change.mutate(() => superclerk.contacts.tags.remove(tag.id, { contactID: contact.id }))
            }
          >
            {tag.name}
          </Pill>
        ))}
        {!locked && (
          <Menu
            label="Add a tag"
            trigger={
              <button type="button" className={clsx(chipClass(false), "h-6 px-2 text-xs")}>
                <Plus weight="bold" className="size-3" />
                Tag
              </button>
            }
          >
            <TagItems
              contact={contact}
              onPick={(tagID) => change.mutate(() => superclerk.contacts.tags.add(tagID, { contactID: contact.id }))}
            />
            <MenuItem onSelect={() => setAdding("tag")}>
              <Plus className="size-3.5" />
              New tag…
            </MenuItem>
          </Menu>
        )}
      </div>
      <ul className="space-y-1.5">
        {contact.identities.map((item) => {
          const Icon = KIND_ICON[item.kind]
          return (
            <li key={item.id} className="group flex items-center gap-2">
              <Icon className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">
                {item.kind === "provider_user"
                  ? `${app(item.provider!).name} · ${item.value}`
                  : formatPhone(item.value)}
              </span>
              {/* One a conversation keeps leaves only by merging contacts. */}
              {!locked && !item.managedByConversation && (
                <RemoveButton
                  label={`Remove ${item.value}`}
                  onClick={() =>
                    change.mutate(() => superclerk.contacts.identities.delete(item.id, { contactID: contact.id }))
                  }
                />
              )}
            </li>
          )
        })}
      </ul>
      {!locked && (
        <button
          type="button"
          onClick={() => setAdding("reach")}
          className="flex cursor-pointer items-center gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <Plus weight="bold" className="size-3" />
          Add an email or phone
        </button>
      )}
      <Problem error={change.error} />
      {adding === "tag" && <NewTag contact={contact} onClose={() => setAdding(undefined)} />}
      {adding === "reach" && <AddReach contact={contact} onClose={() => setAdding(undefined)} />}
    </section>
  )
}

/** A tag the workspace hasn't got yet, put on this contact. */
function NewTag({ contact, onClose }: { contact: Contact; onClose: () => void }) {
  const create = useMutation({
    mutationFn: async (name: string) => {
      // Its colour comes from its name, so each tag keeps one without anyone choosing.
      const color = TAG_COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % TAG_COLORS.length]!
      const tag = await superclerk.tags.create({ name, color })
      await superclerk.contacts.tags.add(tag.id, { contactID: contact.id })
    },
  })
  return (
    <FormDialog
      title="New tag"
      description={`Tags group contacts, such as VIP or Wholesale. This one goes on ${contact.displayName}.`}
      action="Add tag"
      mutation={create}
      onSubmit={(values) => create.mutate(values.name!, { onSuccess: onClose })}
      onClose={onClose}
    >
      <Field label="Name">
        <TextInput name="name" required maxLength={60} autoFocus />
      </Field>
    </FormDialog>
  )
}

function AddReach({ contact, onClose }: { contact: Contact; onClose: () => void }) {
  const add = useMutation({
    mutationFn: (value: string) => superclerk.contacts.identities.create(contact.id, identity(value)),
  })
  return (
    <FormDialog
      title="Add an email or phone"
      description={`Another way to reach ${contact.displayName}. No other contact may hold it.`}
      action="Add"
      mutation={add}
      onSubmit={(values) => add.mutate(values.value!, { onSuccess: onClose })}
      onClose={onClose}
    >
      <Field label="Email or phone" hint={PHONE_HINT}>
        <TextInput name="value" required autoFocus />
      </Field>
    </FormDialog>
  )
}

/** What your team writes down about a contact, newest first. Notes stay with the contact in Superclerk. */
export function Notes({ contact }: { contact: Contact }) {
  const notes = useQuery({
    // A note written or deleted anywhere changes its contact, whose own reads bring the new revision: no polling here.
    queryKey: ["notes", contact.id, contact.revision],
    queryFn: () => all(superclerk.contacts.notes.list(contact.id, { limit: 100 })),
    placeholderData: keepPreviousData,
    refetchInterval: false,
  })
  // The note on its way, or whose answer was lost: the same words again reuse its key, so the note is added once.
  const attempt = useRef({ body: "", key: "" })
  const add = useMutation({
    mutationFn: ({ body, key }: { body: string; key: string }) =>
      superclerk.contacts.notes.create(contact.id, { body }, { idempotencyKey: key }),
  })
  const remove = useMutation({
    mutationFn: (noteID: string) => superclerk.contacts.notes.delete(noteID, { contactID: contact.id }),
  })
  return (
    <section aria-label="Notes" className={TILE}>
      <h3 className="text-[13px] font-semibold">Notes</h3>
      {/* An archived contact takes no new notes. */}
      {contact.archivedAt === null && (
        <form
          onSubmit={(event) => {
            const form = event.currentTarget
            const { body } = fields(event)
            if (!body || add.isPending) return
            if (body !== attempt.current.body) attempt.current = { body, key: crypto.randomUUID() }
            add.mutate(attempt.current, {
              onSuccess: () => {
                attempt.current = { body: "", key: "" }
                form.reset()
              },
            })
          }}
          className="group mt-2 space-y-2"
        >
          <textarea
            name="body"
            dir="auto"
            rows={2}
            aria-label="New note"
            placeholder="Write a note for your team…"
            readOnly={add.isPending}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") event.currentTarget.form!.requestSubmit()
            }}
            className={clsx(FIELD, "max-h-48 resize-none [field-sizing:content] read-only:opacity-60")}
          />
          <div className="flex items-center justify-end gap-3">
            <div className="mr-auto min-w-0">
              <Problem error={add.error} />
            </div>
            <Button
              type="submit"
              size="sm"
              pending={add.isPending}
              title="Add note (⌘⏎)"
              className="group-has-[textarea:placeholder-shown]:opacity-50"
            >
              Add note
            </Button>
          </div>
        </form>
      )}
      {notes.data ? (
        <ul className="mt-1">
          {notes.data.map((note) => (
            <li key={note.id} className="group py-2">
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <span className="font-medium">{note.createdBy.kind === "ai" ? note.createdBy.name : "Your team"}</span>·
                <time dateTime={note.createdAt}>{dateTime(Date.parse(note.createdAt))}</time>
                {contact.archivedAt === null && (
                  <RemoveButton label="Delete note" onClick={() => remove.mutate(note.id)} />
                )}
              </p>
              <p dir="auto" className="mt-1 text-[13.5px] leading-5 break-words whitespace-pre-wrap">
                {note.body}
              </p>
            </li>
          ))}
          {notes.data.length === 0 && <li className="pt-2 text-xs text-muted-foreground">No notes yet.</li>}
          <Problem error={remove.error} />
        </ul>
      ) : (
        <Loading query={notes} />
      )}
    </section>
  )
}

/** A contact's conversations on your accounts, newest activity first, but the one already open beside them. */
export function ContactConversations({ contact, except }: { contact: Contact; except?: string }) {
  const conversations = useInfiniteQuery({
    // Linking a conversation to the contact, or taking one away, changes the contact: the list reads again then.
    queryKey: ["conversations", "contact", contact.id, contact.revision],
    queryFn: async ({ pageParam }) =>
      (await superclerk.conversations.list({ contactID: contact.id, view: "all", limit: 20, cursor: pageParam })).body,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
    refetchInterval: false,
  })
  const items = conversations.data?.pages.flatMap((page) => page.items).filter((item) => item.id !== except)
  if (!items) return <Loading query={conversations} />
  return (
    <>
      {items.length === 0 && (
        <p className="text-xs text-muted-foreground">{except ? "No other conversations." : "No conversations yet."}</p>
      )}
      <ul className="space-y-1">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to="/"
              search={{ view: "all", conversation: item.id }}
              className="flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-foreground/[0.04]"
            >
              <Logo appID={item.appID} />
              <span className="min-w-0 flex-1">
                <span dir="auto" className="block truncate text-[13px]">
                  {formatPhone(item.accountLabel)}
                </span>
                <span dir="auto" className="block truncate text-xs text-muted-foreground">
                  {[rowNote(item), item.preview].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">{ago(item.lastActivityAt)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <More query={conversations} />
    </>
  )
}

/** A new contact, made by hand or for the person a conversation is with, and linked to it. */
export function NewContact({
  conversation,
  onCreated,
  onClose,
}: {
  conversation?: Conversation
  onCreated: (contact: Contact) => void
  onClose: () => void
}) {
  const create = useMutation({
    mutationFn: ({ name, reach }: Record<string, string>) =>
      superclerk.contacts.create({
        displayName: name!,
        identity: reach ? identity(reach) : undefined,
        ...(conversation && { conversationID: conversation.id, expectedConversationRevision: conversation.revision }),
      }),
  })
  return (
    <FormDialog
      title="New contact"
      description="Contacts keep a customer's notes, tags and stage across every channel they write from."
      action="Create contact"
      mutation={create}
      onSubmit={(values) => create.mutate(values, { onSuccess: onCreated })}
      onClose={onClose}
    >
      <Field label="Name">
        <TextInput
          name="name"
          required
          maxLength={200}
          defaultValue={conversation && conversationName(conversation)}
          autoFocus
        />
      </Field>
      <Field label="Email or phone, optional" hint={PHONE_HINT}>
        <TextInput name="reach" />
      </Field>
    </FormDialog>
  )
}

/** A dialog to choose a contact by part of their name, email or phone. */
export function PickContact({
  title,
  description,
  action,
  except,
  mutation,
  onPick,
  onClose,
}: {
  title: string
  description: string
  action: string
  except?: string
  mutation: { isPending: boolean; error: Error | null }
  onPick: (contactID: string) => void
  onClose: () => void
}) {
  const [search, setSearch] = useState("")
  const searchFor = useDebounced(setSearch)
  const found = useQuery({
    queryKey: ["contacts", "pick", search],
    queryFn: async () => (await superclerk.contacts.list({ search: search || undefined, limit: 8 })).items,
    placeholderData: keepPreviousData,
  })
  const choices = found.data?.filter((contact) => contact.id !== except)
  return (
    <FormDialog
      title={title}
      description={description}
      action={action}
      mutation={mutation}
      onSubmit={(values) => values.contact && onPick(values.contact)}
      onClose={onClose}
    >
      <TextInput
        type="search"
        aria-label="Search contacts"
        placeholder="Search by name, email or phone"
        onChange={(event) => searchFor(event.target.value)}
        autoFocus
      />
      {choices ? (
        <>
          <ul className="space-y-1">
            {choices.map((contact) => (
              <li key={contact.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 hover:bg-foreground/[0.04] has-checked:bg-foreground/[0.07]">
                  <input type="radio" name="contact" value={contact.id} required className="sr-only" />
                  <Avatar name={contact.displayName} seed={contact.id} className="size-7" />
                  <span className="min-w-0">
                    <span dir="auto" className="block truncate text-[13px] font-medium">
                      {contact.displayName}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{reach(contact)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {choices.length === 0 && <p className="px-3 text-xs text-muted-foreground">No contact matches.</p>}
          <Problem error={found.error} />
        </>
      ) : (
        <Loading query={found} />
      )}
    </FormDialog>
  )
}
