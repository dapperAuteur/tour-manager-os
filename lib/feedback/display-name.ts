import { INBOX_NAME_MAX } from '@/lib/inbox-contract'

/**
 * Best-effort human name from Supabase user metadata, for the Inbox mirror.
 *
 * Takes the FIRST non-blank of display_name, full_name and name, trimmed and capped at the
 * Inbox's 255-character name limit. Before 2026-12-09 this used `??`, so a stored display_name
 * of '' (the settings form saved whatever was typed) stopped the chain and the name was dropped
 * even when full_name existed, and the returned value was neither trimmed nor capped, so a name
 * over 255 characters cost the whole Inbox mirror a 400.
 */
export function displayNameOf(user: { user_metadata?: Record<string, unknown> }): string | null {
  const m = user.user_metadata ?? {}
  for (const n of [m.display_name, m.full_name, m.name]) {
    if (typeof n === 'string' && n.trim()) return n.trim().slice(0, INBOX_NAME_MAX)
  }
  return null
}
