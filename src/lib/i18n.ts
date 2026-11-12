/**
 * The app's words. Each is its own English text with `{name}` slots, as in Superclerk's Inbox, so a screen copied from
 * there reads the same and a translation can key on it later.
 */
export function t(text: string, values: Record<string, string | number> = {}) {
  return text.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot))
}
