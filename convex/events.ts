import { paginationOptsValidator, paginationResultValidator } from 'convex/server';
import { v } from 'convex/values';
import { internalMutation, internalQuery } from './_generated/server';
import { requestBookingApprovalHandler, resolveBookingApprovalHandler } from './eventApproval';
import { recordBookingConfirmationHandler } from './eventBooking';
import { ingestSlackRequestHandler, updateConstraintsHandler } from './eventIntake';
import { recordVendorInquiryTermsHandler } from './eventInquiry';
import { cancelHandler, completeHandler, recordRouteFailureHandler } from './eventLifecycle';
import {
  bookingEvidence,
  candidateInput,
  constraintInput,
  eventActor,
  reservationAction,
} from './eventModel';
import {
  finishResearchHandler,
  saveCandidatesHandler,
  selectCandidateHandler,
} from './eventResearch';
import { listEventLog, loadSnapshot } from './eventStore';
import schema from './schema';

const snapshot = v.object({
  event: schema.doc('events'),
  constraints: v.array(schema.doc('eventConstraints')),
  candidates: v.array(schema.doc('eventCandidates')),
  approvals: v.array(schema.doc('eventApprovals')),
  currentInquiry: v.union(schema.doc('eventInquiries'), v.null()),
  booking: v.union(schema.doc('eventBookings'), v.null()),
});

export const ingestSlackRequest = internalMutation({
  args: {
    externalEventId: v.string(),
    workspaceId: v.string(),
    channelId: v.string(),
    messageTs: v.string(),
    threadTs: v.string(),
    organizerId: v.string(),
    originalRequest: v.string(),
    receivedAt: v.number(),
    constraints: v.array(constraintInput),
  },
  returns: snapshot,
  handler: ingestSlackRequestHandler,
});

export const getSnapshot = internalQuery({
  args: { eventId: v.id('events') },
  returns: snapshot,
  handler: async (ctx, args) => await loadSnapshot(ctx, args.eventId),
});

export const listLog = internalQuery({
  args: { eventId: v.id('events'), paginationOpts: paginationOptsValidator },
  returns: paginationResultValidator(schema.doc('eventLogs')),
  handler: async (ctx, args) => await listEventLog(ctx, args.eventId, args.paginationOpts),
});

export const updateConstraints = internalMutation({
  args: {
    eventId: v.id('events'),
    expectedRevision: v.number(),
    updatedAt: v.number(),
    actor: eventActor,
    constraints: v.array(constraintInput),
  },
  returns: snapshot,
  handler: updateConstraintsHandler,
});

export const saveCandidates = internalMutation({
  args: {
    eventId: v.id('events'),
    expectedRevision: v.number(),
    savedAt: v.number(),
    candidates: v.array(candidateInput),
  },
  returns: snapshot,
  handler: saveCandidatesHandler,
});

export const finishResearch = internalMutation({
  args: { eventId: v.id('events'), expectedRevision: v.number(), finishedAt: v.number() },
  returns: snapshot,
  handler: finishResearchHandler,
});

export const selectCandidate = internalMutation({
  args: {
    eventId: v.id('events'),
    candidateId: v.id('eventCandidates'),
    expectedRevision: v.number(),
    selectedAt: v.number(),
    actor: eventActor,
  },
  returns: snapshot,
  handler: selectCandidateHandler,
});

export const recordVendorInquiryTerms = internalMutation({
  args: {
    eventId: v.id('events'),
    expectedRevision: v.number(),
    action: reservationAction,
    outboundMessageId: v.string(),
    inboundMessageId: v.string(),
    agentMailThreadId: v.string(),
    vendorEmail: v.string(),
    sentAt: v.number(),
    receivedAt: v.number(),
  },
  returns: snapshot,
  handler: recordVendorInquiryTermsHandler,
});

export const requestBookingApproval = internalMutation({
  args: {
    eventId: v.id('events'),
    expectedRevision: v.number(),
    requestId: v.string(),
    requestedAt: v.number(),
    expiresAt: v.number(),
    action: reservationAction,
  },
  returns: snapshot,
  handler: requestBookingApprovalHandler,
});

export const resolveBookingApproval = internalMutation({
  args: {
    eventId: v.id('events'),
    approvalId: v.id('eventApprovals'),
    expectedRevision: v.number(),
    organizerId: v.string(),
    interactionId: v.string(),
    resolution: v.union(v.literal('approved'), v.literal('rejected')),
    resolvedAt: v.number(),
  },
  returns: snapshot,
  handler: resolveBookingApprovalHandler,
});

export const recordBookingConfirmation = internalMutation({
  args: {
    eventId: v.id('events'),
    approvalId: v.id('eventApprovals'),
    expectedRevision: v.number(),
    confirmedAt: v.number(),
    evidence: bookingEvidence,
  },
  returns: snapshot,
  handler: recordBookingConfirmationHandler,
});

export const recordRouteFailure = internalMutation({
  args: {
    eventId: v.id('events'),
    expectedRevision: v.number(),
    failedAt: v.number(),
    reason: v.string(),
  },
  returns: snapshot,
  handler: recordRouteFailureHandler,
});

export const cancel = internalMutation({
  args: {
    eventId: v.id('events'),
    expectedRevision: v.number(),
    cancelledAt: v.number(),
    reason: v.string(),
    actor: eventActor,
  },
  returns: snapshot,
  handler: cancelHandler,
});

export const complete = internalMutation({
  args: { eventId: v.id('events'), expectedRevision: v.number(), completedAt: v.number() },
  returns: snapshot,
  handler: completeHandler,
});
