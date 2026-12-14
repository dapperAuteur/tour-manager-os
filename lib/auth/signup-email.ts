import { inboxEmail } from '@/lib/inbox-contract'

/**
 * The sign-up email check. A Tour account's address is the one its feedback mirror sends to the
 * WitUS Inbox (lib/feedback/inbox-mirror.ts), and the Inbox refuses some addresses that Supabase
 * Auth accepts (`name@b.c`, two dots in a row, a domain that starts with a hyphen). The mirror
 * then leaves the email out, so BAM cannot reply to that person from the Inbox. Checking with the
 * Inbox's own rule (`inboxEmail`) before the account exists keeps every account reachable.
 *
 * Kept apart from the server action because a 'use server' file may export only async functions.
 */

export const SIGNUP_EMAIL_MISSING = 'Enter your email address.'

export const SIGNUP_EMAIL_REFUSED =
  "That email address can't receive our messages. Use another one, like name@example.com."

export type SignupEmailCheck = { ok: true; email: string } | { ok: false; error: string }

/** Trim, then check with the Inbox's `submitter_email` rule. */
export function checkSignupEmail(raw: unknown): SignupEmailCheck {
  const email = typeof raw === 'string' ? raw.trim() : ''
  if (!email) return { ok: false, error: SIGNUP_EMAIL_MISSING }
  if (!inboxEmail.safeParse(email).success) return { ok: false, error: SIGNUP_EMAIL_REFUSED }
  return { ok: true, email }
}
