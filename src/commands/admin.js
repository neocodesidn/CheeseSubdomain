import { resolveForum } from '../services/forum.js';
import { q, tx } from '../database/client.js';
import { cf } from '../integrations/cloudflare.js';
import { domain, refresh } from '../services/domains.js';
import { approve } from '../services/claims.js';
import { catalog, reply } from '../ui/panels.js';
const ops = new Set((process.env.OPERATOR_IDS || '').split(',').map(x => x.trim()));
export async function handleAdmin(bot, i, sub, id) { if (!ops.has(i.user.id) || !i.memberPermissions?.has('Administrator'))
    throw Error('Akses operator diperlukan.'); if (sub === 'add') {
    const name = i.options.getString('domain', true).toLowerCase().trim();
    const forum = await resolveForum(bot, i);
    const zones = await cf('/zones?name=' + encodeURIComponent(name));
    const z = zones.find(item => item.name === name && item.status === 'active');
    if (!z) throw Error('Domain aktif tidak ditemukan dalam cakupan token Cloudflare.');
    const d = (await q('INSERT INTO domains(guild,name,zone,forum,enabled) VALUES($1,$2,$3,$4,false) RETURNING *', [i.guildId, name, z.id, forum.id])).rows[0];
    let thread;
    try {
        thread = await forum.threads.create({ name, message: catalog({ ...d, enabled: true }) });
    } catch (error) {
        // Keep the disabled row if the outcome is uncertain; never publish duplicates blindly.
        console.error('Forum creation failed', error);
        throw Error('Gagal membuat post forum. Domain tersimpan nonaktif (#' + d.id + '). Periksa log dan forum sebelum menghapus domain atau mencoba ulang.');
    }
    await q('UPDATE domains SET thread=$2,enabled=true WHERE id=$1', [d.id, thread.id]);
    return await reply(i, 'Domain Added', name);
} if (sub === 'list' || sub === 'pending') {
    const rows = (await q(sub === 'list' ? 'SELECT id,name,enabled FROM domains WHERE guild=$1 AND NOT deleted ORDER BY id LIMIT 30' : "SELECT c.id,c.fqdn,c.type,c.target,c.owner FROM claims c JOIN domains d ON d.id=c.domain_id WHERE d.guild=$1 AND c.state='pending' ORDER BY c.id LIMIT 20", [i.guildId])).rows;
    return await reply(i, sub, rows.map(r => `#${r.id} ${r.name || r.fqdn} ${r.target || ''} ${r.enabled === false ? 'Closed' : ''}`).join('\n').slice(0, 3500));
} if (sub === 'approve')
    return await approve(i, id); if (sub === 'reject') {
    await q("UPDATE claims SET state='rejected' WHERE id=$1 AND state='pending' AND domain_id IN (SELECT id FROM domains WHERE guild=$2)", [id, i.guildId]);
    return await reply(i, 'Rejected', 'Permintaan diproses.');
} const d = await domain(id, i.guildId); if (sub === 'delete') {
    await tx(async (c) => { await c.query('SELECT id FROM domains WHERE id=$1 FOR UPDATE', [id]); const r = await c.query("SELECT id FROM claims WHERE domain_id=$1 AND state NOT IN ('deleted','rejected') LIMIT 1", [id]); if (r.rowCount)
        throw Error('Domain masih memiliki alokasi atau permintaan.'); await c.query('UPDATE domains SET deleted=true,enabled=false WHERE id=$1', [id]); });
    if (d.thread) {
        await refresh(bot, { ...d, enabled: false });
        const t = await bot.channels.fetch(d.thread);
        await t.setArchived(true);
    }
    return await reply(i, 'Domain Removed', d.name);
} if (sub === 'enable' || sub === 'disable') {
    const enabled = sub === 'enable';
    if (enabled && !d.thread) throw Error('Domain belum memiliki post forum. Hapus domain kosong lalu tambahkan ulang setelah memeriksa forum.');
    await q('UPDATE domains SET enabled=$2 WHERE id=$1', [id, enabled]);
    await refresh(bot, { ...d, enabled });
    return await reply(i, 'Domain Updated', d.name);
} }
