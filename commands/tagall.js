const isAdmin = require('../lib/isAdmin');
const settings = require('../settings');

// Cooldown tracker
let lastUsed = {};
const COOLDOWN_MS = 60000; // 1 minute

async function tagAllCommand(sock, chatId, senderIdRaw, message) {
    try {
        // ✅ Public mode check
        if (settings.commandMode !== 'public') {
            await sock.sendMessage(chatId, {
                text: '🚫 This command only works when the bot is in public mode.'
            }, { quoted: message });
            return;
        }

        // ✅ Admin check (added from Knight — prevents spam)
        const senderId = message?.key?.participant || message?.key?.remoteJid || senderIdRaw;
        const { isSenderAdmin, isBotAdmin } = await isAdmin(sock, chatId, senderId);

        if (!isBotAdmin) {
            await sock.sendMessage(chatId, {
                text: '❌ Please make the bot an admin first.'
            }, { quoted: message });
            return;
        }

        if (!isSenderAdmin && !message?.key?.fromMe) {
            await sock.sendMessage(chatId, {
                text: '❌ Only group admins can use the .tagall command.'
            }, { quoted: message });
            return;
        }

        // ✅ Cooldown check (Edric feature)
        if (lastUsed[chatId] && Date.now() - lastUsed[chatId] < COOLDOWN_MS) {
            await sock.sendMessage(chatId, {
                text: '⏳ Chill! You can use .tagall again in a minute.'
            }, { quoted: message });
            return;
        }
        lastUsed[chatId] = Date.now();

        // ✅ Get group metadata
        const groupMetadata = await sock.groupMetadata(chatId);
        const participants = groupMetadata?.participants || [];

        if (participants.length === 0) {
            await sock.sendMessage(chatId, { text: '⚠️ No participants found in this group.' }, { quoted: message });
            return;
        }

        // ✅ Random savage intros (Edric feature)
        const intros = [
            '🔥 *Attention, Mortals!* 🔥',
            '💣 *Brace yourselves...* 💣',
            '👀 *You can run, but you can’t hide:*',
            '⚔️ *Summoning the entire squad:*',
            '🧨 *Boom. Everyone’s here.*',
            '🚨 *Mass ping activated. No survivors.*',
            '🗣️ *Echoes of chaos incoming:*',
            '👁️ *All eyes on you now:*',
            '🎯 *Target locked. Everyone’s tagged.*',
            '🧟 *Rise, group dwellers!*'
        ];
        const intro = intros[Math.floor(Math.random() * intros.length)];

        const now = new Date().toLocaleString('en-NG', { timeZone: 'Africa/Lagos' });

        let msgText = `${intro}\n\n`;
        msgText += `⚔️ ${participants.length} members summoned:\n\n`;
        participants.forEach(p => {
            const id = p.id.split('@')[0];
            msgText += `👤 @${id}\n`;
        });
        msgText += `\n🕒 Tagged at: ${now}`;
        msgText += `\n💥 You’ve been summoned. Deal with it.`;

        await sock.sendMessage(chatId, {
            text: msgText,
            mentions: participants.map(p => p.id)
        });

        console.log(`[TAGALL] Used by ${senderIdRaw} in ${chatId} at ${now}`);

    } catch (error) {
        console.error('❌ Error in tagAllCommand:', error);
        await sock.sendMessage(chatId, {
            text: `❌ Failed to tag all members.\n\n${error.message || error}`
        }, { quoted: message });
    }
}

module.exports = tagAllCommand;