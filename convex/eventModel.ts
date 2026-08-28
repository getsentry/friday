import { v } from 'convex/values';

export const eventPhase = v.union(
  v.literal('intake'),
  v.literal('research'),
  v.literal('decision'),
  v.literal('outreach'),
  v.literal('approval'),
  v.literal('booking'),
  v.literal('confirmed'),
  v.literal('completed'),
  v.literal('cancelled'),
);

export const bookingRoute = v.union(
  v.literal('instant'),
  v.literal('inquiry'),
  v.literal('handoff'),
);

export const nextAction = v.object({
  owner: v.union(
    v.literal('agent'),
    v.literal('organizer'),
    v.literal('team'),
    v.literal('vendor'),
    v.literal('system'),
  ),
  kind: v.union(
    v.literal('resolve_blocking_constraint'),
    v.literal('research_candidates'),
    v.literal('select_candidate'),
    v.literal('send_vendor_inquiry'),
    v.literal('prepare_booking_approval'),
    v.literal('approve_booking'),
    v.literal('complete_booking'),
    v.literal('record_booking_confirmation'),
    v.literal('complete_event'),
  ),
  dueAt: v.union(v.number(), v.null()),
  evidenceRequired: v.string(),
});

export const constraintKey = v.union(
  v.literal('eventType'),
  v.literal('dateWindow'),
  v.literal('timeWindow'),
  v.literal('headcount'),
  v.literal('budget'),
  v.literal('location'),
  v.literal('activityPreferences'),
  v.literal('dietaryRequirements'),
  v.literal('accessibilityRequirements'),
);

const workingAssumptionBasis = v.union(
  v.object({ kind: v.literal('request_context'), sourceMessageTs: v.string() }),
  v.object({ kind: v.literal('group_default'), sourceId: v.string() }),
  v.object({ kind: v.literal('prior_event'), sourceEventId: v.id('events') }),
  v.object({ kind: v.literal('common_usage') }),
);

export const knownConstraintSource = v.union(
  v.object({ kind: v.literal('explicit'), sourceMessageTs: v.string() }),
  v.object({ kind: v.literal('group_default'), sourceId: v.string() }),
  v.object({ kind: v.literal('prior_event'), sourceEventId: v.id('events') }),
  v.object({
    kind: v.literal('working_assumption'),
    rationale: v.string(),
    derivedFrom: workingAssumptionBasis,
  }),
);

const knownConstraintFields = {
  status: v.literal('known'),
  source: knownConstraintSource,
};

const unknownConstraint = v.object({
  status: v.literal('unknown'),
  key: constraintKey,
  source: v.object({ kind: v.literal('unknown') }),
  value: v.null(),
  blocking: v.boolean(),
  question: v.union(v.string(), v.null()),
  reason: v.union(v.string(), v.null()),
});

export const constraintInput = v.union(
  v.object({
    ...knownConstraintFields,
    key: v.literal('eventType'),
    value: v.object({ kind: v.literal('event_type'), value: v.string() }),
  }),
  v.object({
    ...knownConstraintFields,
    key: v.literal('dateWindow'),
    value: v.object({ kind: v.literal('date_window'), startAt: v.number(), endAt: v.number() }),
  }),
  v.object({
    ...knownConstraintFields,
    key: v.literal('timeWindow'),
    value: v.object({
      kind: v.literal('time_window'),
      startMinutes: v.number(),
      endMinutes: v.number(),
      timeZone: v.string(),
    }),
  }),
  v.object({
    ...knownConstraintFields,
    key: v.literal('headcount'),
    value: v.object({ kind: v.literal('headcount'), value: v.number() }),
  }),
  v.object({
    ...knownConstraintFields,
    key: v.literal('budget'),
    value: v.object({ kind: v.literal('budget'), amountMinor: v.number(), currency: v.string() }),
  }),
  v.object({
    ...knownConstraintFields,
    key: v.literal('location'),
    value: v.object({ kind: v.literal('location'), value: v.string() }),
  }),
  v.object({
    ...knownConstraintFields,
    key: v.literal('activityPreferences'),
    value: v.object({ kind: v.literal('activity_preferences'), values: v.array(v.string()) }),
  }),
  v.object({
    ...knownConstraintFields,
    key: v.literal('dietaryRequirements'),
    value: v.object({ kind: v.literal('dietary_requirements'), values: v.array(v.string()) }),
  }),
  v.object({
    ...knownConstraintFields,
    key: v.literal('accessibilityRequirements'),
    value: v.object({ kind: v.literal('accessibility_requirements'), values: v.array(v.string()) }),
  }),
  unknownConstraint,
);

export const candidateInput = v.object({
  name: v.string(),
  category: v.string(),
  address: v.string(),
  provider: v.string(),
  sourceUrl: v.string(),
  sourceEvidence: v.object({
    kind: v.literal('web'),
    fetchedAt: v.number(),
    title: v.string(),
    excerpt: v.string(),
  }),
  estimatedTotalAmountMinor: v.union(v.number(), v.null()),
  currency: v.union(v.string(), v.null()),
  bookingRoute,
  constraintFits: v.array(
    v.object({
      key: constraintKey,
      outcome: v.union(v.literal('satisfies'), v.literal('does_not_satisfy'), v.literal('unknown')),
      evidence: v.string(),
      sourceUrl: v.string(),
      fetchedAt: v.number(),
    }),
  ),
  status: v.union(v.literal('viable'), v.literal('rejected')),
  rejectionReason: v.union(v.string(), v.null()),
});

export const reservationAction = v.object({
  candidateId: v.id('eventCandidates'),
  route: bookingRoute,
  provider: v.string(),
  venueName: v.string(),
  startAt: v.number(),
  timeZone: v.string(),
  headcount: v.number(),
  totalAmountMinor: v.number(),
  currency: v.string(),
  depositAmountMinor: v.number(),
  cancellationTerms: v.string(),
  actionUrl: v.union(v.string(), v.null()),
});

export const approvalDecision = v.union(v.literal('approved'), v.literal('rejected'));

export const approvalResolution = v.union(
  v.object({
    kind: v.literal('approved'),
    resolvedAt: v.number(),
    resolvedBy: v.string(),
    interactionId: v.string(),
  }),
  v.object({
    kind: v.literal('rejected'),
    resolvedAt: v.number(),
    resolvedBy: v.string(),
    interactionId: v.string(),
  }),
  v.object({
    kind: v.literal('expired'),
    requestedDecision: v.union(approvalDecision, v.null()),
    resolvedAt: v.number(),
    resolvedBy: v.string(),
    interactionId: v.string(),
  }),
);

export const bookingEvidence = v.union(
  v.object({
    kind: v.literal('provider_confirmation'),
    route: v.literal('instant'),
    provider: v.string(),
    actionUrl: v.string(),
    confirmationReference: v.string(),
    sourceUrl: v.string(),
    receivedAt: v.number(),
  }),
  v.object({
    kind: v.literal('vendor_email_confirmation'),
    route: v.literal('inquiry'),
    inquiryId: v.id('eventInquiries'),
    agentMailThreadId: v.string(),
    vendorEmail: v.string(),
    messageId: v.string(),
    receivedAt: v.number(),
  }),
  v.object({
    kind: v.literal('organizer_attestation'),
    route: v.literal('handoff'),
    organizerId: v.string(),
    reference: v.string(),
    attestedAt: v.number(),
  }),
);

export const eventActor = v.union(
  v.object({ kind: v.literal('agent') }),
  v.object({ kind: v.literal('system') }),
  v.object({ kind: v.literal('slack_user'), slackUserId: v.string() }),
  v.object({
    kind: v.literal('vendor'),
    agentMailThreadId: v.string(),
    vendorEmail: v.string(),
    messageId: v.string(),
  }),
  v.object({ kind: v.literal('provider'), provider: v.string() }),
);

export const eventRevisionState = v.object({
  revision: v.number(),
  phase: eventPhase,
  researchGeneration: v.number(),
  researchStartedAt: v.number(),
  selectedCandidateId: v.union(v.id('eventCandidates'), v.null()),
  bookingRoute: v.union(bookingRoute, v.null()),
  currentInquiryId: v.union(v.id('eventInquiries'), v.null()),
  currentApprovalId: v.union(v.id('eventApprovals'), v.null()),
  bookingId: v.union(v.id('eventBookings'), v.null()),
  nextAction: v.union(nextAction, v.null()),
  updatedAt: v.number(),
});

export const eventLogDetails = v.union(
  v.object({ kind: v.literal('event_ingested'), externalEventId: v.string() }),
  v.object({
    kind: v.literal('constraints_updated'),
    changes: v.array(
      v.object({
        key: constraintKey,
        before: v.union(constraintInput, v.null()),
        after: constraintInput,
      }),
    ),
  }),
  v.object({
    kind: v.literal('candidates_saved'),
    changes: v.array(
      v.object({
        sourceUrl: v.string(),
        before: v.union(candidateInput, v.null()),
        after: candidateInput,
      }),
    ),
  }),
  v.object({ kind: v.literal('research_finished'), viableCandidateCount: v.number() }),
  v.object({
    kind: v.literal('candidate_selected'),
    candidateId: v.id('eventCandidates'),
    route: bookingRoute,
  }),
  v.object({
    kind: v.literal('vendor_inquiry_terms_recorded'),
    inquiryId: v.id('eventInquiries'),
    outboundMessageId: v.string(),
    inboundMessageId: v.string(),
  }),
  v.object({ kind: v.literal('approval_requested'), approvalId: v.id('eventApprovals') }),
  v.object({
    kind: v.literal('approval_resolved'),
    approvalId: v.id('eventApprovals'),
    resolution: v.union(v.literal('approved'), v.literal('rejected'), v.literal('expired')),
  }),
  v.object({
    kind: v.literal('booking_confirmed'),
    bookingId: v.id('eventBookings'),
    evidenceKind: v.union(
      v.literal('provider_confirmation'),
      v.literal('vendor_email_confirmation'),
      v.literal('organizer_attestation'),
    ),
  }),
  v.object({ kind: v.literal('route_failed'), route: bookingRoute, reason: v.string() }),
  v.object({ kind: v.literal('event_cancelled'), reason: v.string() }),
  v.object({ kind: v.literal('event_completed'), bookingId: v.id('eventBookings') }),
);
