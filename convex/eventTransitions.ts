import type { Infer } from 'convex/values';
import { bookingRoute, constraintInput, eventPhase, nextAction } from './eventModel';
import { fail } from './eventValidation';

export type BookingRoute = Infer<typeof bookingRoute>;
export type ConstraintInput = Infer<typeof constraintInput>;
export type EventPhase = Infer<typeof eventPhase>;
export type NextAction = Infer<typeof nextAction>;

const allowedTransitions = {
  intake: ['research', 'cancelled'],
  research: ['intake', 'decision', 'cancelled'],
  decision: ['research', 'outreach', 'approval', 'cancelled'],
  outreach: ['approval', 'decision', 'cancelled'],
  approval: ['booking', 'decision', 'cancelled'],
  booking: ['confirmed', 'decision', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
} satisfies Record<EventPhase, readonly EventPhase[]>;

export function assertAllowedTransition(from: EventPhase, to: EventPhase): void {
  const phases: readonly EventPhase[] = allowedTransitions[from];
  if (from !== to && !phases.includes(to)) {
    fail(`The event cannot move from ${from} to ${to}.`);
  }
}

export function assertExpectedRevision(
  event: { revision: number },
  expectedRevision: number,
): void {
  if (!Number.isSafeInteger(expectedRevision) || event.revision !== expectedRevision) {
    fail('This event changed. Load the latest snapshot before trying again.');
  }
}

export function assertNonterminal(event: { phase: EventPhase }): void {
  if (event.phase === 'completed' || event.phase === 'cancelled') {
    fail('Terminal events cannot be changed.');
  }
}

export function intakeNextAction(constraints: ConstraintInput[]): NextAction {
  const blocker = constraints.find(
    (constraint) => constraint.status === 'unknown' && constraint.blocking,
  );
  if (!blocker || blocker.status !== 'unknown') {
    fail('Intake needs a blocking unknown.');
  }
  return {
    owner: 'organizer',
    kind: 'resolve_blocking_constraint',
    dueAt: null,
    evidenceRequired: blocker.question ?? 'The blocking constraint is resolved.',
  };
}

export function researchNextAction(): NextAction {
  return {
    owner: 'agent',
    kind: 'research_candidates',
    dueAt: null,
    evidenceRequired: 'At least one sourced viable candidate is saved.',
  };
}

export function decisionNextAction(): NextAction {
  return {
    owner: 'team',
    kind: 'select_candidate',
    dueAt: null,
    evidenceRequired: 'A viable candidate is selected.',
  };
}

export function selectedCandidateNextAction(route: BookingRoute): NextAction {
  if (route !== 'inquiry') {
    return prepareBookingApprovalNextAction();
  }
  return {
    owner: 'agent',
    kind: 'send_vendor_inquiry',
    dueAt: null,
    evidenceRequired: 'The vendor supplies bookable terms through the event inquiry.',
  };
}

export function prepareBookingApprovalNextAction(): NextAction {
  return {
    owner: 'agent',
    kind: 'prepare_booking_approval',
    dueAt: null,
    evidenceRequired: 'The exact reservation action is ready for approval.',
  };
}

export function approvalNextAction(): NextAction {
  return {
    owner: 'organizer',
    kind: 'approve_booking',
    dueAt: null,
    evidenceRequired: 'The named organizer resolves the current exact action.',
  };
}

export function bookingNextAction(route: BookingRoute): NextAction {
  if (route === 'handoff') {
    return {
      owner: 'organizer',
      kind: 'complete_booking',
      dueAt: null,
      evidenceRequired: 'The organizer attests to the completed reservation.',
    };
  }
  return {
    owner: 'agent',
    kind: 'record_booking_confirmation',
    dueAt: null,
    evidenceRequired:
      route === 'instant'
        ? 'The provider returns a confirmation reference.'
        : 'The vendor email confirms the reservation.',
  };
}

export function confirmedNextAction(): NextAction {
  return {
    owner: 'system',
    kind: 'complete_event',
    dueAt: null,
    evidenceRequired: 'The confirmed event has occurred or is closed.',
  };
}
