import { q } from '../database/client.js';
import { cf } from '../integrations/cloudflare.js';
import { domain } from '../services/domains.js';
import { dashboard, showQuota } from '../services/claims.js';
import { reply } from '../ui/panels.js';
export async function handleUser(i, sub, id) { if (sub === 'list')
    return await dashboard(i); if (sub === 'quota')
    return await showQuota(i); if (sub === 'delete') {
    const r = (await q("UPDATE claims SET state='deleting' WHERE id=$1 AND owner=$2 AND state='active' AND domain_id IN (SELECT id FROM domains WHERE guild=$3) RETURNING *", [id, i.user.id, i.guildId])).rows[0];
    if (!r)
        throw Error('Subdomain tidak ditemukan.');
    const d = await domain(r.domain_id, i.guildId);
    const record = await cf(`/zones/${d.zone}/dns_records/${r.cf_id}`);
    if (record.name !== r.fqdn || record.type !== r.type || record.comment !== 'subdomain-bot claim ' + id)
        throw Error('Ownership DNS tidak cocok; hubungi operator.');
    await cf(`/zones/${d.zone}/dns_records/${r.cf_id}`, 'DELETE');
    await q("UPDATE claims SET state='deleted' WHERE id=$1", [id]);
    return await reply(i, 'Deleted', r.fqdn + ' — kuota tidak dikembalikan.');
} }
