import { MessageFlags, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from 'discord.js';
import { domain } from '../services/domains.js';
import { reserve, dashboard, showQuota } from '../services/claims.js';
import { panel, reply } from '../ui/panels.js';
import { handleUser } from '../commands/user.js';
import { handleAdmin } from '../commands/admin.js';
export function registerInteractions(bot) { bot.on('interactionCreate', async (i) => { if (!i.guildId)
    return; try {
    if (i.isButton() && i.customId.startsWith('claim:')) {
        const d = await domain(Number(i.customId.split(':')[1]), i.guildId);
        if (!d.enabled)
            throw Error('Domain ditutup.');
        const modal = new ModalBuilder().setCustomId('request:' + d.id).setTitle('Claim Subdomain');
        for (const [id, label, max] of [['label', 'Nama subdomain', 63], ['type', 'A / AAAA / CNAME', 5], ['target', 'Target DNS', 253]])
            modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(TextInputStyle.Short).setMaxLength(max).setRequired(true)));
        return await i.showModal(modal);
    }
    if (!i.isChatInputCommand() && !i.isButton() && !i.isModalSubmit())
        return;
    await i.deferReply({ flags: MessageFlags.Ephemeral });
    if (i.isModalSubmit() && i.customId.startsWith('request:'))
        return await reserve(i, Number(i.customId.split(':')[1]));
    if (i.isButton()) {
        if (i.customId === 'mine')
            return await dashboard(i);
        if (i.customId === 'quota')
            return await showQuota(i);
        return;
    }
    const sub = i.options.getSubcommand(), id = i.options.getInteger('id');
    if (i.commandName === 'subdomain')
        return await handleUser(i, sub, id);
    if (i.commandName === 'subadmin')
        return await handleAdmin(bot, i, sub, id);
}
catch (e) {
    console.error(e.code || e.message);
    const msg = e.code === '23505' ? 'Nama sudah digunakan.' : e.message?.slice(0, 250) || 'Operasi gagal.';
    if (i.deferred || i.replied)
        await reply(i, 'Error', msg).catch(() => { });
    else
        await i.reply({ ...panel('Error', msg), flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral }).catch(() => { });
} }); }
