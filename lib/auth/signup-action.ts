'use server'

import { createClient } from '@/lib/supabase/server'
import { checkSignupEmail } from '@/lib/auth/signup-email'

export type SignUpResult = { ok: true; email: string } | { ok: false; error: string }

/**
 * Create a Tour account. The email is checked on the server, with the WitUS Inbox's rule, before
 * Supabase is called (lib/auth/signup-email.ts says why). Until 2026-12-14 the form called
 * `supabase.auth.signUp` from the browser, so there was no server step to put the check in.
 *
 * Everything after the check is what the browser call did: same Supabase call, same metadata,
 * same PKCE flow (the server client sets the code-verifier cookie the browser client used to
 * set), and Supabase's own error message is passed through unchanged.
 */
export async function signUpWithEmail(input: {
  email: unknown
  password: unknown
  displayName: unknown
}): Promise<SignUpResult> {
  const checked = checkSignupEmail(input.email)
  if (!checked.ok) return checked

  const password = typeof input.password === 'string' ? input.password : ''
  const displayName = typeof input.displayName === 'string' ? input.displayName : ''

  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email: checked.email,
    password,
    options: {
      data: {
        // Trimmed so a padded name is not stored as typed (the Inbox mirror reads it).
        display_name: displayName.trim(),
      },
    },
  })

  if (error) return { ok: false, error: error.message }
  return { ok: true, email: checked.email }
}
