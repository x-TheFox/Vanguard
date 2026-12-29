import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { decodeBody, encodeBody } from '../httpBody.js';

describe('Pterodactyl bodies', () => {
  it('sends file text unchanged, including an empty file, and objects as JSON', () => {
    assert.equal(encodeBody('motd=hi\n"x"'), 'motd=hi\n"x"');
    assert.equal(encodeBody(''), '');
    assert.equal(encodeBody({ signal: 'start' }), '{"signal":"start"}');
    assert.equal(encodeBody(undefined), undefined);
  });

  it('reads JSON, plain log text and empty replies', async () => {
    const json = { 'Content-Type': 'application/vnd.pterodactyl.v1+json' };
    assert.deepEqual(await decodeBody(new Response('{"a":1}', { headers: json })), { a: 1 });
    assert.equal(await decodeBody(new Response('[10:00] log line')), '[10:00] log line');
    assert.equal(await decodeBody(new Response(null, { status: 204 })), null);
  });
});
