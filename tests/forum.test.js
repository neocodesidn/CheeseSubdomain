import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commands } from '../src/commands/definitions.js';
import { resolveForum } from '../src/services/forum.js';
test('native forum option and automatic zone lookup contract', () => {
    const options = commands[0].options.find(x => x.name === 'add').options;
    assert.deepEqual(options.map(x => x.name), ['domain', 'forum']);
    assert.equal(options[1].type, 7);
    assert.deepEqual(options[1].channel_types, [15]);
});
function fixture(type = 15, guildId = 'guild', allowed = true) {
    const forum = { id: '123', type, guildId, permissionsFor: () => ({ has: () => allowed }) };
    const bot = { user: {}, channels: { fetch: async id => { assert.equal(id, '123'); return forum; } } };
    const interaction = { guildId: 'guild', options: { getChannel: (name, required) => { assert.equal(name, 'forum'); assert.equal(required, true); return { id: '123', type }; } } };
    return { bot, interaction, forum };
}
test('resolves native forum selection', async () => { const f = fixture(); assert.equal(await resolveForum(f.bot, f.interaction), f.forum); });
test('rejects non-forum, foreign guild and missing permissions', async () => {
    for (const f of [fixture(0), fixture(15, 'other'), fixture(15, 'guild', false)]) await assert.rejects(resolveForum(f.bot, f.interaction));
});
