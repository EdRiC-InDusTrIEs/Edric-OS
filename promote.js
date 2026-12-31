const isAdmin = require('../lib/isAdmin');

async function promoteCommand(sock, chatId, mentionedJids, message) {
    try {
        if (!chatId.endsWith('@g.us')) {
            return sock.sendMessage(chatId, { text: '⚠️ This command only works in groups!' });
        }

        const sender = message.key.participant || message.key.remoteJid;
        const botOwner = global.OWNER_JID || sock.user.id;

        const adminStatus = await isAdmin(sock, chatId, sender);

        if (!adminStatus.isBotAdmin) {
            return sock.sendMessage(chatId, { text: '❌ Bot needs admin rights to promote anyone.' });
        }

        // ✅ FIXED: Only admins or owner — NOT anyone in public mode
        const isOwner = sender === botOwner;
        const isAllowed = adminStatus.isSenderAdmin || isOwner;

        if (!isAllowed) {
            return sock.sendMessage(chatId, { text: '🚫 Only group admins or the bot owner can use this command.' });
        }

        let userToPromote = mentionedJids?.length
            ? mentionedJids
            : message?.message?.extendedTextMessage?.contextInfo?.participant
            ? [message.message.extendedTextMessage.contextInfo.participant]
            : [];

        // Prevent self-promotion and targeting the owner
        userToPromote = userToPromote.filter(jid => jid !== sender && jid !== botOwner);

        if (!userToPromote.length) {
            return sock.sendMessage(chatId, {
                text: '⚠️ You cannot promote yourself or the bot owner. Mention someone else or reply to their message.'
            });
        }

        // Filter out users who are already admins
        const groupMetadata = await sock.groupMetadata(chatId);
        const alreadyAdmins = groupMetadata.participants
            .filter(p => p.admin)
            .map(p => p.id);

        userToPromote = userToPromote.filter(jid => !alreadyAdmins.includes(jid));

        if (!userToPromote.length) {
            return sock.sendMessage(chatId, {
                text: 'ℹ️ All mentioned users are already admins.'
            });
        }

        await new Promise(res => setTimeout(res, 1000));
        await sock.groupParticipantsUpdate(chatId, userToPromote, 'promote');

        const promoter = `@${sender.split('@')[0]}`;
        const usernames = userToPromote.map(jid => `@${jid.split('@')[0]}`);
        const timestamp = new Date().toLocaleString();

        const messageText = `
╭━━━『 NEW ADMIN PROMOTION 』━━━╮
┃ 🆙 Promoted User${userToPromote.length > 1 ? 's' : ''}:
┃ ${usernames.map(u => `• ${u}`).join('\n┃ ')}
┃
┃ 👑 Promoted By: ${promoter}
┃ 🕒 Time: ${timestamp}
┃ 🎉 Status: Welcome to the admin squad!
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯
`;

        await sock.sendMessage(chatId, {
            text: messageText.trim(),
            mentions: [...userToPromote, sender]
        });

        console.log(`[PROMOTE] ${sender} promoted ${usernames.join(', ')} in ${chatId}`);

    } catch (error) {
        console.error('Error in promote command:', error);
        const errorMessage = error?.data === 429
            ? '⏳ Rate limit reached. Try again shortly.'
            : '❌ Failed to promote user(s). Make sure the bot is admin and target is valid.';
        await sock.sendMessage(chatId, { text: errorMessage });
    }
}

async function handlePromotionEvent(sock, groupId, participants, author) {
    try {
        if (!groupId || !participants?.length || !global.PUBLIC_MODE) return;

        await new Promise(res => setTimeout(res, 1000));

        const promotedBy = author ? `@${author.split('@')[0]}` : 'System';
        const usernames = participants.map(jid => `@${jid.split('@')[0]}`);
        const timestamp = new Date().toLocaleString();
        const mentionList = author ? [...participants, author] : participants;

        const messageText = `
╭━━━『 NEW ADMIN PROMOTION 』━━━╮
┃ 🆙 Promoted User${participants.length > 1 ? 's' : ''}:
┃ ${usernames.map(u => `• ${u}`).join('\n┃ ')}
┃
┃ 👑 Promoted By: ${promotedBy}
┃ 🕒 Time: ${timestamp}
┃ 🎉 Status: Admin privileges granted!
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯
`;

        await sock.sendMessage(groupId, {
            text: messageText.trim(),
            mentions: mentionList
        });

    } catch (error) {
        console.error('Error handling promotion event:', error);
    }
}

module.exports = { promoteCommand, handlePromotionEvent };