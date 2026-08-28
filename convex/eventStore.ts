import type { PaginationOptions } from 'convex/server';
import type { Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx, QueryCtx } from './_generated/server';
import { eventActor, eventLogDetails, eventRevisionState } from './eventModel';
import { assertAllowedTransition } from './eventTransitions';
import { assertNonnegativeInteger, fail } from './eventValidation';

type Actor = Infer<typeof eventActor>;
type EventLogDetails = Infer<typeof eventLogDetails>;
type EventRevisionState = Infer<typeof eventRevisionState>;

export type EventPatch = Partial<
  Pick<
    Doc<'events'>,
    | 'phase'
    | 'researchGeneration'
    | 'researchStartedAt'
    | 'selectedCandidateId'
    | 'bookingRoute'
    | 'currentInquiryId'
    | 'currentApprovalId'
    | 'bookingId'
    | 'nextAction'
  >
>;

export type RevisionChange = {
  patch: EventPatch;
  actor: Actor;
  details: EventLogDetails;
  changedAt: number;
};

export function revisionState(event: Doc<'events'>): EventRevisionState {
  return {
    revision: event.revision,
    phase: event.phase,
    researchGeneration: event.researchGeneration,
    researchStartedAt: event.researchStartedAt,
    selectedCandidateId: event.selectedCandidateId,
    bookingRoute: event.bookingRoute,
    currentInquiryId: event.currentInquiryId,
    currentApprovalId: event.currentApprovalId,
    bookingId: event.bookingId,
    nextAction: event.nextAction,
    updatedAt: event.updatedAt,
  };
}

export async function loadSnapshot(ctx: QueryCtx | MutationCtx, eventId: Id<'events'>) {
  const event = await ctx.db.get('events', eventId);
  if (!event) {
    fail('Event not found.');
  }
  const [constraints, candidates, approvals] = await Promise.all([
    ctx.db
      .query('eventConstraints')
      .withIndex('by_eventId', (query) => query.eq('eventId', eventId))
      .take(17),
    ctx.db
      .query('eventCandidates')
      .withIndex('by_eventId_and_researchGeneration_and_sourceUrl', (query) =>
        query.eq('eventId', eventId).eq('researchGeneration', event.researchGeneration),
      )
      .take(11),
    ctx.db
      .query('eventApprovals')
      .withIndex('by_eventId_and_requestedAt', (query) => query.eq('eventId', eventId))
      .order('desc')
      .take(20),
  ]);
  const currentInquiry =
    event.currentInquiryId === null
      ? null
      : await ctx.db.get('eventInquiries', event.currentInquiryId);
  if (event.currentInquiryId !== null && (!currentInquiry || currentInquiry.eventId !== eventId)) {
    fail('The event inquiry reference is invalid.');
  }
  const booking =
    event.bookingId === null ? null : await ctx.db.get('eventBookings', event.bookingId);
  if (event.bookingId !== null && (!booking || booking.eventId !== eventId)) {
    fail('The event booking reference is invalid.');
  }
  return { event, constraints, candidates, approvals, currentInquiry, booking };
}

export async function appendRevision(
  ctx: MutationCtx,
  event: Doc<'events'>,
  change: RevisionChange,
): Promise<number> {
  const { patch, actor, details, changedAt } = change;
  assertNonnegativeInteger(changedAt, 'Change timestamp', Number.MAX_SAFE_INTEGER);
  if (changedAt < event.updatedAt) {
    fail('A revision timestamp cannot be earlier than the current event timestamp.');
  }
  const phase = patch.phase ?? event.phase;
  assertAllowedTransition(event.phase, phase);
  const revision = event.revision + 1;
  const beforeState = revisionState(event);
  const afterState: EventRevisionState = {
    ...beforeState,
    ...patch,
    revision,
    phase,
    updatedAt: changedAt,
  };
  await ctx.db.patch('events', event._id, { ...patch, revision, updatedAt: changedAt });
  await ctx.db.insert('eventLogs', {
    eventId: event._id,
    revision,
    beforeState,
    afterState,
    actor,
    details,
    createdAt: changedAt,
  });
  return revision;
}

export async function invalidateApproval(
  ctx: MutationCtx,
  approvalId: Id<'eventApprovals'> | null,
  invalidatedAt: number,
  reason: string,
): Promise<void> {
  if (approvalId === null) {
    return;
  }
  const approval = await ctx.db.get('eventApprovals', approvalId);
  if (!approval || approval.status === 'rejected' || approval.status === 'expired') {
    return;
  }
  if (approval.status === 'pending') {
    await ctx.db.patch('eventApprovals', approval._id, {
      status: 'expired',
      resolution: {
        kind: 'expired',
        requestedDecision: null,
        resolvedAt: invalidatedAt,
        resolvedBy: 'system',
        interactionId: 'system-route-invalidation',
      },
      invalidatedAt,
      invalidationReason: reason,
    });
    return;
  }
  await ctx.db.patch('eventApprovals', approval._id, { invalidatedAt, invalidationReason: reason });
}

export async function listEventLog(
  ctx: QueryCtx,
  eventId: Id<'events'>,
  paginationOpts: PaginationOptions,
) {
  return await ctx.db
    .query('eventLogs')
    .withIndex('by_eventId_and_revision', (query) => query.eq('eventId', eventId))
    .order('desc')
    .paginate(paginationOpts);
}
