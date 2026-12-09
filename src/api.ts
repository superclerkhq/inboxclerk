import { Superclerk } from "@superclerk/sdk"
import { queryOptions } from "@tanstack/react-query"
import { useRef } from "react"

const SIGNED_OUT = "Inboxclerk was signed out of Superclerk. Sign in again."

/** Calls go through this app's Worker, which adds the person's key: the browser sends none. */
export const superclerk = new Superclerk({
  apiKey: null,
  baseURL: `${location.origin}/api`,
  fetch: async (request) => {
    const response = await fetch(request)
    // The sign-in is over, as when its key was revoked in Superclerk: back to the sign-in screen.
    if (response.status === 401) location.replace(`/?problem=${encodeURIComponent(SIGNED_OUT)}`)
    return response
  },
})

/** `run`, once calls to it pause, as a search box's do: a list reads once for the word, not for every letter of it. */
export function useDebounced<T>(run: (value: T) => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  return (value: T) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => run(value), 250)
  }
}

/** Every item of a paged list the workspace keeps short, such as its Inbox accounts or tags. */
export async function all<T>(items: AsyncIterable<T>) {
  const found: T[] = []
  for await (const item of items) found.push(item)
  return found
}

// Read from more than one screen, so each has one definition and one cache.
export const accountsQuery = queryOptions({
  queryKey: ["accounts"],
  queryFn: () => all(superclerk.inbox.accounts.list({ limit: 100 })),
  // Its counts keep coming while you're in another tab, for the tab's title and the notice that a customer needs you.
  refetchIntervalInBackground: true,
})
export const conversationQuery = (id: string) =>
  queryOptions({ queryKey: ["conversation", id], queryFn: () => superclerk.conversations.get(id) })
export const contactQuery = (id: string) =>
  queryOptions({ queryKey: ["contact", id], queryFn: () => superclerk.contacts.get(id) })
// The workspace changes its stages and tags rarely: a change here reads them again, and nothing polls them.
export const stagesQuery = queryOptions({
  queryKey: ["stages"],
  queryFn: async () => (await superclerk.contacts.lifecycle.get()).stages,
  staleTime: Infinity,
  refetchInterval: false,
})
export const tagsQuery = queryOptions({
  queryKey: ["tags"],
  queryFn: () => all(superclerk.tags.list({ limit: 100 })),
  staleTime: Infinity,
  refetchInterval: false,
})
