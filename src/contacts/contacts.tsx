import { ArrowLeft, MagnifyingGlass, Plus } from "@phosphor-icons/react"
import type { Contact } from "@superclerk/sdk"
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { clsx } from "clsx"
import { useState } from "react"

import { contactQuery, stagesQuery, superclerk, tagsQuery, useDebounced } from "@/api"
import { FormDialog } from "@/components/form-dialog"
import {
  Avatar,
  Button,
  chipClass,
  Empty,
  Field,
  Loading,
  Menu,
  MenuItem,
  More,
  Page,
  Pill,
  Problem,
  ROW,
  TextInput,
  TILE,
} from "@/components/ui"
import { ContactConversations, ContactFields, NewContact, Notes, PickContact } from "@/contacts/contact"
import { ago, reach } from "@/lib/inbox"

/** Back to the list, as you left it: its search and filters stay. */
const Back = () => (
  <Link
    to="/"
    search={(current) => ({ ...current, contact: undefined })}
    aria-label="Back to contacts"
    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/5"
  >
    <ArrowLeft className="size-4" />
  </Link>
)

/** Everyone your team keeps as a contact, or one of them. */
export function Contacts() {
  const { contact } = useSearch({ from: "/" })
  return contact ? <ContactPage key={contact} contactID={contact} /> : <ContactList />
}

function ContactList() {
  const search = useSearch({ from: "/" })
  const navigate = useNavigate()
  const filter = (change: Partial<typeof search>) =>
    navigate({ to: "/", search: (current) => ({ ...current, ...change }), replace: true })
  const searchFor = useDebounced((q: string) => filter({ q: q || undefined }))
  const stages = useQuery(stagesQuery).data ?? []
  const tags = useQuery(tagsQuery).data ?? []
  const contacts = useInfiniteQuery({
    queryKey: ["contacts", search.q, search.stage, search.tag, search.archived],
    queryFn: async ({ pageParam }) =>
      (
        await superclerk.contacts.list({
          search: search.q,
          lifecycleStageID: search.stage,
          tagID: search.tag,
          state: search.archived ? "archived" : "active",
          limit: 50,
          cursor: pageParam,
        })
      ).body,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    placeholderData: keepPreviousData,
  })
  const [creating, setCreating] = useState(false)
  const items = contacts.data?.pages.flatMap((page) => page.items)
  const tag = tags.find((item) => item.id === search.tag)
  return (
    <Page
      title="Contacts"
      description="Everyone who wrote to you on a channel you set AI up on, and anyone you add. Notes, tags and stage follow them across channels."
      actions={
        <Button size="lg" onClick={() => setCreating(true)}>
          <Plus weight="bold" className="size-4" />
          New contact
        </Button>
      }
    >
      <div className="space-y-3">
        <label className="relative block max-w-md">
          <MagnifyingGlass className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search contacts"
            placeholder="Search by name, email or phone"
            defaultValue={search.q}
            onChange={(event) => searchFor(event.target.value)}
            className="h-9 w-full rounded-full bg-foreground/[0.04] pr-3 pl-9 text-[13px] outline-none placeholder:text-muted-foreground focus-visible:bg-foreground/[0.06] max-sm:text-base"
          />
        </label>
        <div role="group" aria-label="Filter" className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => filter({ stage: undefined })} className={chipClass(!search.stage)}>
            Every stage
          </button>
          {stages.map((stage) => (
            <button
              key={stage.id}
              type="button"
              aria-pressed={search.stage === stage.id}
              onClick={() => filter({ stage: search.stage === stage.id ? undefined : stage.id })}
              className={chipClass(search.stage === stage.id)}
            >
              <span className="size-2 rounded-full" style={{ backgroundColor: stage.color }} />
              {stage.name}
            </button>
          ))}
          <Menu
            label="Tag"
            trigger={
              <button type="button" className={chipClass(tag !== undefined)}>
                {tag ? `Tag: ${tag.name}` : "Any tag"}
              </button>
            }
          >
            <MenuItem onSelect={() => filter({ tag: undefined })}>Any tag</MenuItem>
            {tags.map((item) => (
              <MenuItem key={item.id} onSelect={() => filter({ tag: item.id })}>
                <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
                {item.name}
              </MenuItem>
            ))}
          </Menu>
          <button
            type="button"
            aria-pressed={search.archived === true}
            onClick={() => filter({ archived: search.archived ? undefined : true })}
            className={chipClass(search.archived === true)}
          >
            Archived
          </button>
        </div>
      </div>
      {items ? (
        items.length === 0 ? (
          <Empty title={search.q || search.stage || search.tag ? "No matching contacts" : "No contacts yet"}>
            A contact is made for each customer who writes in, or add one by hand.
          </Empty>
        ) : (
          <ul className="grid gap-1.5">
            {items.map((item) => (
              <li key={item.id}>
                <Link to="/" search={{ ...search, contact: item.id }} className={clsx(ROW, "hover:bg-surface-strong")}>
                  <Avatar name={item.displayName} seed={item.id} className="size-8" />
                  <span className="min-w-0 flex-1">
                    <span dir="auto" className="block truncate text-sm font-medium">
                      {item.displayName}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">{reach(item)}</span>
                  </span>
                  <span className="flex flex-wrap gap-1 max-sm:hidden">
                    <Pill color={item.lifecycleStage.color}>{item.lifecycleStage.name}</Pill>
                    {item.tags.map((own) => (
                      <Pill key={own.id} color={own.color}>
                        {own.name}
                      </Pill>
                    ))}
                  </span>
                  <span className="w-28 text-right text-xs text-muted-foreground tabular-nums">
                    {item.conversationCount === 1 ? "1 conversation" : `${item.conversationCount} conversations`}
                    <span className="block">{ago(item.lastActivityAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : (
        <Loading query={contacts} />
      )}
      <More query={contacts} />
      {creating && (
        <NewContact
          onCreated={(contact) => navigate({ to: "/", search: { ...search, contact: contact.id } })}
          onClose={() => setCreating(false)}
        />
      )}
    </Page>
  )
}

/** One contact: their conversations beside their stage, tags, ways to reach them and your team's notes. */
function ContactPage({ contactID }: { contactID: string }) {
  const contact = useQuery(contactQuery(contactID))
  if (!contact.data)
    return (
      <div className="p-3">
        <Back />
        <Loading query={contact} />
      </div>
    )
  const merged = contact.data.mergedIntoContactID
  // A merged contact lives on in the one it went into.
  if (merged)
    return (
      <Empty title="This contact was merged">
        <Link
          to="/"
          search={(current) => ({ ...current, contact: merged })}
          className="font-medium text-foreground underline"
        >
          Open the contact it went into
        </Link>
      </Empty>
    )
  return <OpenContact contact={contact.data} />
}

function OpenContact({ contact }: { contact: Contact }) {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<"rename" | "merge">()
  const archived = contact.archivedAt !== null
  const change = useMutation({ mutationFn: (run: () => Promise<unknown>) => run() })
  const merge = useMutation({
    mutationFn: async (targetContactID: string) => {
      const target = await superclerk.contacts.get(targetContactID)
      return superclerk.contacts.merge(contact.id, {
        targetContactID,
        expectedSourceRevision: contact.revision,
        expectedTargetRevision: target.revision,
      })
    },
    // Here, not in mutate's callbacks: the refresh after it shows this page merged, which unmounts it first.
    onSuccess: (_, target) => navigate({ to: "/", search: (current) => ({ ...current, contact: target }) }),
  })
  const close = () => setDialog(undefined)
  return (
    <Page
      title={
        <>
          <Back />
          <Avatar name={contact.displayName} seed={contact.id} className="size-9" />
          <span dir="auto" className="truncate">
            {contact.displayName}
          </span>
        </>
      }
      description={archived ? `Archived · ${reach(contact)}` : reach(contact)}
      actions={
        <>
          {!archived && (
            <>
              <Button variant="secondary" onClick={() => setDialog("rename")}>
                Rename
              </Button>
              <Button variant="secondary" onClick={() => setDialog("merge")}>
                Merge
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            pending={change.isPending}
            onClick={() =>
              change.mutate(() =>
                archived
                  ? superclerk.contacts.unarchive(contact.id, { expectedRevision: contact.revision })
                  : superclerk.contacts.archive(contact.id, { expectedRevision: contact.revision }),
              )
            }
          >
            {archived ? "Restore" : "Archive"}
          </Button>
        </>
      }
    >
      <Problem error={change.error} />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <section aria-label="Conversations" className={TILE}>
          <h2 className="mb-2 text-[13px] font-semibold">Conversations</h2>
          <ContactConversations contact={contact} />
        </section>
        <div className="space-y-3">
          <ContactFields contact={contact} />
          <Notes contact={contact} />
        </div>
      </div>
      {dialog === "rename" && <Rename contact={contact} onClose={close} />}
      {dialog === "merge" && (
        <PickContact
          title={`Merge ${contact.displayName} into another contact`}
          description="The contact you pick stays, and takes this one's emails, phones, notes and conversations. This can't be undone."
          action="Merge"
          except={contact.id}
          mutation={merge}
          onPick={(target) => merge.mutate(target)}
          onClose={close}
        />
      )}
    </Page>
  )
}

function Rename({ contact, onClose }: { contact: Contact; onClose: () => void }) {
  // The contact as the dialog opened on it: a name someone saved since stops this save rather than being lost to it.
  const [revision] = useState(contact.revision)
  const queryClient = useQueryClient()
  const rename = useMutation({
    mutationFn: (displayName: string) =>
      superclerk.contacts.update(contact.id, { expectedRevision: revision, displayName }),
    // Stopped, it reads the contact again, so Rename opened again starts from the change that stopped it.
    onError: () => queryClient.invalidateQueries({ queryKey: contactQuery(contact.id).queryKey }),
  })
  return (
    <FormDialog
      title="Rename contact"
      description="The name your team and the AI call them by."
      action="Save"
      mutation={rename}
      onSubmit={(values) => rename.mutate(values.name!, { onSuccess: onClose })}
      onClose={onClose}
    >
      <Field label="Name">
        <TextInput name="name" required maxLength={200} defaultValue={contact.displayName} autoFocus />
      </Field>
    </FormDialog>
  )
}
