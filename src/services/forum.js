// Resolve the native channel option, then fetch the full channel object.
export async function resolveForum(bot, interaction) {
    const selected = interaction.options.getChannel('forum', true);
    if (!selected || selected.type !== 15) {
        throw Error('Pilih channel bertipe Forum.');
    }
    const forum = await bot.channels.fetch(selected.id);
    if (!forum || forum.guildId !== interaction.guildId || forum.type !== 15) {
        throw Error('Forum harus berada dalam server ini.');
    }
    const permissions = forum.permissionsFor(bot.user);
    for (const permission of ['ViewChannel', 'SendMessages', 'SendMessagesInThreads', 'ReadMessageHistory', 'ManageThreads']) {
        if (!permissions?.has(permission)) {
            throw Error('Bot tidak memiliki izin forum: ' + permission);
        }
    }
    return forum;
}
