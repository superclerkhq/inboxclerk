import * as Dialog from "@radix-ui/react-dialog"
import { useState, type ReactNode } from "react"

import { Button, fields, Problem } from "@/components/ui"

const KEYCAP = "rounded-[5px] bg-current/10 px-1 text-[10.5px] leading-[18px] pointer-coarse:hidden"

/**
 * Every dialog of the app: a form with a title, what it does, its fields, and Cancel beside its action, which says why
 * its last try failed. It stays open while the action is pending. Mount it to open it.
 */
export function FormDialog({
  title,
  description,
  action,
  variant = "primary",
  mutation,
  onSubmit,
  onClose,
  children,
}: {
  title: string
  description: string
  action: string
  variant?: "primary" | "danger"
  mutation: { isPending: boolean; error: Error | null }
  onSubmit: (values: Record<string, string>) => void
  onClose: () => void
  children?: ReactNode
}) {
  // Radix hands focus back only to its own trigger, and these dialogs open from state.
  const [opener] = useState(() => document.activeElement as HTMLElement)
  // Once something is typed or picked, a click beside the dialog leaves it open; Cancel or Escape still close it.
  const [dirty, setDirty] = useState(false)
  return (
    <Dialog.Root
      open
      onOpenChange={() => {
        if (!mutation.isPending) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/15 motion-safe:animate-in motion-safe:fade-in-0 dark:bg-black/50" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            opener.focus()
          }}
          onInteractOutside={(event) => {
            if (dirty) event.preventDefault()
          }}
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-[480px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-2xl bg-card shadow-[0_0_0_0.5px_var(--chrome-edge),0_24px_56px_-12px_rgb(0_0_0/0.22)] outline-none duration-200 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95"
        >
          <form onChange={() => setDirty(true)} onSubmit={(event) => onSubmit(fields(event))}>
            <div className="space-y-1 px-6 py-5">
              <Dialog.Title className="text-[20px] leading-7 font-semibold tracking-[-0.02em]">{title}</Dialog.Title>
              <Dialog.Description className="text-[13.5px] leading-[21px] text-muted-foreground">
                {description}
              </Dialog.Description>
            </div>
            <fieldset disabled={mutation.isPending} className="min-w-0 space-y-4 px-6 pb-5 empty:hidden">
              {children}
              <Problem error={mutation.error} />
            </fieldset>
            {/* Pinned to the bottom, so a dialog taller than the screen keeps its actions in reach. */}
            <div className="sticky bottom-0 flex justify-end gap-1.5 bg-[color-mix(in_oklab,var(--foreground)_2.5%,var(--card))] px-4 py-2.5 shadow-[inset_0_0.5px_0_var(--chrome-edge)]">
              <Button
                type="button"
                variant="ghost"
                disabled={mutation.isPending}
                onClick={onClose}
                aria-keyshortcuts="Escape"
              >
                Cancel
                <kbd aria-hidden className={KEYCAP}>
                  esc
                </kbd>
              </Button>
              <Button type="submit" variant={variant} pending={mutation.isPending} aria-keyshortcuts="Enter">
                {action}
                <kbd aria-hidden className={KEYCAP}>
                  ↵
                </kbd>
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
