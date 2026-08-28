import { convexTest } from 'convex-test';
import type { Infer } from 'convex/values';
import type { Id } from '../convex/_generated/dataModel';
import { internal } from '../convex/_generated/api';
import {
  bookingEvidence,
  bookingRoute,
  candidateInput,
  constraintInput,
} from '../convex/eventModel';
export type BookingEvidence = Infer<typeof bookingEvidence>;
export type BookingRoute = Infer<typeof bookingRoute>;
export type CandidateInput = Infer<typeof candidateInput>;
export type ConstraintInput = Infer<typeof constraintInput>;

let sequence = 0;
let operationSequence = 0;

export const agentMailThreadId = 'agentmail-thread-123';
export const vendorEmail = 'bookings@venue.example';

export function operationId(prefix: string): string {
  operationSequence += 1;
  return `${prefix}-${operationSequence}`;
}

export function explicitSource(messageTs = '1710000000.001') {
  return { kind: 'explicit' as const, sourceMessageTs: messageTs };
}

export function baseConstraints(): ConstraintInput[] {
  return [
    {
      status: 'known',
      key: 'eventType',
      source: explicitSource(),
      value: { kind: 'event_type', value: 'dinner' },
    },
    {
      status: 'known',
      key: 'headcount',
      source: explicitSource(),
      value: { kind: 'headcount', value: 8 },
    },
  ];
}

export function locationConstraint(value = 'Toronto'): ConstraintInput {
  return {
    status: 'known',
    key: 'location',
    source: explicitSource(),
    value: { kind: 'location', value },
  };
}

export function satisfyingConstraintFits(
  constraints: ConstraintInput[] = baseConstraints(),
  fetchedAt = 1_100,
) {
  return constraints
    .filter((constraint) => constraint.status === 'known')
    .map((constraint) => ({
      key: constraint.key,
      outcome: 'satisfies' as const,
      evidence: `The venue satisfies the ${constraint.key} constraint.`,
      sourceUrl: `https://example.com/fit/${constraint.key}`,
      fetchedAt,
    }));
}

export async function ingest(
  t: ReturnType<typeof convexTest>,
  options: {
    key?: string;
    constraints?: ConstraintInput[];
    originalRequest?: string;
    workspaceId?: string;
    channelId?: string;
    organizerId?: string;
  } = {},
) {
  sequence += 1;
  const key = options.key ?? `event-${sequence}`;
  return await t.mutation(internal.events.ingestSlackRequest, {
    externalEventId: key,
    workspaceId: options.workspaceId ?? 'T1',
    channelId: options.channelId ?? 'C1',
    messageTs: `${key}.001`,
    threadTs: `${key}.001`,
    organizerId: options.organizerId ?? 'U1',
    originalRequest: options.originalRequest ?? 'Book dinner next Thursday for eight people.',
    receivedAt: 1_000,
    constraints: options.constraints ?? baseConstraints(),
  });
}

export function candidate(
  route: BookingRoute = 'instant',
  sourceUrl = `https://example.com/${route}`,
  overrides: Partial<CandidateInput> = {},
): CandidateInput {
  const fetchedAt = overrides.sourceEvidence?.fetchedAt ?? 1_100;
  return {
    name: `${route} venue`,
    category: 'restaurant',
    address: '1 Front Street, Toronto, ON',
    provider: route === 'instant' ? 'OpenTable' : 'Venue',
    sourceUrl,
    sourceEvidence: {
      kind: 'web',
      fetchedAt: 1_100,
      title: `${route} venue booking page`,
      excerpt: 'Availability and booking terms from the venue page.',
    },
    estimatedTotalAmountMinor: 94_000,
    currency: 'cad',
    bookingRoute: route,
    constraintFits: satisfyingConstraintFits(baseConstraints(), fetchedAt),
    status: 'viable',
    rejectionReason: null,
    ...overrides,
  };
}

export async function researchAndSelect(
  t: ReturnType<typeof convexTest>,
  route: BookingRoute = 'instant',
  constraints?: ConstraintInput[],
) {
  const initial = await ingest(t, constraints === undefined ? {} : { constraints });
  const saved = await t.mutation(internal.events.saveCandidates, {
    eventId: initial.event._id,
    expectedRevision: initial.event.revision,
    savedAt: 1_100,
    candidates: [
      candidate(route, `https://example.com/${route}`, {
        constraintFits: satisfyingConstraintFits(constraints ?? baseConstraints()),
      }),
    ],
  });
  const researched = await t.mutation(internal.events.finishResearch, {
    eventId: saved.event._id,
    expectedRevision: saved.event.revision,
    finishedAt: 1_200,
  });
  const selectedCandidate = researched.candidates[0];
  const selected = await t.mutation(internal.events.selectCandidate, {
    eventId: researched.event._id,
    candidateId: selectedCandidate._id,
    expectedRevision: researched.event.revision,
    selectedAt: 1_300,
    actor: { kind: 'slack_user', slackUserId: 'U1' },
  });
  return { selected, candidate: selectedCandidate };
}

export function exactAction(candidateId: Id<'eventCandidates'>, route: BookingRoute) {
  return {
    candidateId,
    route,
    provider: route === 'instant' ? 'OpenTable' : 'Venue',
    venueName: `${route} venue`,
    startAt: 10_000,
    timeZone: 'America/Toronto',
    headcount: 8,
    totalAmountMinor: 94_000,
    currency: 'cad',
    depositAmountMinor: 0,
    cancellationTerms: 'Free cancellation until Wednesday at noon.',
    actionUrl: 'https://example.com/reserve',
  };
}

export async function requestApproval(
  t: ReturnType<typeof convexTest>,
  route: BookingRoute = 'instant',
) {
  const { selected, candidate: selectedCandidate } = await researchAndSelect(t, route);
  return await requestApprovalFor(t, selected, selectedCandidate._id, route);
}

export async function requestApprovalFor(
  t: ReturnType<typeof convexTest>,
  selected: Awaited<ReturnType<typeof researchAndSelect>>['selected'],
  candidateId: Id<'eventCandidates'>,
  route: BookingRoute,
) {
  const ready =
    route === 'inquiry'
      ? await t.mutation(internal.events.recordVendorInquiryTerms, {
          eventId: selected.event._id,
          expectedRevision: selected.event.revision,
          action: exactAction(candidateId, route),
          outboundMessageId: 'outbound-123',
          inboundMessageId: 'inbound-123',
          agentMailThreadId,
          vendorEmail,
          sentAt: 1_350,
          receivedAt: 1_360,
        })
      : selected;
  return await t.mutation(internal.events.requestBookingApproval, {
    eventId: ready.event._id,
    expectedRevision: ready.event.revision,
    requestId: operationId('approval-request'),
    requestedAt: 1_400,
    expiresAt: 20_000,
    action: exactAction(candidateId, route),
  });
}

export async function approve(
  t: ReturnType<typeof convexTest>,
  requested: Awaited<ReturnType<typeof requestApproval>>,
) {
  const approvalId = requested.event.currentApprovalId;
  if (approvalId === null) {
    throw new Error('The event has no current approval.');
  }
  return await t.mutation(internal.events.resolveBookingApproval, {
    eventId: requested.event._id,
    approvalId,
    expectedRevision: requested.event.revision,
    organizerId: 'U1',
    interactionId: operationId('approval-interaction'),
    resolution: 'approved',
    resolvedAt: Math.max(1_500, requested.event.updatedAt + 100),
  });
}

export function evidenceFor(
  route: BookingRoute,
  inquiryId: Id<'eventInquiries'> | null = null,
): BookingEvidence {
  return evidenceAt(route, 1_600, inquiryId);
}

export function evidenceAt(
  route: BookingRoute,
  timestamp: number,
  inquiryId: Id<'eventInquiries'> | null = null,
): BookingEvidence {
  switch (route) {
    case 'instant':
      return {
        kind: 'provider_confirmation',
        route: 'instant',
        provider: 'OpenTable',
        actionUrl: 'https://example.com/reserve',
        confirmationReference: 'OT-123',
        sourceUrl: 'https://example.com/confirmation/OT-123',
        receivedAt: timestamp,
      };
    case 'inquiry':
      if (inquiryId === null) {
        throw new Error('Inquiry evidence needs an inquiry ID.');
      }
      return {
        kind: 'vendor_email_confirmation',
        route: 'inquiry',
        inquiryId,
        agentMailThreadId,
        vendorEmail,
        messageId: 'mail-123',
        receivedAt: timestamp,
      };
    case 'handoff':
      return {
        kind: 'organizer_attestation',
        route: 'handoff',
        organizerId: 'U1',
        reference: 'Phone confirmation 123',
        attestedAt: timestamp,
      };
  }
}
