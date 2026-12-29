import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { restrictModelPlan } from '../core/planPolicy.js';

const step = (toolName: string, params: Record<string, unknown> = {}) => ({
  description: toolName,
  toolName,
  params,
  isRequired: true,
});

describe('restrictModelPlan', () => {
  it('drops changing tools even when the model confirms them itself', () => {
    const plan = restrictModelPlan([
      step('get_server_resources', { server_id: 'a' }),
      step('kill_server', { server_id: 'a', confirm: true }),
      step('restore_backup', { server_id: 'a', confirm: true, confirm_truncate: true }),
      step('send_command', { server_id: 'a', command: 'stop' }),
      step('write_file', { server_id: 'a', file_path: 'logs/x', content: '' }),
      step('list_backups', { server_id: 'a' }),
    ]);
    assert.deepEqual(plan.map((s) => s.toolName), ['get_server_resources', 'list_backups']);
    assert.deepEqual(plan.map((s) => [s.stepId, s.dependsOn]), [[1, []], [2, [1]]]);
  });

  it('reads logs and crash reports but not configs or parent paths', () => {
    const read = (file_path: unknown) => restrictModelPlan([step('read_file', { file_path })]).length;
    assert.equal(read('/logs/latest.log'), 1);
    assert.equal(read('crash-reports/crash-1.txt'), 1);
    assert.equal(read('server.properties'), 0);
    assert.equal(read('/logs/../server.properties'), 0);
    assert.equal(read(undefined), 0);
  });

  it('returns no steps for malformed plans', () => {
    assert.deepEqual(restrictModelPlan({}), []);
    assert.deepEqual(restrictModelPlan([null, 'x', { params: {} }]), []);
  });
});
