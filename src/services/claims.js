import { q, tx, lock } from '../database/client.js';
import { cf } from '../integrations/cloudflare.js';
import { domain } from './domains.js';
import { validate, quota } from '../domain/logic.js';
import { reply, button } from '../ui/panels.js';
export async function dashboard(i) { const rows = (await q('SELECT c.* FROM claims c JOIN domains d ON d.id=c.domain_id WHERE owner=$1 AND guild=$2 AND state NOT IN (\'deleted\',\'rejected\') ORDER BY c.id DESC LIMIT 15', [i.user.id, i.guildId])).rows; await reply(i, 'My Subdomains', rows.map(r => `**#${r.id} ${r.fqdn}** — ${r.state}\n${r.type}: ${r.target}`).join('\n').slice(0, 3500), [button('quota', 'Quota')]); }
export async function showQuota(i) { const r = (await q('SELECT * FROM quotas WHERE owner=$1', [i.user.id])).rows[0]; const v = quota(r?.started_at, r?.used); const p = Number((await q("SELECT count(*) FROM claims WHERE owner=$1 AND state IN ('pending','provisioning','uncertain')", [i.user.id])).rows[0].count); await reply(i, 'Subdomain Quota', `Used: ${v.used}/3\nPending: ${p}\nRemaining: ${Math.max(0, 3 - v.used - p)}\nReset: ${v.reset ? '<t:' + Math.floor(+v.reset / 1000) + ':R>' : 'Dimulai saat pembuatan berhasil'}`); }
export async function reserve(i, id) { const d = await domain(id, i.guildId); const v = validate(i.fields.getTextInputValue('label'), i.fields.getTextInputValue('type').trim().toUpperCase(), i.fields.getTextInputValue('target')); const fqdn = v.label + '.' + d.name; if (fqdn.length > 253 || v.target === fqdn)
    throw Error('DNS tidak valid.'); const result = await tx(async (c) => { await lock(c, i.user.id); const current = (await c.query('SELECT * FROM domains WHERE id=$1 FOR UPDATE', [id])).rows[0]; if (!current.enabled || current.deleted)
    throw Error('Domain ditutup.'); const r = (await c.query('SELECT * FROM quotas WHERE owner=$1', [i.user.id])).rows[0]; const p = Number((await c.query("SELECT count(*) FROM claims WHERE owner=$1 AND state IN ('pending','provisioning','uncertain')", [i.user.id])).rows[0].count); if (quota(r?.started_at, r?.used).used + p >= 3)
    throw Error('Kuota habis.'); return (await c.query('INSERT INTO claims(domain_id,owner,fqdn,type,target) VALUES($1,$2,$3,$4,$5) RETURNING id', [id, i.user.id, fqdn, v.type, v.target])).rows[0]; }); await reply(i, 'Request Pending', `#${result.id} — ${fqdn}\nMenunggu persetujuan operator.`); }
export async function approve(i, id) { const r = await tx(async (c) => { const row = (await c.query('SELECT c.*,d.zone,d.enabled,d.guild FROM claims c JOIN domains d ON d.id=c.domain_id WHERE c.id=$1 FOR UPDATE OF c', [id])).rows[0]; if (!row || row.guild !== i.guildId || row.state !== 'pending' || !row.enabled)
    throw Error('Permintaan tidak tersedia.'); await lock(c, row.owner); await c.query("UPDATE claims SET state='provisioning' WHERE id=$1", [id]); return row; }); try {
    const existing = await cf(`/zones/${r.zone}/dns_records?name=${encodeURIComponent(r.fqdn)}`);
    if (existing.length) {
        await q("UPDATE claims SET state='rejected' WHERE id=$1", [id]);
        return reply(i, 'Conflict', 'DNS sudah ada; tidak ditimpa.');
    }
    const record = await cf(`/zones/${r.zone}/dns_records`, 'POST', { name: r.fqdn, type: r.type, content: r.target, ttl: 1, proxied: false, comment: 'subdomain-bot claim ' + id });
    await tx(async (c) => { await lock(c, r.owner); const old = (await c.query('SELECT * FROM quotas WHERE owner=$1', [r.owner])).rows[0]; const v = quota(old?.started_at, old?.used); await c.query('INSERT INTO quotas(owner,started_at,used) VALUES($1,$2,$3) ON CONFLICT(owner) DO UPDATE SET started_at=excluded.started_at,used=excluded.used', [r.owner, v.reset ? old.started_at : new Date(), v.used + 1]); await c.query("UPDATE claims SET state='active',cf_id=$2,completed_at=now() WHERE id=$1", [id, record.id]); });
}
catch (e) {
    await q("UPDATE claims SET state='uncertain' WHERE id=$1 AND state='provisioning'", [id]);
    throw Error('Operasi tidak pasti; operator harus memeriksa DNS dan database sebelum mencoba ulang.');
} await reply(i, 'Approved', r.fqdn); }
