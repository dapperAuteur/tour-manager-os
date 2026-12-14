import { sendToInbox } from '@/lib/inbox-sender'
import { toInboxContract } from '@/lib/inbox-contract'

/**
 * Mirror an in-app feedback submission into the WitUS Inbox so BAM triages
 * every product's help/feedback/bug reports from one place
 * (inbox.witus.online → Triage agent). Supabase `feedback_threads` stays the
 * system of record; this is a non-blocking side-channel. Never throws — a
 * down/unconfigured Inbox must not break the user's submission.
 *
 * Call via `after()` (next/server) so it runs after the response is sent.
 *
 * Every submission goes through `toInboxContract` (lib/inbox-contract.ts) first, so a blank
 * name, a name over 255 characters, or an address the Inbox would refuse is left out or cut
 * instead of costing the whole mirror a 400. A refusal is logged with source, form_type and
 * HTTP status only (never the email, name or body) and is not retried: a 4xx is permanent.
 */

// feedback_threads.category → Inbox form_type (aligns with the Triage agent's
// category taxonomy: bug_report / feature_request / support_question).
const FORM_TYPE_BY_CATEGORY: Record<string, string> = {
  bug: 'tour-bug-report',
  feature: 'tour-feature-request',
  question: 'tour-support-question',
  praise: 'tour-praise',
  other: 'tour-feedback',
}

interface MirrorArgs {
  category: string
  subject: string
  content: string
  threadId: string
  /** A brand-new thread, or a follow-up reply on an existing one. */
  kind?: 'new' | 'reply'
  submitterEmail?: string | null
  submitterName?: string | null
}

export async function mirrorFeedbackToInbox(args: MirrorArgs): Promise<void> {
  const inboxUrl = process.env.INBOX_INGEST_URL
  const sourceSlug = process.env.INBOX_SOURCE_SLUG
  const hmacSecret = process.env.INBOX_INGEST_SECRET

  // Side-channel mirror, not the system of record. If it isn't configured
  // (local dev, preview without secrets) skip silently.
  if (!inboxUrl || !sourceSlug || !hmacSecret) return

  const formType = FORM_TYPE_BY_CATEGORY[args.category] ?? 'tour-feedback'

  try {
    const result = await sendToInbox({
      inboxUrl,
      sourceSlug,
      hmacSecret,
      submission: toInboxContract({
        form_type: formType,
        // Bugs ride the high-priority lane so Triage can SMS-escalate.
        priority: args.category === 'bug' ? 'high' : 'normal',
        ...(args.submitterEmail ? { submitter_email: args.submitterEmail } : {}),
        ...(args.submitterName ? { submitter_name: args.submitterName } : {}),
        payload: {
          kind: args.kind ?? 'new',
          category: args.category,
          subject: args.subject,
          content: args.content,
          thread_id: args.threadId,
          app: 'tour-witus',
          url: `https://tour.witus.online/feedback/${args.threadId}`,
        },
      }),
    })
    if (!result.ok) {
      // Log only non-sensitive routing fields — never body/secret/signature.
      console.error('[inbox-mirror] failed', {
        source: sourceSlug,
        form_type: formType,
        http_status: result.status,
      })
    }
  } catch (err) {
    console.error('[inbox-mirror] error', {
      source: sourceSlug,
      form_type: formType,
      err: err instanceof Error ? err.name : 'UnknownError',
    })
  }
}
