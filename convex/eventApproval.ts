import type { Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';
import { approvalResolution, reservationAction } from './eventModel';
import {
  assertReservationActionMatchesConstraints,
  normalizeReservationAction,
  reservationActionsMatch,
} from './eventReservationPolicy';
import { appendRevision, type EventPatch, loadSnapshot } from './eventStore';
import {
  approvalNextAction,
  assertExpectedRevision,
  bookingNextAction,
  decisionNextAction,
  prepareBookingApprovalNextAction,
} from './eventTransitions';
import { assertNonnegativeInteger, assertText, fail } from './eventValidation';

type ApprovalResolution = Infer<typeof approvalResolution>;
type ReservationAction = Infer<typeof reservationAction>;
type ApprovalDecision = 'approved' | 'rejected';

export type RequestBookingApprovalArgs = {
  eventId: Id<'events'>;
  expectedRevision: number;
  requestId: string;
  requestedAt: number;
  expiresAt: number;
  action: ReservationAction;
};

export type ResolveBookingApprovalArgs = {
  eventId: Id<'events'>;
  approvalId: Id<'eventApprovals'>;
  expectedRevision: number;
  organizerId: string;
  interactionId: string;
  resolution: ApprovalDecision;
  resolvedAt: number;
};

type ApprovalRequest = {
  action: ReservationAction;
  requestId: string;
};

function normalizeApprovalRequest(args: RequestBookingApprovalArgs): ApprovalRequest {
  const action = normalizeReservationAction(args.action);
  if (action.route === 'instant' && action.actionUrl === null) {
    fail('An instant booking action needs a provider action URL.');
  }
  assertNonnegativeInteger(args.requestedAt, 'Approval request timestamp', Number.MAX_SAFE_INTEGER);
  assertNonnegativeInteger(args.expiresAt, 'Approval expiry timestamp', Number.MAX_SAFE_INTEGER);
  if (args.expiresAt <= args.requestedAt) {
    fail('An approval must expire after it is requested.');
  }
  return { action, requestId: assertText(args.requestId, 'Approval request ID') };
}

function approvalRequestMatches(
  approval: Doc<'eventApprovals'>,
  candidateId: Id<'eventCandidates'>,
  request: ApprovalRequest,
  args: RequestBookingApprovalArgs,
): boolean {
  return (
    approval.candidateId === candidateId &&
    reservationActionsMatch(approval.action, request.action) &&
    approval.requestedAt === args.requestedAt &&
    approval.expiresAt === args.expiresAt
  );
}

function assertApprovalCandidate(
  event: Doc<'events'>,
  candidate: Doc<'eventCandidates'>,
  action: ReservationAction,
): void {
  if (!hasSelectedRoute(event, candidate._id, action)) {
    fail('Select this candidate on its booking route before requesting approval.');
  }
  if (event.currentApprovalId !== null || !candidateMatchesAction(event, candidate, action)) {
    fail('The exact approval action must match the current selected candidate.');
  }
}

function hasSelectedRoute(
  event: Doc<'events'>,
  candidateId: Id<'eventCandidates'>,
  action: ReservationAction,
): boolean {
  const phaseIsValid =
    action.route === 'inquiry' ? event.phase === 'outreach' : event.phase === 'decision';
  return phaseIsValid && event.selectedCandidateId === candidateId;
}

function candidateMatchesAction(
  event: Doc<'events'>,
  candidate: Doc<'eventCandidates'>,
  action: ReservationAction,
): boolean {
  return (
    event.bookingRoute === action.route &&
    candidate.status === 'viable' &&
    candidate.researchGeneration === event.researchGeneration &&
    candidate.bookingRoute === action.route &&
    candidate.provider === action.provider &&
    candidate.name === action.venueName &&
    (candidate.currency === null || candidate.currency === action.currency)
  );
}

async function validateConstraints(
  ctx: MutationCtx,
  eventId: Id<'events'>,
  action: ReservationAction,
): Promise<void> {
  const constraints = await ctx.db
    .query('eventConstraints')
    .withIndex('by_eventId', (query) => query.eq('eventId', eventId))
    .take(17);
  if (constraints.length > 16) {
    fail('An event cannot have more than 16 current constraints.');
  }
  assertReservationActionMatchesConstraints(
    action,
    constraints.map((constraint) => constraint.definition),
  );
}

async function validateInquiryApproval(
  ctx: MutationCtx,
  event: Doc<'events'>,
  input: { candidateId: Id<'eventCandidates'>; action: ReservationAction; requestedAt: number },
): Promise<void> {
  const { candidateId, action, requestedAt } = input;
  if (action.route !== 'inquiry') {
    return;
  }
  const inquiry =
    event.currentInquiryId === null
      ? null
      : await ctx.db.get('eventInquiries', event.currentInquiryId);
  if (
    !inquiry ||
    inquiry.eventId !== event._id ||
    inquiry.candidateId !== candidateId ||
    !reservationActionsMatch(inquiry.action, action)
  ) {
    fail('Record the current vendor inquiry terms before requesting approval.');
  }
  if (requestedAt < inquiry.receivedAt) {
    fail('Approval cannot be requested before the inquiry response arrived.');
  }
}

export async function requestBookingApprovalHandler(
  ctx: MutationCtx,
  args: RequestBookingApprovalArgs,
) {
  const request = normalizeApprovalRequest(args);
  const event = await ctx.db.get('events', args.eventId);
  const candidate = await ctx.db.get('eventCandidates', request.action.candidateId);
  if (!event || !candidate || candidate.eventId !== args.eventId) {
    fail('Candidate not found for this event.');
  }
  const recordedRequest = await ctx.db
    .query('eventApprovals')
    .withIndex('by_eventId_and_requestId', (query) =>
      query.eq('eventId', event._id).eq('requestId', request.requestId),
    )
    .unique();
  if (recordedRequest) {
    if (approvalRequestMatches(recordedRequest, candidate._id, request, args)) {
      return await loadSnapshot(ctx, event._id);
    }
    fail('A different approval request is already recorded for this request ID.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  assertApprovalCandidate(event, candidate, request.action);
  await validateConstraints(ctx, event._id, request.action);
  await validateInquiryApproval(ctx, event, {
    candidateId: candidate._id,
    action: request.action,
    requestedAt: args.requestedAt,
  });
  const approvalId = await ctx.db.insert('eventApprovals', {
    eventId: args.eventId,
    candidateId: candidate._id,
    requestId: request.requestId,
    eventRevisionAtRequest: event.revision + 1,
    requiredApproverId: event.organizerId,
    action: request.action,
    status: 'pending',
    resolution: null,
    invalidatedAt: null,
    invalidationReason: null,
    requestedAt: args.requestedAt,
    expiresAt: args.expiresAt,
  });
  await appendRevision(ctx, event, {
    patch: { phase: 'approval', currentApprovalId: approvalId, nextAction: approvalNextAction() },
    actor: { kind: 'agent' },
    details: { kind: 'approval_requested', approvalId },
    changedAt: args.requestedAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}

function resolutionMatches(
  current: ApprovalResolution,
  args: ResolveBookingApprovalArgs,
  organizerId: string,
  interactionId: string,
): boolean {
  const sameDecision =
    current.kind === 'expired'
      ? current.requestedDecision === args.resolution
      : current.kind === args.resolution;
  return (
    sameDecision &&
    current.resolvedBy === organizerId &&
    current.resolvedAt === args.resolvedAt &&
    current.interactionId === interactionId
  );
}

function buildResolution(
  approval: Doc<'eventApprovals'>,
  args: ResolveBookingApprovalArgs,
  organizerId: string,
  interactionId: string,
): ApprovalResolution {
  if (args.resolvedAt > approval.expiresAt) {
    return {
      kind: 'expired',
      requestedDecision: args.resolution,
      resolvedAt: args.resolvedAt,
      resolvedBy: organizerId,
      interactionId,
    };
  }
  return {
    kind: args.resolution,
    resolvedAt: args.resolvedAt,
    resolvedBy: organizerId,
    interactionId,
  };
}

function resolutionPatch(
  event: Doc<'events'>,
  approval: Doc<'eventApprovals'>,
  resolution: ApprovalResolution,
): EventPatch {
  const approved = resolution.kind === 'approved';
  const resetInquiry = !approved && approval.action.route === 'inquiry';
  return {
    phase: approved ? 'booking' : 'decision',
    selectedCandidateId: resetInquiry ? null : event.selectedCandidateId,
    bookingRoute: resetInquiry ? null : event.bookingRoute,
    currentInquiryId: resetInquiry ? null : event.currentInquiryId,
    currentApprovalId: approved ? approval._id : null,
    nextAction: approved
      ? bookingNextAction(approval.action.route)
      : resetInquiry
        ? decisionNextAction()
        : prepareBookingApprovalNextAction(),
  };
}

function assertResolvableApproval(
  event: Doc<'events'>,
  approval: Doc<'eventApprovals'>,
  organizerId: string,
): void {
  if (
    event.phase !== 'approval' ||
    event.currentApprovalId !== approval._id ||
    approval.status !== 'pending' ||
    approval.invalidatedAt !== null ||
    approval.eventRevisionAtRequest !== event.revision
  ) {
    fail('Only the event current pending approval can be resolved.');
  }
  if (event.organizerId !== organizerId || approval.requiredApproverId !== organizerId) {
    fail('Only the named organizer can resolve this approval.');
  }
}

export async function resolveBookingApprovalHandler(
  ctx: MutationCtx,
  args: ResolveBookingApprovalArgs,
) {
  const organizerId = assertText(args.organizerId, 'Organizer Slack user ID');
  const interactionId = assertText(args.interactionId, 'Approval interaction ID');
  assertNonnegativeInteger(
    args.resolvedAt,
    'Approval resolution timestamp',
    Number.MAX_SAFE_INTEGER,
  );
  const event = await ctx.db.get('events', args.eventId);
  const approval = await ctx.db.get('eventApprovals', args.approvalId);
  if (!event || !approval || approval.eventId !== args.eventId) {
    fail('Approval not found for this event.');
  }
  if (approval.resolution !== null) {
    if (resolutionMatches(approval.resolution, args, organizerId, interactionId)) {
      return await loadSnapshot(ctx, event._id);
    }
    fail('A different approval resolution is already recorded.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  assertResolvableApproval(event, approval, organizerId);
  const resolution = buildResolution(approval, args, organizerId, interactionId);
  await ctx.db.patch('eventApprovals', approval._id, {
    status: resolution.kind,
    resolution,
  });
  await appendRevision(ctx, event, {
    patch: resolutionPatch(event, approval, resolution),
    actor: { kind: 'slack_user', slackUserId: organizerId },
    details: {
      kind: 'approval_resolved',
      approvalId: approval._id,
      resolution: resolution.kind,
    },
    changedAt: args.resolvedAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}
