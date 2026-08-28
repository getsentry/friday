import type { Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';
import { bookingEvidence, eventActor } from './eventModel';
import { bookingEvidenceTimestamp, evidenceMatches } from './eventReservationPolicy';
import { appendRevision, loadSnapshot } from './eventStore';
import { assertExpectedRevision, confirmedNextAction } from './eventTransitions';
import {
  assertNonnegativeInteger,
  assertText,
  assertWebUrl,
  fail,
  normalizeEmail,
} from './eventValidation';

type Actor = Infer<typeof eventActor>;
type BookingEvidence = Infer<typeof bookingEvidence>;

export type RecordBookingConfirmationArgs = {
  eventId: Id<'events'>;
  approvalId: Id<'eventApprovals'>;
  expectedRevision: number;
  confirmedAt: number;
  evidence: BookingEvidence;
};

function normalizeEvidence(evidence: BookingEvidence): BookingEvidence {
  switch (evidence.kind) {
    case 'provider_confirmation':
      assertText(evidence.confirmationReference, 'Provider confirmation reference', 500);
      assertNonnegativeInteger(
        evidence.receivedAt,
        'Provider confirmation timestamp',
        Number.MAX_SAFE_INTEGER,
      );
      return {
        ...evidence,
        provider: assertText(evidence.provider, 'Confirmation provider'),
        actionUrl: assertWebUrl(evidence.actionUrl, 'Provider action URL'),
        sourceUrl: assertWebUrl(evidence.sourceUrl, 'Provider confirmation URL'),
      };
    case 'vendor_email_confirmation':
      assertNonnegativeInteger(
        evidence.receivedAt,
        'Vendor confirmation timestamp',
        Number.MAX_SAFE_INTEGER,
      );
      return {
        ...evidence,
        agentMailThreadId: assertText(evidence.agentMailThreadId, 'AgentMail thread ID'),
        vendorEmail: normalizeEmail(evidence.vendorEmail, 'Vendor email'),
        messageId: assertText(evidence.messageId, 'Vendor email message ID'),
      };
    case 'organizer_attestation':
      assertText(evidence.organizerId, 'Attesting organizer ID');
      assertText(evidence.reference, 'Organizer confirmation reference', 500);
      assertNonnegativeInteger(
        evidence.attestedAt,
        'Organizer attestation timestamp',
        Number.MAX_SAFE_INTEGER,
      );
      return evidence;
  }
}

function actorForEvidence(evidence: BookingEvidence, provider: string): Actor {
  switch (evidence.kind) {
    case 'provider_confirmation':
      return { kind: 'provider', provider };
    case 'vendor_email_confirmation':
      return {
        kind: 'vendor',
        agentMailThreadId: evidence.agentMailThreadId,
        vendorEmail: evidence.vendorEmail,
        messageId: evidence.messageId,
      };
    case 'organizer_attestation':
      return { kind: 'slack_user', slackUserId: evidence.organizerId };
  }
}

async function existingConfirmationMatches(
  ctx: MutationCtx,
  event: Doc<'events'>,
  args: RecordBookingConfirmationArgs,
  evidence: BookingEvidence,
): Promise<boolean> {
  if (event.bookingId === null) {
    return false;
  }
  const existing = await ctx.db.get('eventBookings', event.bookingId);
  if (
    existing &&
    existing.eventId === args.eventId &&
    existing.approvalId === args.approvalId &&
    existing.confirmedAt === args.confirmedAt &&
    evidenceMatches(existing.evidence, evidence)
  ) {
    return true;
  }
  fail('A different confirmation is already recorded.');
}

function assertCurrentApproval(event: Doc<'events'>, approval: Doc<'eventApprovals'>): void {
  if (
    event.phase !== 'booking' ||
    event.currentApprovalId !== approval._id ||
    event.selectedCandidateId !== approval.candidateId ||
    event.bookingRoute !== approval.action.route ||
    approval.status !== 'approved' ||
    approval.resolution?.kind !== 'approved' ||
    approval.invalidatedAt !== null
  ) {
    fail('This booking is not covered by the current approved action.');
  }
}

function assertEvidenceTiming(
  approval: Doc<'eventApprovals'>,
  evidence: BookingEvidence,
  confirmedAt: number,
): void {
  if (confirmedAt > approval.expiresAt) {
    fail('This approval expired before confirmation.');
  }
  if (approval.resolution?.kind !== 'approved') {
    fail('This booking is not covered by the current approved action.');
  }
  const evidenceAt = bookingEvidenceTimestamp(evidence);
  if (approval.resolution.resolvedAt > evidenceAt) {
    fail('Booking evidence cannot predate approval.');
  }
  if (evidenceAt > confirmedAt) {
    fail('Booking confirmation cannot predate its evidence.');
  }
  if (evidence.route !== approval.action.route) {
    fail('Confirmation evidence does not match the booking route.');
  }
}

function assertProviderEvidence(
  approval: Doc<'eventApprovals'>,
  evidence: Extract<BookingEvidence, { kind: 'provider_confirmation' }>,
): void {
  if (
    approval.action.actionUrl === null ||
    evidence.provider !== approval.action.provider ||
    evidence.actionUrl !== approval.action.actionUrl
  ) {
    fail('Provider confirmation must match the approved provider operation.');
  }
}

async function assertVendorEvidence(
  ctx: MutationCtx,
  event: Doc<'events'>,
  approval: Doc<'eventApprovals'>,
  evidence: Extract<BookingEvidence, { kind: 'vendor_email_confirmation' }>,
): Promise<void> {
  const inquiry =
    event.currentInquiryId === null
      ? null
      : await ctx.db.get('eventInquiries', event.currentInquiryId);
  if (
    !inquiry ||
    evidence.inquiryId !== event.currentInquiryId ||
    inquiry.eventId !== event._id ||
    inquiry.candidateId !== approval.candidateId ||
    evidence.agentMailThreadId !== inquiry.agentMailThreadId ||
    evidence.vendorEmail !== inquiry.vendorEmail ||
    evidence.receivedAt < inquiry.receivedAt
  ) {
    fail('Vendor confirmation must match the current inquiry operation.');
  }
}

async function assertEvidenceMatchesOperation(
  ctx: MutationCtx,
  event: Doc<'events'>,
  approval: Doc<'eventApprovals'>,
  evidence: BookingEvidence,
): Promise<void> {
  switch (evidence.kind) {
    case 'provider_confirmation':
      assertProviderEvidence(approval, evidence);
      return;
    case 'vendor_email_confirmation':
      await assertVendorEvidence(ctx, event, approval, evidence);
      return;
    case 'organizer_attestation':
      if (evidence.organizerId !== event.organizerId) {
        fail('Only the named organizer can attest a handoff booking.');
      }
  }
}

export async function recordBookingConfirmationHandler(
  ctx: MutationCtx,
  args: RecordBookingConfirmationArgs,
) {
  const evidence = normalizeEvidence(args.evidence);
  assertNonnegativeInteger(
    args.confirmedAt,
    'Booking confirmation timestamp',
    Number.MAX_SAFE_INTEGER,
  );
  const event = await ctx.db.get('events', args.eventId);
  if (!event) {
    fail('Event not found.');
  }
  if (await existingConfirmationMatches(ctx, event, args, evidence)) {
    return await loadSnapshot(ctx, args.eventId);
  }
  const approval = await ctx.db.get('eventApprovals', args.approvalId);
  if (!approval || approval.eventId !== args.eventId) {
    fail('Approval not found for this event.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  assertCurrentApproval(event, approval);
  assertEvidenceTiming(approval, evidence, args.confirmedAt);
  await assertEvidenceMatchesOperation(ctx, event, approval, evidence);
  const bookingId = await ctx.db.insert('eventBookings', {
    eventId: args.eventId,
    candidateId: approval.candidateId,
    approvalId: approval._id,
    route: approval.action.route,
    action: approval.action,
    evidence,
    confirmedAt: args.confirmedAt,
  });
  await appendRevision(ctx, event, {
    patch: { phase: 'confirmed', bookingId, nextAction: confirmedNextAction() },
    actor: actorForEvidence(evidence, approval.action.provider),
    details: { kind: 'booking_confirmed', bookingId, evidenceKind: evidence.kind },
    changedAt: args.confirmedAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}
