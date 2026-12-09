import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ sendToInbox: vi.fn() }))
vi.mock('@/lib/inbox-sender', () => ({ sendToInbox: h.sendToInbox }))

import { mirrorFeedbackToInbox } from '@/lib/feedback/inbox-mirror'

const args = {
  category: 'bug',
  subject: 'Advance sheet export',
  content: 'The PDF is blank.',
  threadId: 'thread-1',
  submitterEmail: 'jordan@example.com',
}

describe('mirrorFeedbackToInbox', () => {
  beforeEach(() => {
    h.sendToInbox.mockReset()
    vi.stubEnv('INBOX_INGEST_URL', 'https://inbox.example.test/api/ingest')
    vi.stubEnv('INBOX_SOURCE_SLUG', 'tour-witus')
    vi.stubEnv('INBOX_INGEST_SECRET', 'x'.repeat(32))
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('sends no blank name and caps a long one (the old mirror sent both as-is)', async () => {
    h.sendToInbox.mockResolvedValue({ ok: true, status: 200, id: 'sub-1' })

    await mirrorFeedbackToInbox({ ...args, submitterName: '   ' })
    await mirrorFeedbackToInbox({ ...args, submitterName: 'n'.repeat(300) })

    const first = h.sendToInbox.mock.calls[0]?.[0]?.submission
    const second = h.sendToInbox.mock.calls[1]?.[0]?.submission
    expect('submitter_name' in first).toBe(false)
    expect(second.submitter_name).toHaveLength(255)
    expect(first.submitter_email).toBe('jordan@example.com')
  })

  it('logs a refusal with source, form_type and status only', async () => {
    h.sendToInbox.mockResolvedValue({ ok: false, status: 400, detail: '{"ok":false}' })
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    await mirrorFeedbackToInbox({ ...args, submitterName: 'Jordan Lee' })

    expect(error).toHaveBeenCalledTimes(1)
    const logged = JSON.stringify(error.mock.calls)
    expect(logged).toContain('tour-bug-report')
    expect(logged).toContain('400')
    expect(logged).not.toContain('jordan@example.com')
    expect(logged).not.toContain('Jordan Lee')
    expect(logged).not.toContain('The PDF is blank.')
  })
})
