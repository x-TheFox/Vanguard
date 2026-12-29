import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { planDeployment } from '../core/planner.js';
import { executePlan } from '../core/executor.js';
import { mcpClient } from '../mcp/clientManager.js';

/** Run a plan against a fake server and return the tools it called. */
async function run(plan: ReturnType<typeof planDeployment>, failing?: string) {
  const called: string[] = [];
  mcpClient.invoke = async (toolName: string) => {
    called.push(toolName);
    if (toolName === failing) throw new Error('failed');
    return {};
  };
  return { result: await executePlan(plan), called };
}

describe('planDeployment', () => {
  for (const backup of [true, false]) {
    it(`restarts the server after the swap (backup: ${backup})`, async () => {
      const { result, called } = await run(planDeployment('job', 'srv', ['mods/a.jar'], backup));
      assert.equal(result.success, true);
      assert.deepEqual(called.slice(-3), ['stop_server', 'start_server', 'get_server_resources']);
    });
  }

  it('does not report success when a step could never run', async () => {
    const plan = planDeployment('job', 'srv', [], false);
    plan.steps[1]!.dependsOn = [99];
    assert.equal((await run(plan)).result.success, false);
  });

  it('rolls back when the server does not start', async () => {
    const { result, called } = await run(planDeployment('job', 'srv', [], true), 'start_server');
    assert.equal(result.success, false);
    assert.ok(called.includes('restore_backup'));
  });
});
