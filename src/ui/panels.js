import { MessageFlags } from 'discord.js';
export const button = (id, label, style = 2) => ({ type: 2, custom_id: id, label, style });
export const panel = (title, body, buttons = []) => ({ flags: MessageFlags.IsComponentsV2, allowedMentions: { parse: [] }, components: [{ type: 17, components: [{ type: 10, content: '# ' + title }, { type: 14, divider: true, spacing: 1 }, { type: 10, content: body || 'Tidak ada data.' }, ...(buttons.length ? [{ type: 14, divider: true, spacing: 1 }, { type: 1, components: buttons }] : [])] }] });
export const reply = (i, t, b, buttons = []) => i.editReply(panel(t, b, buttons));
export function catalog(d) { return panel(d.name, `Status: ${d.enabled ? 'Available' : 'Closed'}\nHarga: Gratis\nDNS: A / AAAA / CNAME\nApproval: Manual\nKuota: 3 per 24 jam`, [...(d.enabled ? [button('claim:' + d.id, 'Claim Subdomain')] : []), button('mine', 'My Subdomains'), button('quota', 'Quota')]); }
