import { q } from '../database/client.js';
import { catalog } from '../ui/panels.js';
export async function domain(id, guild) { const d = (await q('SELECT * FROM domains WHERE id=$1 AND guild=$2 AND NOT deleted', [id, guild])).rows[0]; if (!d)
    throw Error('Domain tidak ditemukan.'); return d; }
export async function refresh(bot, d) { if (d.thread) {
    const thread = await bot.channels.fetch(d.thread);
    const msg = await thread.fetchStarterMessage();
    await msg.edit(catalog(d));
} }
