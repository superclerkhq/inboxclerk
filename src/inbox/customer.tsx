import { X } from "@phosphor-icons/react"
import * as Dialog from "@radix-ui/react-dialog"
import type { Conversation } from "@superclerk/sdk"
import { useMutation, useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useState, type ReactNode } from "react"

import { contactQuery, conversationQuery, superclerk } from "@/api"
import { Avatar, Button, Loading, TILE } from "@/components/ui"
import { ContactConversations, ContactFields, NewContact, Notes, PickContact } from "@/contacts/contact"
import { conversationName, reach } from "@/lib/inbox"

/** Beside a conversation wide enough for both: who it's with, what your team keeps on them, and their other chats. */
export function Customer({ conversationID }: { conversationID: string }) {
  return (
    <aside aria-label="Customer" className="hidden w-80 shrink-0 flex-col gap-3 overflow-y-auto p-3 xl:flex">
      <Details conversationID={conversationID} />
    </aside>
  )
}

/** The same over a narrower screen's conversation, from the edge, opened by `children`. */
export function CustomerSheet({ conversationID, children }: { conversationID: string; children: ReactNode }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/15 motion-safe:animate-in motion-safe:fade-in-0 dark:bg-black/50" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col gap-3 overflow-y-auto overscroll-contain bg-background p-3 pt-[max(--spacing(3),env(safe-area-inset-top))] shadow-[0_0_0_0.5px_var(--chrome-edge),0_24px_56px_-12px_rgb(0_0_0/0.22)] outline-none motion-safe:animate-in motion-safe:slide-in-from-right"
        >
          <div className="flex items-center justify-between px-1">
            <Dialog.Title className="text-[13px] font-semibold">Customer</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
            >
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <Details conversationID={conversationID} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function Details({ conversationID }: { conversationID: string }) {
  const conversation = useQuery(conversationQuery(conversationID)).data
  if (!conversation) return null
  // Keyed by contact, so a half-written note never carries over to the next person.
  if (conversation.contactID)
    return <Linked key={conversation.contactID} contactID={conversation.contactID} conversationID={conversation.id} />
  return <Unlinked key={conversation.id} conversation={conversation} />
}

function Linked({ contactID, conversationID }: { contactID: string; conversationID: string }) {
  const contact = useQuery(contactQuery(contactID))
  if (!contact.data) return <Loading query={contact} />
  return (
    <>
      <Link
        to="/"
        search={{ page: "contacts", contact: contactID }}
        className="flex items-center gap-3 rounded-xl px-1 py-1 hover:bg-foreground/[0.03]"
      >
        <Avatar name={contact.data.displayName} seed={contactID} className="size-10" />
        <span className="min-w-0">
          <span dir="auto" className="block truncate text-[15px] font-semibold">
            {contact.data.displayName}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{reach(contact.data)}</span>
        </span>
      </Link>
      <ContactFields contact={contact.data} />
      <Notes contact={contact.data} />
      <section aria-label="Other conversations" className={TILE}>
        <h3 className="mb-1 text-[13px] font-semibold">Other conversations</h3>
        <ContactConversations contact={contact.data} except={conversationID} />
      </section>
    </>
  )
}

/** A conversation with no contact yet: a new contact for them, or one they already are, in one step. */
function Unlinked({ conversation }: { conversation: Conversation }) {
  const [dialog, setDialog] = useState<"new" | "link">()
  const link = useMutation({
    mutationFn: (contactID: string) =>
      superclerk.conversations.update(conversation.id, { expectedRevision: conversation.revision, contactID }),
  })
  const name = conversationName(conversation)
  const close = () => setDialog(undefined)
  return (
    <section aria-label="Customer" className={TILE}>
      <div className="flex items-center gap-3">
        <Avatar name={name} seed={conversation.id} appID={conversation.appID} className="size-10" />
        <span className="min-w-0">
          <span dir="auto" className="block truncate text-[15px] font-semibold">
            {name}
          </span>
          <span className="block text-xs text-muted-foreground">
            {/* A group or shared thread can't belong to one contact. */}
            {conversation.linkable ? "Not a contact yet" : "A group chat, which no contact holds"}
          </span>
        </span>
      </div>
      {conversation.linkable && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => setDialog("new")}>
            New contact
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setDialog("link")}>
            They're a contact already
          </Button>
        </div>
      )}
      {dialog === "new" && <NewContact conversation={conversation} onCreated={close} onClose={close} />}
      {dialog === "link" && (
        <PickContact
          title={`Who is ${name}?`}
          description="Their notes, tags and other conversations show beside this one from now on."
          action="Link"
          mutation={link}
          onPick={(contactID) => link.mutate(contactID, { onSuccess: close })}
          onClose={close}
        />
      )}
    </section>
  )
}
