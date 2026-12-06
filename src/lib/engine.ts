import type {
  CompatibilityCheckRequest,
  CompatibilityCheckResponse,
  CompatibilityDataset,
  CompoundCompatibilityCheckRequest,
  CompoundCompatibilityCheckResponse,
  DependencyCompatibilityEntry,
} from '../types/compatibility';
import { normalizeVersion, versionsEqual, versionSatisfiesRange } from './version';

const unknownEntry: DependencyCompatibilityEntry = {
  status: 'unknown',
  ranges: [],
  confidence: 'low',
  notes: [],
  sources: [],
  lastVerified: null,
};

export function checkCompatibility(
  dataset: CompatibilityDataset,
  request: CompatibilityCheckRequest,
): CompatibilityCheckResponse {
  const project = Object.hasOwn(dataset.projects, request.project)
    ? dataset.projects[request.project]
    : undefined;
  const versionKey = findVersionKey(Object.keys(project?.versions ?? {}), request.version);
  const dependencies = versionKey ? project?.versions[versionKey].dependencies : undefined;
  const dependency =
    dependencies && Object.hasOwn(dependencies, request.dependency)
      ? dependencies[request.dependency]
      : undefined;
  const entry = dependency ?? unknownEntry;
  const dependencyExists = Boolean(dependency);

  const sameVersionMatched =
    entry.status !== 'unknown' &&
    entry.sameVersion === true &&
    versionsEqual(request.version, request.dependencyVersion);
  const matchedRange =
    entry.status === 'unknown'
      ? null
      : (entry.ranges.find((range) => versionSatisfiesRange(request.dependencyVersion, range)) ??
        null);
  const matchedConstraint = sameVersionMatched ? 'same-version' : null;
  const matched = Boolean(matchedRange || matchedConstraint);
  const basis =
    dependencyExists && entry.status !== 'unknown' ? (entry.basis ?? 'supported') : null;
  const compatible =
    matched && basis !== 'recommended' && basis !== 'bundled' ? entry.status : 'unknown';

  let reason: CompatibilityCheckResponse['reason'] = null;
  if (!project) {
    reason = 'project-not-found';
  } else if (!versionKey) {
    reason = 'project-version-not-found';
  } else if (!dependency) {
    reason = 'dependency-not-found';
  } else if (entry.status === 'unknown') {
    reason = 'explicitly-unknown';
  } else if (!matched) {
    reason = 'dependency-version-not-covered';
  } else if (basis === 'recommended') {
    reason = 'recommendation-only';
  } else if (basis === 'bundled') {
    reason = 'bundle-only';
  }

  return {
    ...request,
    compatible,
    reason,
    basis,
    matchedRange,
    matchedConstraint,
    relationship: entry.relationship ?? null,
    confidence: entry.confidence,
    lastVerified: entry.lastVerified,
    notes: entry.notes,
    sources: entry.sources,
  };
}

export function checkCompoundCompatibility(
  dataset: CompatibilityDataset,
  request: CompoundCompatibilityCheckRequest,
): CompoundCompatibilityCheckResponse {
  const checks = Object.entries(request.dependencies).map(([dependency, dependencyVersion]) =>
    checkCompatibility(dataset, {
      project: request.project,
      version: request.version,
      dependency,
      dependencyVersion,
    }),
  );

  return {
    ...request,
    compatible: summarizeChecks(checks),
    checks,
  };
}

function summarizeChecks(checks: CompatibilityCheckResponse[]) {
  if (checks.some((check) => check.compatible === 'incompatible')) {
    return 'incompatible';
  }

  if (checks.length === 0 || checks.some((check) => check.compatible === 'unknown')) {
    return 'unknown';
  }

  return 'compatible';
}

function findVersionKey(versions: string[], requestedVersion: string): string | null {
  const normalizedRequest = normalizeVersion(requestedVersion);

  const exactMatch = versions.find((version) => {
    const normalizedVersion = normalizeVersion(version);

    if (normalizedRequest.semver && normalizedVersion.semver) {
      return normalizedRequest.semver === normalizedVersion.semver;
    }

    return normalizedVersion.normalized === normalizedRequest.normalized;
  });

  if (exactMatch) {
    return exactMatch;
  }

  return (
    [...versions]
      .sort((left, right) => versionSpecificity(right) - versionSpecificity(left))
      .find(
        (version) =>
          // Build-qualified selectors identify a release, unlike ordinary semver ranges.
          !normalizeVersion(version).semver?.includes('+') &&
          versionSatisfiesRange(requestedVersion, version),
      ) ?? null
  );
}

function versionSpecificity(version: string): number {
  return version.match(/^v?\d+(?:\.\d+){0,2}$/)?.[0].split('.').length ?? 0;
}
