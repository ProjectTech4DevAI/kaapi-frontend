import * as assessors from "@/app/lib/assessment/api/assessors";
import * as runs from "@/app/lib/assessment/api/runs";
import * as submissions from "@/app/lib/assessment/api/submissions";
import { forgetRunFiles } from "@/app/lib/assessment/batchFileStream";
import {
  CACHE_TTL_MS,
  TERMINAL_ASSESSMENT_STATUSES,
} from "@/app/lib/assessment/constants";
import { normalizeStatus } from "@/app/lib/assessment/results";
import { fetchCached, invalidateCache } from "@/app/lib/utils/cacheStore";
import type {
  AssessmentDataSource,
  AssessmentResultsPayload,
} from "@/app/lib/types/assessment";

function scopeOf(apiKey: string): string {
  let hash = 5381;
  for (let i = 0; i < apiKey.length; i++) {
    hash = (hash * 33) ^ apiKey.charCodeAt(i);
  }
  return `assessment:${(hash >>> 0).toString(36)}`;
}

const runTtl = (payload: AssessmentResultsPayload) =>
  TERMINAL_ASSESSMENT_STATUSES.has(normalizeStatus(payload.status))
    ? CACHE_TTL_MS.finishedRun
    : CACHE_TTL_MS.activeRun;

export function createApiAssessmentSource(
  apiKey: string,
): AssessmentDataSource {
  const scope = scopeOf(apiKey);
  const key = (...parts: unknown[]) => [scope, ...parts].join(":");
  const list = { ttlMs: CACHE_TTL_MS.list };
  const after = <T>(promise: Promise<T>, ...prefixes: string[]) =>
    promise.then((result) => {
      prefixes.forEach((prefix) => invalidateCache(key(prefix)));
      return result;
    });

  return {
    listSubmissions: () =>
      fetchCached(
        key("submissions"),
        () => submissions.listSubmissions(apiKey),
        list,
      ),
    getSubmissionPreview: (submissionId, limitRows) =>
      submissions.getSubmissionPreview(apiKey, submissionId, limitRows),
    createSubmission: (input) =>
      after(submissions.createSubmission(apiKey, input), "submissions"),
    deleteSubmission: (submissionId) =>
      after(submissions.deleteSubmission(apiKey, submissionId), "submissions"),

    listAssessors: (page) =>
      fetchCached(
        key("assessors", JSON.stringify(page ?? {})),
        () => assessors.listAssessors(apiKey, page),
        list,
      ),
    listAssessorVersions: (configId) =>
      fetchCached(
        key("versions", configId),
        () => assessors.listAssessorVersions(apiKey, configId),
        list,
      ),
    getAssessorVersion: (configId, version) =>
      fetchCached(
        key("version", configId, version),
        () => assessors.getAssessorVersion(apiKey, configId, version),
        { ttlMs: CACHE_TTL_MS.versionDetail },
      ),
    deleteAssessor: (configId) =>
      after(
        assessors.deleteAssessor(apiKey, configId),
        "assessors",
        `versions:${configId}`,
        `version:${configId}:`,
      ),
    deleteAssessorVersion: (configId, version) =>
      after(
        assessors.deleteAssessorVersion(apiKey, configId, version),
        "assessors",
        `versions:${configId}`,
        `version:${configId}:`,
      ),
    saveAssessorVersion: (input) =>
      after(
        assessors.saveAssessorVersion(apiKey, input),
        "assessors",
        "versions",
      ),

    listAssessments: (query) =>
      fetchCached(
        key("runs", JSON.stringify(query ?? {})),
        () => runs.listAssessments(apiKey, query),
        { ttlMs: CACHE_TTL_MS.runList },
      ),
    createRun: (input) => after(runs.createRun(apiKey, input), "runs"),
    getRunResults: (target) =>
      fetchCached(
        key("results", target.assessment_id, target.method),
        () => runs.getRunResults(apiKey, target),
        { ttlMs: runTtl },
      ),
    forgetRun: (assessmentId) => {
      invalidateCache(key("results", assessmentId));
      invalidateCache(key("runs"));
      forgetRunFiles(assessmentId);
    },
    forEachRunRow: (assessmentId, handlers) =>
      runs.forEachRunRow(apiKey, assessmentId, handlers),
  };
}
