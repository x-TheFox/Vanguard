/**
 * Plan Policy — Aegis
 *
 * Crash reports are untrusted Discord text, so a plan the model writes from one may only look, never change anything.
 * `confirm: true` is not a safeguard here: the model could write it itself. Changes go through the admin-only commands.
 */

import type { PlanStep } from './planner.js';

/** Tools a model-written plan may call. Anything not listed is dropped, including tools added later. */
export const MODEL_PLAN_TOOLS: ReadonlySet<string> = new Set([
  'list_servers',
  'get_server',
  'get_server_resources',
  'list_files',
  'read_file',
  'list_backups',
  'get_backup_status',
  'get_player_count',
  'get_console_output',
  'list_schedules',
]);

/** Results are posted to Discord, so only logs and crash reports may be read (not configs, which hold passwords). */
const READABLE_FILE = /^\/?(logs|crash-reports)\/[^/]+$/;

function isAllowed(toolName: unknown, params: Record<string, unknown>): boolean {
  if (typeof toolName !== 'string' || !MODEL_PLAN_TOOLS.has(toolName)) return false;
  if (toolName !== 'read_file') return true;
  return typeof params.file_path === 'string' && READABLE_FILE.test(params.file_path);
}

/** Keep the allowed steps of a model-written plan, renumbered in order. */
export function restrictModelPlan(rawSteps: unknown): PlanStep[] {
  if (!Array.isArray(rawSteps)) return [];
  const steps: PlanStep[] = [];
  for (const raw of rawSteps) {
    if (typeof raw !== 'object' || raw === null) continue;
    const step = raw as Partial<PlanStep>;
    const params =
      typeof step.params === 'object' && step.params !== null && !Array.isArray(step.params)
        ? step.params
        : {};
    if (!isAllowed(step.toolName, params)) {
      console.error(`Dropped a model-planned step: ${String(step.toolName)} is not allowed`);
      continue;
    }
    const stepId = steps.length + 1;
    steps.push({
      stepId,
      description: String(step.description ?? step.toolName),
      toolName: step.toolName as string,
      params,
      dependsOn: stepId > 1 ? [stepId - 1] : [],
      isRequired: step.isRequired ?? true,
    });
  }
  return steps;
}
