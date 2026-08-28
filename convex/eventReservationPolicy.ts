import type { Infer } from 'convex/values';
import { bookingEvidence, constraintInput, reservationAction } from './eventModel';
import {
  assertNonnegativeInteger,
  assertText,
  assertWebUrl,
  fail,
  normalizeCurrency,
} from './eventValidation';

export type BookingEvidence = Infer<typeof bookingEvidence>;
export type ConstraintInput = Infer<typeof constraintInput>;
export type ReservationAction = Infer<typeof reservationAction>;
type KnownConstraint = Extract<ConstraintInput, { status: 'known' }>;

export function normalizeReservationAction(action: ReservationAction): ReservationAction {
  const provider = assertText(action.provider, 'Booking provider');
  const venueName = assertText(action.venueName, 'Venue name');
  const timeZone = assertText(action.timeZone, 'Time zone');
  const cancellationTerms = assertText(action.cancellationTerms, 'Cancellation terms', 1_000);
  assertNonnegativeInteger(action.startAt, 'Reservation start', Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(action.headcount) || action.headcount < 1 || action.headcount > 500) {
    fail('Booking headcount must be an integer between 1 and 500.');
  }
  assertNonnegativeInteger(action.totalAmountMinor, 'Reservation total', 100_000_000);
  assertNonnegativeInteger(action.depositAmountMinor, 'Reservation deposit', 100_000_000);
  if (action.depositAmountMinor > action.totalAmountMinor) {
    fail('The deposit cannot exceed the reservation total.');
  }
  return {
    ...action,
    provider,
    venueName,
    timeZone,
    cancellationTerms,
    currency: normalizeCurrency(action.currency),
    actionUrl:
      action.actionUrl === null ? null : assertWebUrl(action.actionUrl, 'Booking action URL'),
  };
}

export function evidenceMatches(left: BookingEvidence, right: BookingEvidence): boolean {
  if (left.kind !== right.kind) {
    return false;
  }
  switch (left.kind) {
    case 'provider_confirmation':
      return right.kind === 'provider_confirmation' && providerEvidenceMatches(left, right);
    case 'vendor_email_confirmation':
      return right.kind === 'vendor_email_confirmation' && vendorEvidenceMatches(left, right);
    case 'organizer_attestation':
      return right.kind === 'organizer_attestation' && organizerEvidenceMatches(left, right);
  }
}

function providerEvidenceMatches(
  left: Extract<BookingEvidence, { kind: 'provider_confirmation' }>,
  right: Extract<BookingEvidence, { kind: 'provider_confirmation' }>,
): boolean {
  return (
    left.route === right.route &&
    left.provider === right.provider &&
    left.actionUrl === right.actionUrl &&
    left.confirmationReference === right.confirmationReference &&
    left.sourceUrl === right.sourceUrl &&
    left.receivedAt === right.receivedAt
  );
}

function vendorEvidenceMatches(
  left: Extract<BookingEvidence, { kind: 'vendor_email_confirmation' }>,
  right: Extract<BookingEvidence, { kind: 'vendor_email_confirmation' }>,
): boolean {
  return (
    left.route === right.route &&
    left.inquiryId === right.inquiryId &&
    left.agentMailThreadId === right.agentMailThreadId &&
    left.vendorEmail === right.vendorEmail &&
    left.messageId === right.messageId &&
    left.receivedAt === right.receivedAt
  );
}

function organizerEvidenceMatches(
  left: Extract<BookingEvidence, { kind: 'organizer_attestation' }>,
  right: Extract<BookingEvidence, { kind: 'organizer_attestation' }>,
): boolean {
  return (
    left.route === right.route &&
    left.organizerId === right.organizerId &&
    left.reference === right.reference &&
    left.attestedAt === right.attestedAt
  );
}

export function bookingEvidenceTimestamp(evidence: BookingEvidence): number {
  return evidence.kind === 'organizer_attestation' ? evidence.attestedAt : evidence.receivedAt;
}

export function reservationActionsMatch(
  left: ReservationAction,
  right: ReservationAction,
): boolean {
  return reservationIdentityMatches(left, right) && reservationTermsMatch(left, right);
}

function reservationIdentityMatches(left: ReservationAction, right: ReservationAction): boolean {
  return (
    left.candidateId === right.candidateId &&
    left.route === right.route &&
    left.provider === right.provider &&
    left.venueName === right.venueName &&
    left.startAt === right.startAt &&
    left.timeZone === right.timeZone
  );
}

function reservationTermsMatch(left: ReservationAction, right: ReservationAction): boolean {
  return (
    left.headcount === right.headcount &&
    left.totalAmountMinor === right.totalAmountMinor &&
    left.currency === right.currency &&
    left.depositAmountMinor === right.depositAmountMinor &&
    left.cancellationTerms === right.cancellationTerms &&
    left.actionUrl === right.actionUrl
  );
}

function assertConstraint(action: ReservationAction, constraint: KnownConstraint): void {
  switch (constraint.key) {
    case 'headcount':
      if (action.headcount !== constraint.value.value) {
        fail('The reservation headcount must match the current event constraint.');
      }
      return;
    case 'budget':
      if (
        action.currency !== constraint.value.currency ||
        action.totalAmountMinor > constraint.value.amountMinor
      ) {
        fail('The reservation total must fit the current event budget.');
      }
      return;
    case 'dateWindow':
      if (action.startAt < constraint.value.startAt || action.startAt > constraint.value.endAt) {
        fail('The reservation start must be within the current date window.');
      }
      return;
    case 'timeWindow':
      assertTimeWindow(
        action,
        constraint.value.startMinutes,
        constraint.value.endMinutes,
        constraint.value.timeZone,
      );
      return;
    default:
      return;
  }
}

function assertTimeWindow(
  action: ReservationAction,
  start: number,
  end: number,
  timeZone: string,
): void {
  if (action.timeZone !== timeZone) {
    fail('The reservation time zone must match the current event constraint.');
  }
  const localMinute = localMinuteForTimestamp(action.startAt, action.timeZone);
  if (localMinute < start || localMinute > end) {
    fail('The reservation start must be within the current time window.');
  }
}

function localMinuteForTimestamp(timestamp: number, timeZone: string): number {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(new Date(timestamp));
  } catch {
    fail('The reservation time zone must be a valid IANA time zone.');
  }
  const hour = Number(parts.find((part) => part.type === 'hour')?.value);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) {
    fail('The reservation local start time could not be calculated.');
  }
  return hour * 60 + minute;
}

export function assertReservationActionMatchesConstraints(
  action: ReservationAction,
  constraints: ConstraintInput[],
): void {
  for (const constraint of constraints) {
    if (constraint.status === 'known') {
      assertConstraint(action, constraint);
    }
  }
}
