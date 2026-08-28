import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import {
  approvalResolution,
  bookingEvidence,
  bookingRoute,
  candidateInput,
  constraintInput,
  eventActor,
  eventLogDetails,
  eventPhase,
  eventRevisionState,
  nextAction,
  reservationAction,
} from './eventModel';

export default defineSchema({
  users: defineTable({}),
  authPlayground: defineTable({
    userId: v.id('users'),
    note: v.string(),
    updatedAt: v.number(),
  }).index('by_userId', ['userId']),
  workspaceState: defineTable({
    key: v.literal('primary'),
    stage: v.literal('scaffolded'),
    createdAt: v.number(),
  }).index('by_key', ['key']),

  events: defineTable({
    workspaceId: v.string(),
    channelId: v.string(),
    messageTs: v.string(),
    threadTs: v.string(),
    organizerId: v.string(),
    originalRequest: v.string(),
    phase: eventPhase,
    revision: v.number(),
    researchGeneration: v.number(),
    researchStartedAt: v.number(),
    selectedCandidateId: v.union(v.id('eventCandidates'), v.null()),
    bookingRoute: v.union(bookingRoute, v.null()),
    currentInquiryId: v.union(v.id('eventInquiries'), v.null()),
    currentApprovalId: v.union(v.id('eventApprovals'), v.null()),
    bookingId: v.union(v.id('eventBookings'), v.null()),
    nextAction: v.union(nextAction, v.null()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_workspaceId_and_channelId_and_threadTs', ['workspaceId', 'channelId', 'threadTs'])
    .index('by_phase_and_updatedAt', ['phase', 'updatedAt']),

  eventIngestions: defineTable({
    workspaceId: v.string(),
    externalEventId: v.string(),
    channelId: v.string(),
    messageTs: v.string(),
    threadTs: v.string(),
    organizerId: v.string(),
    originalRequest: v.string(),
    constraintsFingerprint: v.string(),
    eventId: v.id('events'),
    receivedAt: v.number(),
  }).index('by_workspaceId_and_externalEventId', ['workspaceId', 'externalEventId']),

  eventConstraints: defineTable({
    eventId: v.id('events'),
    definition: constraintInput,
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_eventId', ['eventId']),

  eventCandidates: defineTable({
    eventId: v.id('events'),
    researchGeneration: v.number(),
    ...candidateInput.fields,
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_eventId_and_researchGeneration_and_sourceUrl', [
      'eventId',
      'researchGeneration',
      'sourceUrl',
    ])
    .index('by_eventId_and_researchGeneration_and_status', [
      'eventId',
      'researchGeneration',
      'status',
    ]),

  eventInquiries: defineTable({
    eventId: v.id('events'),
    candidateId: v.id('eventCandidates'),
    action: reservationAction,
    outboundMessageId: v.string(),
    inboundMessageId: v.string(),
    agentMailThreadId: v.string(),
    vendorEmail: v.string(),
    sentAt: v.number(),
    receivedAt: v.number(),
    createdAt: v.number(),
  })
    .index('by_eventId_and_createdAt', ['eventId', 'createdAt'])
    .index('by_eventId_and_inboundMessageId', ['eventId', 'inboundMessageId'])
    .index('by_candidateId_and_createdAt', ['candidateId', 'createdAt']),

  eventApprovals: defineTable({
    eventId: v.id('events'),
    candidateId: v.id('eventCandidates'),
    requestId: v.string(),
    eventRevisionAtRequest: v.number(),
    requiredApproverId: v.string(),
    action: reservationAction,
    status: v.union(
      v.literal('pending'),
      v.literal('approved'),
      v.literal('rejected'),
      v.literal('expired'),
    ),
    resolution: v.union(approvalResolution, v.null()),
    invalidatedAt: v.union(v.number(), v.null()),
    invalidationReason: v.union(v.string(), v.null()),
    requestedAt: v.number(),
    expiresAt: v.number(),
  })
    .index('by_eventId_and_requestId', ['eventId', 'requestId'])
    .index('by_eventId_and_status', ['eventId', 'status'])
    .index('by_eventId_and_requestedAt', ['eventId', 'requestedAt']),

  eventBookings: defineTable({
    eventId: v.id('events'),
    candidateId: v.id('eventCandidates'),
    approvalId: v.id('eventApprovals'),
    route: bookingRoute,
    action: reservationAction,
    evidence: bookingEvidence,
    confirmedAt: v.number(),
  }).index('by_eventId', ['eventId']),

  eventLogs: defineTable({
    eventId: v.id('events'),
    revision: v.number(),
    beforeState: v.union(eventRevisionState, v.null()),
    afterState: eventRevisionState,
    actor: eventActor,
    details: eventLogDetails,
    createdAt: v.number(),
  }).index('by_eventId_and_revision', ['eventId', 'revision']),
});
