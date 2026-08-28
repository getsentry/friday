import type { Infer } from 'convex/values';
import { constraintInput } from './eventModel';
import { assertNonnegativeInteger, assertText, fail, normalizeCurrency } from './eventValidation';

export type ConstraintInput = Infer<typeof constraintInput>;
type KnownConstraint = Extract<ConstraintInput, { status: 'known' }>;
type UnknownConstraint = Extract<ConstraintInput, { status: 'unknown' }>;
type AssumptionBasis = Extract<
  KnownConstraint['source'],
  { kind: 'working_assumption' }
>['derivedFrom'];

function validateKnownSource(constraint: KnownConstraint): void {
  const { source } = constraint;
  switch (source.kind) {
    case 'explicit':
      assertText(source.sourceMessageTs, 'Explicit constraint source message timestamp');
      return;
    case 'group_default':
      assertText(source.sourceId, 'Group default source ID');
      return;
    case 'prior_event':
      return;
    case 'working_assumption':
      assertText(source.rationale, 'Working assumption rationale', 500);
      validateAssumptionBasis(source.derivedFrom);
  }
}

function validateAssumptionBasis(basis: AssumptionBasis): void {
  if (basis.kind === 'request_context') {
    assertText(basis.sourceMessageTs, 'Assumption source message timestamp');
  }
  if (basis.kind === 'group_default') {
    assertText(basis.sourceId, 'Assumption group default source ID');
  }
}

function validateList(values: string[], name: string): void {
  if (values.length > 20) {
    fail(`${name} can contain at most 20 values.`);
  }
  const seen = new Set<string>();
  for (const value of values) {
    const normalized = assertText(value, name, 120).toLowerCase();
    if (seen.has(normalized)) {
      fail(`${name} cannot contain duplicate values.`);
    }
    seen.add(normalized);
  }
}

function validateKnownConstraint(constraint: KnownConstraint): void {
  validateKnownSource(constraint);
  switch (constraint.key) {
    case 'eventType':
      assertText(constraint.value.value, 'Event type');
      return;
    case 'dateWindow':
      validateDateWindow(constraint.value.startAt, constraint.value.endAt);
      return;
    case 'timeWindow':
      validateTimeWindow(
        constraint.value.startMinutes,
        constraint.value.endMinutes,
        constraint.value.timeZone,
      );
      return;
    case 'headcount':
      validateHeadcount(constraint.value.value);
      return;
    case 'budget':
      validateBudget(constraint.value.amountMinor, constraint.value.currency);
      return;
    case 'location':
      assertText(constraint.value.value, 'Location');
      return;
    case 'activityPreferences':
      validateList(constraint.value.values, 'Activity preferences');
      return;
    case 'dietaryRequirements':
      validateList(constraint.value.values, 'Dietary requirements');
      return;
    case 'accessibilityRequirements':
      validateList(constraint.value.values, 'Accessibility requirements');
  }
}

function validateDateWindow(startAt: number, endAt: number): void {
  assertNonnegativeInteger(startAt, 'Date window start', Number.MAX_SAFE_INTEGER);
  assertNonnegativeInteger(endAt, 'Date window end', Number.MAX_SAFE_INTEGER);
  if (endAt <= startAt) {
    fail('The date window must end after it starts.');
  }
}

function validateTimeWindow(startMinutes: number, endMinutes: number, timeZone: string): void {
  assertNonnegativeInteger(startMinutes, 'Time window start', 1_439);
  assertNonnegativeInteger(endMinutes, 'Time window end', 1_440);
  if (endMinutes <= startMinutes) {
    fail('The time window must end after it starts.');
  }
  assertText(timeZone, 'Time zone');
}

function validateHeadcount(value: number): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > 500) {
    fail('Headcount must be an integer between 1 and 500.');
  }
}

function validateBudget(amountMinor: number, currency: string): void {
  assertNonnegativeInteger(amountMinor, 'Budget amount', 100_000_000);
  normalizeCurrency(currency);
}

function validateUnknownConstraint(constraint: UnknownConstraint): void {
  if (!constraint.blocking) {
    if (constraint.question !== null || constraint.reason !== null) {
      fail('A nonblocking unknown must not create a question.');
    }
    return;
  }
  if (constraint.question === null || constraint.reason === null) {
    fail('A blocking unknown needs one focused question and reason.');
  }
  assertText(constraint.question, 'Blocking question', 300);
  assertText(constraint.reason, 'Blocking reason', 500);
}

function normalizeConstraint(constraint: ConstraintInput): ConstraintInput {
  if (constraint.status === 'unknown') {
    validateUnknownConstraint(constraint);
    return constraint;
  }
  validateKnownConstraint(constraint);
  if (constraint.key !== 'budget') {
    return constraint;
  }
  return {
    ...constraint,
    value: { ...constraint.value, currency: normalizeCurrency(constraint.value.currency) },
  };
}

export function normalizeConstraints(constraints: ConstraintInput[]): ConstraintInput[] {
  if (constraints.length > 16) {
    fail('An event can have at most 16 constraints.');
  }
  const keys = new Set<string>();
  return constraints.map((constraint) => {
    if (keys.has(constraint.key)) {
      fail('Each constraint key can appear only once.');
    }
    keys.add(constraint.key);
    return normalizeConstraint(constraint);
  });
}

export function hasBlockingUnknown(constraints: ConstraintInput[]): boolean {
  return constraints.some((constraint) => constraint.status === 'unknown' && constraint.blocking);
}

export function sameConstraint(left: ConstraintInput, right: ConstraintInput): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}
