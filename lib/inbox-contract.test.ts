import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { toInboxContract } from '@/lib/inbox-contract'
import { displayNameOf } from '@/lib/feedback/display-name'

// The Inbox's schema, copied from witus-inbox app/api/ingest/route.ts (origin/main 2026-12-09).
// One bad top-level field refuses the whole submission with a 400.
const InboxIngest = z.object({
  form_type: z.string().min(1).max(120),
  submitter_email: z.string().email().max(255).optional(),
  submitter_name: z.string().min(1).max(255).optional(),
  priority: z.enum(['normal', 'high']).default('normal'),
  payload: z.record(z.string(), z.unknown()),
})

// The helper before 2026-12-09 (lib/feedback/actions.ts).
function oldDisplayNameOf(user: { user_metadata?: Record<string, unknown> }): string | null {
  const m = user.user_metadata ?? {}
  const n = m.display_name ?? m.full_name ?? m.name
  return typeof n === 'string' && n.trim() ? n : null
}

const base = { form_type: 'tour-bug-report', priority: 'high' as const, payload: { thread_id: 't1' } }

describe('displayNameOf', () => {
  it('skips a blank display_name and uses full_name (the old ?? chain stopped at it)', () => {
    const user = { user_metadata: { display_name: '', full_name: 'Jordan Lee' } }
    expect(oldDisplayNameOf(user)).toBeNull()
    expect(displayNameOf(user)).toBe('Jordan Lee')
    expect(displayNameOf({ user_metadata: { display_name: '   ', name: ' Jo ' } })).toBe('Jo')
  })

  it('trims and caps a long name so the Inbox accepts it (the old value got a 400)', () => {
    const long = `  ${'n'.repeat(300)}  `
    const user = { user_metadata: { display_name: long } }
    expect(InboxIngest.safeParse({ ...base, submitter_name: oldDisplayNameOf(user) }).success).toBe(false)
    const name = displayNameOf(user)
    expect(name).toHaveLength(255)
    expect(InboxIngest.safeParse({ ...base, submitter_name: name }).success).toBe(true)
  })

  it('returns null when no field has a name', () => {
    expect(displayNameOf({ user_metadata: { display_name: ' ', full_name: 7 } })).toBeNull()
    expect(displayNameOf({})).toBeNull()
  })
})

describe('toInboxContract', () => {
  it('omits a blank or whitespace-only name instead of sending it', () => {
    for (const blank of ['', '   ', '\t']) {
      const shaped = toInboxContract({ ...base, submitter_name: blank })
      expect('submitter_name' in shaped).toBe(false)
      expect(InboxIngest.safeParse(shaped).success).toBe(true)
    }
  })

  it('omits an email the Inbox would refuse, and keeps a good one trimmed', () => {
    for (const bad of [`${'a'.repeat(250)}@example.com`, 'sam@example.c', 'first&last@example.com', ' ']) {
      const shaped = toInboxContract({ ...base, submitter_email: bad })
      expect('submitter_email' in shaped).toBe(false)
      expect(InboxIngest.safeParse(shaped).success).toBe(true)
    }
    expect(toInboxContract({ ...base, submitter_email: ' sam@example.com ' }).submitter_email).toBe('sam@example.com')
  })

  it('caps a long name and form_type, and leaves the payload alone', () => {
    const shaped = toInboxContract({ ...base, form_type: 'f'.repeat(200), submitter_name: 'n'.repeat(300) })
    expect(shaped.form_type).toHaveLength(120)
    expect(shaped.submitter_name).toHaveLength(255)
    expect(shaped.payload).toEqual(base.payload)
  })
})
