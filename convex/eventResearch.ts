import type { Infer } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import type { MutationCtx } from './_generated/server';
import { candidateInput, eventActor } from './eventModel';
import { appendRevision, loadSnapshot } from './eventStore';
import {
  assertExpectedRevision,
  decisionNextAction,
  researchNextAction,
  selectedCandidateNextAction,
} from './eventTransitions';
import {
  assertNonnegativeInteger,
  assertText,
  assertWebUrl,
  fail,
  normalizeCurrency,
} from './eventValidation';

type CandidateInput = Infer<typeof candidateInput>;
type Actor = Infer<typeof eventActor>;

type CandidateWrite = {
  event: Doc<'events'>;
  existing: Doc<'eventCandidates'>[];
  changed: CandidateInput[];
  savedAt: number;
};

export type SaveCandidatesArgs = {
  eventId: Id<'events'>;
  expectedRevision: number;
  savedAt: number;
  candidates: CandidateInput[];
};

export type FinishResearchArgs = {
  eventId: Id<'events'>;
  expectedRevision: number;
  finishedAt: number;
};

export type SelectCandidateArgs = {
  eventId: Id<'events'>;
  candidateId: Id<'eventCandidates'>;
  expectedRevision: number;
  selectedAt: number;
  actor: Actor;
};

function normalizeCandidate(candidate: CandidateInput): CandidateInput {
  const name = assertText(candidate.name, 'Candidate name');
  const category = assertText(candidate.category, 'Candidate category');
  const address = assertText(candidate.address, 'Candidate address', 500);
  const provider = assertText(candidate.provider, 'Candidate provider');
  const sourceUrl = assertWebUrl(candidate.sourceUrl, 'Candidate source URL');
  assertNonnegativeInteger(
    candidate.sourceEvidence.fetchedAt,
    'Candidate fetch timestamp',
    Number.MAX_SAFE_INTEGER,
  );
  const title = assertText(candidate.sourceEvidence.title, 'Candidate evidence title', 500);
  const excerpt = assertText(candidate.sourceEvidence.excerpt, 'Candidate evidence excerpt', 2_000);
  if (candidate.constraintFits.length > 9) {
    fail('Candidate constraint fit can contain at most nine assessments.');
  }
  const fitKeys = new Set<string>();
  const constraintFits = candidate.constraintFits.map((fit) => {
    if (fitKeys.has(fit.key)) {
      fail('Candidate constraint fit keys must be unique.');
    }
    fitKeys.add(fit.key);
    assertNonnegativeInteger(
      fit.fetchedAt,
      'Candidate constraint fit fetch timestamp',
      Number.MAX_SAFE_INTEGER,
    );
    return {
      ...fit,
      evidence: assertText(fit.evidence, 'Candidate constraint fit evidence', 500),
      sourceUrl: assertWebUrl(fit.sourceUrl, 'Candidate constraint fit source URL'),
    };
  });
  if ((candidate.estimatedTotalAmountMinor === null) !== (candidate.currency === null)) {
    fail('Candidate amount and currency must both be known or both be unknown.');
  }
  if (candidate.estimatedTotalAmountMinor !== null) {
    assertNonnegativeInteger(
      candidate.estimatedTotalAmountMinor,
      'Candidate estimate',
      100_000_000,
    );
  }
  const currency = candidate.currency === null ? null : normalizeCurrency(candidate.currency);
  if (candidate.status === 'viable' && candidate.rejectionReason !== null) {
    fail('A viable candidate cannot have a rejection reason.');
  }
  if (candidate.status === 'rejected' && candidate.rejectionReason === null) {
    fail('A rejected candidate needs a reason.');
  }
  const rejectionReason =
    candidate.rejectionReason === null
      ? null
      : assertText(candidate.rejectionReason, 'Candidate rejection reason', 1_000);
  return {
    ...candidate,
    name,
    category,
    address,
    provider,
    sourceUrl,
    sourceEvidence: { ...candidate.sourceEvidence, title, excerpt },
    constraintFits,
    currency,
    rejectionReason,
  };
}

function candidateInputFromDoc(candidate: Doc<'eventCandidates'>): CandidateInput {
  return {
    name: candidate.name,
    category: candidate.category,
    address: candidate.address,
    provider: candidate.provider,
    sourceUrl: candidate.sourceUrl,
    sourceEvidence: candidate.sourceEvidence,
    estimatedTotalAmountMinor: candidate.estimatedTotalAmountMinor,
    currency: candidate.currency,
    bookingRoute: candidate.bookingRoute,
    constraintFits: candidate.constraintFits,
    status: candidate.status,
    rejectionReason: candidate.rejectionReason,
  };
}

function sameCandidate(candidate: Doc<'eventCandidates'>, input: CandidateInput): boolean {
  return JSON.stringify(candidateInputFromDoc(candidate)) === JSON.stringify(input);
}

function normalizeCandidateBatch(candidates: CandidateInput[]): CandidateInput[] {
  if (candidates.length < 1 || candidates.length > 10) {
    fail('Save between 1 and 10 candidates.');
  }
  const normalized = candidates.map(normalizeCandidate);
  const batchUrls = new Set<string>();
  for (const candidate of normalized) {
    if (batchUrls.has(candidate.sourceUrl)) {
      fail('A candidate source URL can appear only once per save.');
    }
    batchUrls.add(candidate.sourceUrl);
  }
  return normalized;
}

function validateEvidenceWindow(
  candidates: CandidateInput[],
  researchStartedAt: number,
  savedAt: number,
): void {
  const outsideWindow = candidates.some(
    (candidate) =>
      candidate.sourceEvidence.fetchedAt < researchStartedAt ||
      candidate.sourceEvidence.fetchedAt > savedAt ||
      candidate.constraintFits.some(
        (fit) => fit.fetchedAt < researchStartedAt || fit.fetchedAt > savedAt,
      ),
  );
  if (outsideWindow) {
    fail('Candidate evidence must be fetched during the current research window.');
  }
}

async function validateCandidateFits(
  ctx: MutationCtx,
  eventId: Id<'events'>,
  candidates: CandidateInput[],
): Promise<void> {
  const constraintRows = await ctx.db
    .query('eventConstraints')
    .withIndex('by_eventId', (query) => query.eq('eventId', eventId))
    .take(17);
  if (constraintRows.length > 16) {
    fail('An event cannot have more than 16 current constraints.');
  }
  const knownKeys = constraintRows
    .filter((row) => row.definition.status === 'known')
    .map((row) => row.definition.key);
  for (const candidate of candidates) {
    if (candidate.status !== 'viable') {
      continue;
    }
    const satisfiedKeys = new Set(
      candidate.constraintFits.filter((fit) => fit.outcome === 'satisfies').map((fit) => fit.key),
    );
    if (knownKeys.some((key) => !satisfiedKeys.has(key))) {
      fail('A viable candidate needs sourced satisfying evidence for every known constraint.');
    }
  }
}

function changedCandidates(
  existing: Doc<'eventCandidates'>[],
  candidates: CandidateInput[],
): CandidateInput[] {
  const existingByUrl = new Map(existing.map((candidate) => [candidate.sourceUrl, candidate]));
  const newCount = candidates.filter((candidate) => !existingByUrl.has(candidate.sourceUrl)).length;
  if (existing.length + newCount > 10) {
    fail('An event can have at most 10 candidates.');
  }
  return candidates.filter((candidate) => {
    const current = existingByUrl.get(candidate.sourceUrl);
    return !current || !sameCandidate(current, candidate);
  });
}

function candidateChanges(existing: Doc<'eventCandidates'>[], changed: CandidateInput[]) {
  const existingByUrl = new Map(existing.map((candidate) => [candidate.sourceUrl, candidate]));
  return changed.map((after) => {
    const before = existingByUrl.get(after.sourceUrl);
    return {
      sourceUrl: after.sourceUrl,
      before: before ? candidateInputFromDoc(before) : null,
      after,
    };
  });
}

async function writeCandidates(ctx: MutationCtx, write: CandidateWrite): Promise<void> {
  const { event, existing, changed, savedAt } = write;
  const existingByUrl = new Map(existing.map((candidate) => [candidate.sourceUrl, candidate]));
  for (const candidate of changed) {
    const current = existingByUrl.get(candidate.sourceUrl);
    if (current) {
      await ctx.db.patch('eventCandidates', current._id, { ...candidate, updatedAt: savedAt });
    } else {
      await ctx.db.insert('eventCandidates', {
        eventId: event._id,
        researchGeneration: event.researchGeneration,
        ...candidate,
        createdAt: savedAt,
        updatedAt: savedAt,
      });
    }
  }
}

export async function saveCandidatesHandler(ctx: MutationCtx, args: SaveCandidatesArgs) {
  const candidates = normalizeCandidateBatch(args.candidates);
  const event = await ctx.db.get('events', args.eventId);
  if (!event) {
    fail('Event not found.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  if (event.phase !== 'research') {
    fail('Candidates can only be saved during research.');
  }
  validateEvidenceWindow(candidates, event.researchStartedAt, args.savedAt);
  await validateCandidateFits(ctx, event._id, candidates);
  const existing = await ctx.db
    .query('eventCandidates')
    .withIndex('by_eventId_and_researchGeneration_and_sourceUrl', (query) =>
      query.eq('eventId', args.eventId).eq('researchGeneration', event.researchGeneration),
    )
    .take(11);
  const changed = changedCandidates(existing, candidates);
  if (changed.length === 0) {
    return await loadSnapshot(ctx, args.eventId);
  }
  const changes = candidateChanges(existing, changed);
  await writeCandidates(ctx, { event, existing, changed, savedAt: args.savedAt });
  await appendRevision(ctx, event, {
    patch: { nextAction: researchNextAction() },
    actor: { kind: 'agent' },
    details: { kind: 'candidates_saved', changes },
    changedAt: args.savedAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}

export async function finishResearchHandler(ctx: MutationCtx, args: FinishResearchArgs) {
  const event = await ctx.db.get('events', args.eventId);
  if (!event) {
    fail('Event not found.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  if (event.phase !== 'research') {
    fail('Research is not active.');
  }
  const viable = await ctx.db
    .query('eventCandidates')
    .withIndex('by_eventId_and_researchGeneration_and_status', (query) =>
      query
        .eq('eventId', args.eventId)
        .eq('researchGeneration', event.researchGeneration)
        .eq('status', 'viable'),
    )
    .take(10);
  if (viable.length === 0) {
    fail('Research needs at least one viable candidate.');
  }
  await appendRevision(ctx, event, {
    patch: { phase: 'decision', nextAction: decisionNextAction() },
    actor: { kind: 'agent' },
    details: { kind: 'research_finished', viableCandidateCount: viable.length },
    changedAt: args.finishedAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}

export async function selectCandidateHandler(ctx: MutationCtx, args: SelectCandidateArgs) {
  const event = await ctx.db.get('events', args.eventId);
  const candidate = await ctx.db.get('eventCandidates', args.candidateId);
  if (!event || !candidate || candidate.eventId !== args.eventId) {
    fail('Candidate not found for this event.');
  }
  assertExpectedRevision(event, args.expectedRevision);
  if (event.phase !== 'decision') {
    fail('A candidate can only be selected during decision.');
  }
  if (candidate.status !== 'viable' || candidate.researchGeneration !== event.researchGeneration) {
    fail('Only a viable candidate can be selected.');
  }
  await appendRevision(ctx, event, {
    patch: {
      phase: candidate.bookingRoute === 'inquiry' ? 'outreach' : 'decision',
      selectedCandidateId: candidate._id,
      bookingRoute: candidate.bookingRoute,
      currentInquiryId: null,
      currentApprovalId: null,
      nextAction: selectedCandidateNextAction(candidate.bookingRoute),
    },
    actor: args.actor,
    details: {
      kind: 'candidate_selected',
      candidateId: candidate._id,
      route: candidate.bookingRoute,
    },
    changedAt: args.selectedAt,
  });
  return await loadSnapshot(ctx, args.eventId);
}
