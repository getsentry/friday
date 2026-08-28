import type { Infer } from 'convex/values';
import type { Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';
import { eventActor } from './eventModel';
import { appendRevision, invalidateApproval, loadSnapshot } from './eventStore';
import { assertExpectedRevision, assertNonterminal, decisionNextAction } from './eventTransitions';
import { assertText, fail } from './eventValidation';

type Actor = Infer<typeof eventActor>;

export type RecordRouteFailureArgs = {
  eventId: Id<'events'>;
  expectedRevision: number;
  failedAt: number;
  reason: string;
};

export type CancelArgs = {
  eventId: Id<'events'>;
  expectedRevision: number;
  cancelledAt: number;
  reason: string;
  actor: Actor;
};

export type CompleteArgs = {
  eventId: Id<'events'>;
  expectedRevision: number;
  completedAt: number;
};

export async function recordRouteFailureHandler(ctx: MutationCtx, args: RecordRouteFailureArgs) {
  const reason = assertText(args.reason, 'Route failure reason', 1_000);
  const event = await ctx.db.get('events', args.eventId);
  if (!event) {
    fail('Event not found.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  if (
    (event.phase !== 'outreach' && event.phase !== 'booking') ||
    event.selectedCandidateId === null ||
    event.bookingRoute === null
  ) {
    fail('A route can fail only during outreach or booking.');
  }
  await invalidateApproval(ctx, event.currentApprovalId, args.failedAt, reason);
  await appendRevision(ctx, event, {
    patch: {
      phase: 'decision',
      selectedCandidateId: null,
      bookingRoute: null,
      currentInquiryId: null,
      currentApprovalId: null,
      nextAction: decisionNextAction(),
    },
    actor: { kind: 'agent' },
    details: { kind: 'route_failed', route: event.bookingRoute, reason },
    changedAt: args.failedAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}

export async function cancelHandler(ctx: MutationCtx, args: CancelArgs) {
  const reason = assertText(args.reason, 'Cancellation reason', 1_000);
  const event = await ctx.db.get('events', args.eventId);
  if (!event) {
    fail('Event not found.');
  }
  assertNonterminal(event);
  assertExpectedRevision(event, args.expectedRevision);
  await invalidateApproval(ctx, event.currentApprovalId, args.cancelledAt, reason);
  await appendRevision(ctx, event, {
    patch: { phase: 'cancelled', currentApprovalId: null, nextAction: null },
    actor: args.actor,
    details: { kind: 'event_cancelled', reason },
    changedAt: args.cancelledAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}

export async function completeHandler(ctx: MutationCtx, args: CompleteArgs) {
  const event = await ctx.db.get('events', args.eventId);
  if (!event) {
    fail('Event not found.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  if (event.phase !== 'confirmed' || event.bookingId === null) {
    fail('Only an event with a confirmed booking can be completed.');
  }
  const booking = await ctx.db.get('eventBookings', event.bookingId);
  if (!booking || booking.eventId !== event._id) {
    fail('The confirmed booking is missing.');
  }
  await appendRevision(ctx, event, {
    patch: { phase: 'completed', nextAction: null },
    actor: { kind: 'system' },
    details: { kind: 'event_completed', bookingId: booking._id },
    changedAt: args.completedAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}
