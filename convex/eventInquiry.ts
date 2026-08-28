import type { Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';
import { reservationAction } from './eventModel';
import { normalizeReservationAction, reservationActionsMatch } from './eventReservationPolicy';
import { appendRevision, loadSnapshot } from './eventStore';
import { assertExpectedRevision, prepareBookingApprovalNextAction } from './eventTransitions';
import { assertNonnegativeInteger, assertText, fail, normalizeEmail } from './eventValidation';

type ReservationAction = Infer<typeof reservationAction>;

export type RecordVendorInquiryTermsArgs = {
  eventId: Id<'events'>;
  expectedRevision: number;
  action: ReservationAction;
  outboundMessageId: string;
  inboundMessageId: string;
  agentMailThreadId: string;
  vendorEmail: string;
  sentAt: number;
  receivedAt: number;
};

type InquiryInput = {
  action: ReservationAction;
  outboundMessageId: string;
  inboundMessageId: string;
  agentMailThreadId: string;
  vendorEmail: string;
  sentAt: number;
  receivedAt: number;
};

function normalizeInquiryInput(args: RecordVendorInquiryTermsArgs): InquiryInput {
  assertNonnegativeInteger(args.sentAt, 'Inquiry sent timestamp', Number.MAX_SAFE_INTEGER);
  assertNonnegativeInteger(args.receivedAt, 'Inquiry received timestamp', Number.MAX_SAFE_INTEGER);
  return {
    action: normalizeReservationAction(args.action),
    outboundMessageId: assertText(args.outboundMessageId, 'Outbound message ID'),
    inboundMessageId: assertText(args.inboundMessageId, 'Inbound message ID'),
    agentMailThreadId: assertText(args.agentMailThreadId, 'AgentMail thread ID'),
    vendorEmail: normalizeEmail(args.vendorEmail, 'Vendor email'),
    sentAt: args.sentAt,
    receivedAt: args.receivedAt,
  };
}

function inquiryMatches(
  inquiry: Doc<'eventInquiries'>,
  candidateId: Id<'eventCandidates'>,
  input: InquiryInput,
): boolean {
  return (
    inquiry.candidateId === candidateId &&
    reservationActionsMatch(inquiry.action, input.action) &&
    inquiry.outboundMessageId === input.outboundMessageId &&
    inquiry.agentMailThreadId === input.agentMailThreadId &&
    inquiry.vendorEmail === input.vendorEmail &&
    inquiry.sentAt === input.sentAt &&
    inquiry.receivedAt === input.receivedAt
  );
}

function assertCurrentInquiryCandidate(
  event: Doc<'events'>,
  candidate: Doc<'eventCandidates'>,
  action: ReservationAction,
): void {
  if (
    event.phase !== 'outreach' ||
    event.selectedCandidateId !== candidate._id ||
    event.bookingRoute !== 'inquiry' ||
    event.currentApprovalId !== null ||
    !candidateMatchesInquiry(event, candidate, action)
  ) {
    fail('Inquiry terms must match the current selected inquiry candidate.');
  }
}

function candidateMatchesInquiry(
  event: Doc<'events'>,
  candidate: Doc<'eventCandidates'>,
  action: ReservationAction,
): boolean {
  return (
    candidate.researchGeneration === event.researchGeneration &&
    candidate.status === 'viable' &&
    candidate.bookingRoute === 'inquiry' &&
    action.route === 'inquiry' &&
    candidate.provider === action.provider &&
    candidate.name === action.venueName &&
    (candidate.currency === null || candidate.currency === action.currency)
  );
}

async function findRecordedInquiry(
  ctx: MutationCtx,
  eventId: Id<'events'>,
  inboundMessageId: string,
) {
  return await ctx.db
    .query('eventInquiries')
    .withIndex('by_eventId_and_inboundMessageId', (query) =>
      query.eq('eventId', eventId).eq('inboundMessageId', inboundMessageId),
    )
    .unique();
}

export async function recordVendorInquiryTermsHandler(
  ctx: MutationCtx,
  args: RecordVendorInquiryTermsArgs,
) {
  const input = normalizeInquiryInput(args);
  const event = await ctx.db.get('events', args.eventId);
  const candidate = await ctx.db.get('eventCandidates', input.action.candidateId);
  if (!event || !candidate || candidate.eventId !== args.eventId) {
    fail('Candidate not found for this event.');
  }
  const recorded = await findRecordedInquiry(ctx, event._id, input.inboundMessageId);
  if (recorded) {
    if (inquiryMatches(recorded, candidate._id, input)) {
      return await loadSnapshot(ctx, event._id);
    }
    fail('A different vendor inquiry is already recorded for this inbound message.');
  }
  if (event.currentInquiryId !== null) {
    fail('A different vendor inquiry is already recorded for this event.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  assertCurrentInquiryCandidate(event, candidate, input.action);
  if (args.sentAt < event.updatedAt) {
    fail('The inquiry cannot be sent before the current outreach started.');
  }
  if (args.receivedAt < args.sentAt) {
    fail('The inquiry response cannot arrive before the inquiry was sent.');
  }
  const inquiryId = await ctx.db.insert('eventInquiries', {
    eventId: event._id,
    candidateId: candidate._id,
    action: input.action,
    outboundMessageId: input.outboundMessageId,
    inboundMessageId: input.inboundMessageId,
    agentMailThreadId: input.agentMailThreadId,
    vendorEmail: input.vendorEmail,
    sentAt: args.sentAt,
    receivedAt: args.receivedAt,
    createdAt: args.receivedAt,
  });
  await appendRevision(ctx, event, {
    patch: { currentInquiryId: inquiryId, nextAction: prepareBookingApprovalNextAction() },
    actor: {
      kind: 'vendor',
      agentMailThreadId: input.agentMailThreadId,
      vendorEmail: input.vendorEmail,
      messageId: input.inboundMessageId,
    },
    details: {
      kind: 'vendor_inquiry_terms_recorded',
      inquiryId,
      outboundMessageId: input.outboundMessageId,
      inboundMessageId: input.inboundMessageId,
    },
    changedAt: args.receivedAt,
  });
  return await loadSnapshot(ctx, event._id);
}
