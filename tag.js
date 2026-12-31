const isAdmin = require('../lib/isAdmin');
const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const fs = require('fs');
const path = require('path');
const settings = require('../settings');

async function downloadMediaMessage(message, mediaType) {
    const stream = await downloadContentFromMessage(message, mediaType);
    let buffer = Buffer.from([]);
    for await (const chunk of stream) buffer = Buffer.concat([buffer, chunk]);

    const tempDir = path.join(__dirname, '../temp');
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

    const filePath = path.join(tempDir, `${Date.now()}.${mediaType}`);
    fs.writeFileSync(filePath, buffer);
    return filePath;
}

async function tagCommand(sock, chatId, _senderIdRaw, messageText, replyMessage, message) {
    try {
        // ✅ Public mode check (Edric-specific)
        if (settings.commandMode !== 'public') {
            await sock.sendMessage(chatId, {
                text: '🚫 This command is only available when the bot is in public mode.'
            }, { quoted: message });
            return;
        }

        // ✅ Admin check — prevents non-admins from spamming tagall
        const senderId = message.key.participant || message.key.remoteJid;
        const { isSenderAdmin, isBotAdmin } = await isAdmin(sock, chatId, senderId);

        if (!isBotAdmin) {
            await sock.sendMessage(chatId, { text: '❌ Please make the bot an admin first.' }, { quoted: message });
            return;
        }

        if (!isSenderAdmin && !message.key.fromMe) {
            await sock.sendMessage(chatId, { text: '❌ Only group admins can use this command.' }, { quoted: message });
            return;
        }

        // ✅ Fetch participants
        const groupMetadata = await sock.groupMetadata(chatId);
        const participants = groupMetadata?.participants || [];
        const mentionedJidList = participants.map(p => p.id);

        let messageContent = {};
        let tempFileToClean = null;

        if (replyMessage) {
            if (replyMessage.imageMessage) {
                tempFileToClean = await downloadMediaMessage(replyMessage.imageMessage, 'image');
                messageContent = {
                    image: { url: tempFileToClean },
                    caption: messageText || replyMessage.imageMessage.caption || '',
                    mentions: mentionedJidList
                };
            } else if (replyMessage.videoMessage) {
                tempFileToClean = await downloadMediaMessage(replyMessage.videoMessage, 'video');
                messageContent = {
                    video: { url: tempFileToClean },
                    caption: messageText || replyMessage.videoMessage.caption || '',
                    mentions: mentionedJidList
                };
            } else if (replyMessage.documentMessage) {
                tempFileToClean = await downloadMediaMessage(replyMessage.documentMessage, 'document');
                messageContent = {
                    document: { url: tempFileToClean },
                    fileName: replyMessage.documentMessage.fileName || 'file',
                    caption: messageText || '',
                    mentions: mentionedJidList
                };
            } else if (replyMessage.conversation || replyMessage.extendedTextMessage) {
                messageContent = {
                    text: messageText || replyMessage.conversation || replyMessage.extendedTextMessage.text || '',
                    mentions: mentionedJidList
                };
            } else {
                messageContent = {
                    text: messageText || 'Tagged message',
                    mentions: mentionedJidList
                };
            }
        } else {
            messageContent = {
                text: messageText || 'Tagged message',
                mentions: mentionedJidList
            };
        }

        await sock.sendMessage(chatId, messageContent);

        // ✅ Clean up temp file after sending
        if (tempFileToClean && fs.existsSync(tempFileToClean)) {
            try { fs.unlinkSync(tempFileToClean); } catch {}
        }

    } catch (error) {
        console.error('❌ Error in tagCommand:', error);
        await sock.sendMessage(chatId, {
            text: `❌ An error occurred while tagging.\n\n${error.message || error}`
        }, { quoted: message });
    }
}

module.exports = tagCommand;