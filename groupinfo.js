async function groupInfoCommand(sock, chatId, msg) {
    try {
        // Ensure it's a group
        if (!chatId.endsWith('@g.us')) {
            return sock.sendMessage(chatId, { text: '⚠️ This command only works in groups!' });
        }

        // Loading message
        await sock.sendMessage(chatId, { text: '🔍 Fetching group info, hang tight...' });

        // Fetch group metadata
        let groupMetadata;
        try {
            groupMetadata = await sock.groupMetadata(chatId);
        } catch {
            return sock.sendMessage(chatId, { text: '❌ Failed to fetch group metadata. Bot might not be in the group.' });
        }

        // Try fetching profile picture
        let pp;
        try {
            pp = await sock.profilePictureUrl(chatId, 'image');
        } catch {
            pp = null; // No fallback image — send text-only if unavailable
        }

        // Extract participants and admins
        const participants = groupMetadata.participants || [];
        const groupAdmins = participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin');
        const owner = groupAdmins.find(p => p.admin === 'superadmin')?.id
            || groupMetadata.owner
            || chatId.split('-')[0] + '@s.whatsapp.net';

        const totalMembers = participants.length;
        const adminCount = groupAdmins.length;
        const description = groupMetadata.desc || 'No description available';

        // Vibe check
        const vibe = adminCount === 0
            ? '💀 No admins in sight'
            : adminCount / totalMembers > 0.3
            ? '🔥 Admins everywhere!'
            : '🌿 Balanced vibes';

        // Admin list
        const adminList = groupAdmins.length
            ? groupAdmins.map((v, i) => `   ${i + 1}. @${v.id.split('@')[0]}`).join('\n')
            : '   None';

        // Final message layout
        const messageText = `
╭━━━ 🎀 *Group Info* 🎀 ━━━╮
┃ 🏷️ *Name:* ${groupMetadata.subject}
┃ 🆔 *ID:* ${groupMetadata.id}
┃ 👥 *Members:* ${totalMembers}
┃ 👑 *Owner:* @${owner.split('@')[0]}
┃ 🛡️ *Admins (${adminCount}):*
${adminList}
┃ 📝 *Description:*
   ${description}
┃ 🌟 *Vibe:* ${vibe}
╰━━━━━━━━━━━━━━━━━━━━━━━╯
`.trim();

        // Delay for realism
        await new Promise(res => setTimeout(res, 1200));

        // Send with image if available
        if (pp) {
            await sock.sendMessage(chatId, {
                image: { url: pp },
                caption: messageText,
                mentions: [...groupAdmins.map(v => v.id), owner]
            });
        } else {
            await sock.sendMessage(chatId, {
                text: messageText,
                mentions: [...groupAdmins.map(v => v.id), owner]
            });
        }

    } catch (error) {
        console.error('Error in groupinfo command:', error);
        await sock.sendMessage(chatId, { text: '❌ Failed to fetch group info!' });
    }
}

module.exports = groupInfoCommand;