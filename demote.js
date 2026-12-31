const isAdmin = require('../lib/isAdmin');
const settings = require('../settings');

// Support both ownerNumber (camelCase) and OWNER_NUMBER if any
const OWNER_NUMBER = settings.OWNER_NUMBER || settings.ownerNumber;
const ownerList = Array.isArray(OWNER_NUMBER) ? OWNER_NUMBER : [OWNER_NUMBER].filter(Boolean);

async function demoteCommand(sock, chatId, mentionedJids, message) {
    try {
        if (!chatId.endsWith('@g.us')) {
            return sock.sendMessage(chatId, { text: '🚫 Group only. This isn’t a solo mission.' });
        }

        const sender = message.key.participant || message.key.remoteJid;
        const isOwner = ownerList.some(num => {
            if (!num) return false;
            const clean = num.split('@')[0].split(':')[0];
            const senderClean = sender.split('@')[0].split(':')[0];
            return clean === senderClean;
        });

        const adminStatus = await isAdmin(sock, chatId, sender);

        if (!adminStatus.isBotAdmin) {
            return sock.sendMessage(chatId, {
                text: '❌ I need admin rights to swing the hammer. Promote me first.'
            });
        }

        // Allow group admins AND owner to demote (matches Knight behavior)
        if (!adminStatus.isSenderAdmin && !isOwner && !message.key.fromMe) {
            return sock.sendMessage(chatId, {
                text: '🛑 Only group admins (or the bot owner) can demote here.'
            });
        }

        let userToDemote = mentionedJids?.length
            ? mentionedJids
            : message?.message?.extendedTextMessage?.contextInfo?.participant
            ? [message.message.extendedTextMessage.contextInfo.participant]
            : [];

        // Prevent self-demotion and owner demotion
        userToDemote = userToDemote.filter(jid => {
            const clean = jid.split('@')[0].split(':')[0];
            const ownerMatch = ownerList.some(num => num && num.split('@')[0].split(':')[0] === clean);
            return jid !== sender && !ownerMatch;
        });

        if (!userToDemote.length) {
            return sock.sendMessage(chatId, {
                text: '⚠️ Nice try. You can’t demote yourself or the boss. Pick someone else.'
            });
        }

        await new Promise(res => setTimeout(res, 1000));
        await sock.groupParticipantsUpdate(chatId, userToDemote, 'demote');

        const demotedBy = `@${sender.split('@')[0]}`;
        const usernames = userToDemote.map(jid => `@${jid.split('@')[0]}`);
        const timestamp = new Date().toLocaleString();

        const messageText = `
╭━━━『 🔻 ADMIN RIGHTS REVOKED 🔻 』━━━╮
┃ 👤 Target${userToDemote.length > 1 ? 's' : ''}:
┃ ${usernames.map(u => `• ${u}`).join('\n┃ ')}
┃
┃ 👑 Executed By: ${demotedBy}
┃ 🕒 Time: ${timestamp}
┃ 💀 Status: Back to civilian mode. Power revoked.
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯
`;

        await sock.sendMessage(chatId, {
            text: messageText.trim(),
            mentions: [...userToDemote, sender]
        });

    } catch (error) {
        console.error('Error in demote command:', error);
        const errorMessage = error?.data === 429
            ? '⏳ Chill. Rate limit hit. Try again soon.'
            : '❌ Failed to demote. Make sure I’m admin and the target is legit.';
        await sock.sendMessage(chatId, { text: errorMessage });
    }
}

async function handleDemotionEvent(sock, groupId, participants, author) {
    try {
        if (!groupId || !participants?.length) return;
        if (!global.PUBLIC_MODE) return;

        await new Promise(res => setTimeout(res, 1000));

        const demotedBy = author ? `@${author.split('@')[0]}` : 'System';
        const usernames = participants.map(jid => `@${jid.split('@')[0]}`);
        const timestamp = new Date().toLocaleString();
        const mentionList = author ? [...participants, author] : participants;

        const messageText = `
╭━━━『 🔻 ADMIN RIGHTS REVOKED 🔻 』━━━╮
┃ 👤 Target${participants.length > 1 ? 's' : ''}:
┃ ${usernames.map(u => `• ${u}`).join('\n┃ ')}
┃
┃ 👑 Executed By: ${demotedBy}
┃ 🕒 Time: ${timestamp}
┃ 💀 Status: Admin privileges removed.
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯
`;

        await sock.sendMessage(groupId, {
            text: messageText.trim(),
            mentions: mentionList
        });

    } catch (error) {
        console.error('Error handling demotion event:', error);
        if (error?.data === 429) await new Promise(res => setTimeout(res, 2000));
    }
}

module.exports = { demoteCommand, handleDemotionEvent };