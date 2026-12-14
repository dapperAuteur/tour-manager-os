import { beforeEach, describe, expect, it, vi } from 'vitest'

// The sign-up server action checks the email with the WitUS Inbox's rule before Supabase is
// called. An address the Inbox refuses used to become an account whose Inbox copies left the
// email out, so BAM could not reply to that person.

const signUp = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({ auth: { signUp } }),
}))

import { signUpWithEmail } from './signup-action'
import { SIGNUP_EMAIL_MISSING, SIGNUP_EMAIL_REFUSED } from './signup-email'

const PASSWORD = 'Correct-Horse-Battery-9'

describe('signUpWithEmail', () => {
  beforeEach(() => {
    signUp.mockReset()
    signUp.mockResolvedValue({ data: { user: null, session: null }, error: null })
  })

  it.each(['name@b.c', 'a..b@example.com', 'x@-example.com'])(
    'refuses %j before any account call',
    async (email) => {
      const result = await signUpWithEmail({ email, password: PASSWORD, displayName: 'Jordan Lee' })
      expect(result).toEqual({ ok: false, error: SIGNUP_EMAIL_REFUSED })
      expect(signUp).not.toHaveBeenCalled()
    },
  )

  it.each(['', '   ', undefined])('asks for an email when it is %j, with no account call', async (email) => {
    const result = await signUpWithEmail({ email, password: PASSWORD, displayName: 'Jordan Lee' })
    expect(result).toEqual({ ok: false, error: SIGNUP_EMAIL_MISSING })
    expect(signUp).not.toHaveBeenCalled()
  })

  it('passes a normal address through to the account call', async () => {
    const result = await signUpWithEmail({
      email: 'jordan@example.com',
      password: PASSWORD,
      displayName: 'Jordan Lee',
    })
    expect(result).toEqual({ ok: true, email: 'jordan@example.com' })
    expect(signUp).toHaveBeenCalledTimes(1)
    expect(signUp).toHaveBeenCalledWith({
      email: 'jordan@example.com',
      password: PASSWORD,
      options: { data: { display_name: 'Jordan Lee' } },
    })
  })

  it('uses the trimmed address for the account and the result', async () => {
    const result = await signUpWithEmail({
      email: '  jordan@example.com \n',
      password: PASSWORD,
      displayName: '  Jordan Lee  ',
    })
    expect(result).toEqual({ ok: true, email: 'jordan@example.com' })
    expect(signUp.mock.calls[0]?.[0]).toMatchObject({
      email: 'jordan@example.com',
      options: { data: { display_name: 'Jordan Lee' } },
    })
  })

  it("passes Supabase's own error through, as the browser call did", async () => {
    signUp.mockResolvedValue({ data: { user: null, session: null }, error: { message: 'User already registered' } })
    const result = await signUpWithEmail({
      email: 'jordan@example.com',
      password: PASSWORD,
      displayName: 'Jordan Lee',
    })
    expect(result).toEqual({ ok: false, error: 'User already registered' })
  })
})
