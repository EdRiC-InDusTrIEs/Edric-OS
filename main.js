// 🧹 Temp redirect (kept from original — it's good)
const fs = require('fs');
const path = require('path');

const customTemp = path.join(process.cwd(), 'temp');
if (!fs.existsSync(customTemp)) fs.mkdirSync(customTemp, { recursive: true });
process.env.TMPDIR = customTemp;
process.env.TEMP = customTemp;
process.env.TMP = customTemp;

setInterval(() => {
    fs.readdir(customTemp, (err, files) => {
        if (err) return;
        for (const file of files) {
            const filePath = path.join(customTemp, file);
            fs.stat(filePath, (err, stats) => {
                if (!err && Date.now() - stats.mtimeMs > 3 * 60 * 60 * 1000) {
                    fs.unlink(filePath, () => { });
                }
            });
        }
    });
    console.log('🧹 Temp folder auto-cleaned');
}, 3 * 60 * 60 * 1000);

const settings = require('./settings');
const { isSudo } = require('./lib/index');
const isOwnerOrSudo = require('./lib/isOwner');
const isAdmin = require('./lib/isAdmin');

// ---- Commands ----
const aboutCommand       = require('./commands/about');
const aliveCommand       = require('./commands/alive');
const pingCommand        = require('./commands/ping');
const helpCommand        = require('./commands/help');
const getjidCommand      = require('./commands/getjid');
const tagAllCommand      = require('./commands/tagall');
const tagCommand         = require('./commands/tag');
const { promoteCommand } = require('./commands/promote');
const { demoteCommand }  = require('./commands/demote');
const groupInfoCommand   = require('./commands/groupinfo');
const groupstatusCommand = require('./commands/groupstatus');
const viewOnceCommand    = require('./commands/viewonce');
const vv2Command         = require('./commands/vv2');
const savestatusCommand  = require('./commands/savestatus');
const { autoStatusCommand, autoStatusReactCommand, handleStatusUpdate } = require('./commands/autostatus');
const { autoSave: savestatusAutoSave } = savestatusCommand;

// ---- NEW: update command ----
const updateZipCommand   = require('./commands/updatezip');

// ---- globals ----
global.packname = settings.packname;
global.author = settings.author;
global.channelLink = "https://whatsapp.com/channel/0029VbAfhCo90x2mMhlHmX2F";

const channelInfo = {
    contextInfo: {
        forwardingScore: 1,
        isForwarded: true,
        forwardedNewsletterMessageInfo: {
            newsletterJid: '120363400772273632@newsletter',
            newsletterName: 'Edric OS',
            serverMessageId: -1
        }
    }
};

async function handleMessages(sock, messageUpdate) {
    let chatId;
    try {
        const { messages, type } = messageUpdate;
        if (type !== 'notify') return;

        const message = messages[0];
        if (!message?.message) return;

        chatId = message.key.remoteJid;
        const senderId = message.key.participant || message.key.remoteJid;
        const isGroup = chatId.endsWith('@g.us');
        const senderIsSudo = await isSudo(senderId);
        const senderIsOwnerOrSudo = await isOwnerOrSudo(senderId, sock, chatId);

        const userMessage = (
            message.message?.conversation?.trim() ||
            message.message?.extendedTextMessage?.text?.trim() ||
            message.message?.imageMessage?.caption?.trim() ||
            message.message?.videoMessage?.caption?.trim() ||
            ''
        ).toLowerCase().replace(/\.\s+/g, '.').trim();

        const rawText = message.message?.conversation?.trim() ||
            message.message?.extendedTextMessage?.text?.trim() ||
            message.message?.imageMessage?.caption?.trim() ||
            message.message?.videoMessage?.caption?.trim() ||
            '';

        if (!userMessage.startsWith('.')) return;

        console.log(`📝 ${isGroup ? 'group' : 'private'}: ${userMessage}`);

        // Read mode from settings.js
        const isPublic = (settings.commandMode || 'public') === 'public';

        const isOwnerOrSudoCheck = message.key.fromMe || senderIsOwnerOrSudo;
        if (!isPublic && !isOwnerOrSudoCheck) return;

        // admin-gated commands
        const adminCommands = ['.promote', '.demote', '.tagall', '.groupstatus', '.togstatus', '.swgc', '.gstatus', '.gs'];
        const isAdminCommand = adminCommands.some(c => userMessage.startsWith(c));
        let isSenderAdmin = false, isBotAdmin = false;

        if (isGroup && isAdminCommand) {
            const st = await isAdmin(sock, chatId, senderId);
            isSenderAdmin = st.isSenderAdmin;
            isBotAdmin    = st.isBotAdmin;
            if (!isBotAdmin) {
                await sock.sendMessage(chatId, { text: 'Please make the bot an admin to use admin commands.', ...channelInfo }, { quoted: message });
                return;
            }
            if ((userMessage.startsWith('.promote') || userMessage.startsWith('.demote'))
                && !isSenderAdmin && !message.key.fromMe) {
                await sock.sendMessage(chatId, { text: 'Sorry, only group admins can use this command.', ...channelInfo }, { quoted: message });
                return;
            }
        }

        let commandExecuted = false;
        switch (true) {
            case userMessage === '.about':
                await aboutCommand(sock, chatId, message); commandExecuted = true; break;
            case userMessage === '.alive':
                await aliveCommand(sock, chatId, message); commandExecuted = true; break;
            case userMessage === '.ping':
                await pingCommand(sock, chatId, message); commandExecuted = true; break;
            case userMessage === '.help' || userMessage === '.menu' || userMessage === '.bot' || userMessage === '.list':
                await helpCommand(sock, chatId, message, global.channelLink); commandExecuted = true; break;
            case userMessage === '.getjid':
                await getjidCommand(sock, chatId, message); commandExecuted = true; break;
            case userMessage === '.tagall':
                await tagAllCommand(sock, chatId, senderId, message); commandExecuted = true; break;
            case userMessage.startsWith('.tag'):
                await tagCommand(sock, chatId, senderId, rawText.slice(4).trim(),
                    message.message?.extendedTextMessage?.contextInfo?.quotedMessage || null, message);
                commandExecuted = true; break;
            case userMessage.startsWith('.promote'):
                await promoteCommand(sock, chatId, message.message.extendedTextMessage?.contextInfo?.mentionedJid || [], message);
                commandExecuted = true; break;
            case userMessage.startsWith('.demote'):
                await demoteCommand(sock, chatId, message.message.extendedTextMessage?.contextInfo?.mentionedJid || [], message);
                commandExecuted = true; break;
            case userMessage === '.groupinfo' || userMessage === '.infogp' || userMessage === '.infogrupo':
                if (!isGroup) { await sock.sendMessage(chatId, { text: 'This command can only be used in groups!', ...channelInfo }, { quoted: message }); return; }
                await groupInfoCommand(sock, chatId, message); commandExecuted = true; break;
            case userMessage.startsWith('.groupstatus') || userMessage.startsWith('.togstatus') || userMessage.startsWith('.swgc') || userMessage.startsWith('.gstatus') || userMessage === '.gs' || userMessage.startsWith('.gs '):
                await groupstatusCommand(sock, chatId, message, senderId); commandExecuted = true; break;
            case userMessage === '.vv':
                await viewOnceCommand(sock, chatId, message); commandExecuted = true; break;
            case userMessage === '.vv2':
                await vv2Command(sock, chatId, message, senderId); commandExecuted = true; break;
            case userMessage.startsWith('.savestatus') || userMessage.startsWith('.savesm') || userMessage.startsWith('.savest'):
                await savestatusCommand(sock, chatId, message, senderId); commandExecuted = true; break;
            case userMessage.startsWith('.autostatusreact'):
                await autoStatusReactCommand(sock, chatId, message, userMessage.split(' ').slice(1)); commandExecuted = true; break;
            case userMessage.startsWith('.autostatus'):
                await autoStatusCommand(sock, chatId, message, userMessage.split(' ').slice(1)); commandExecuted = true; break;

            // ✅ NEW: update from GitHub zip
            case userMessage === '.updatezip':
                await updateZipCommand(sock, chatId, message); commandExecuted = true; break;

            default:
                break;
        }
        void commandExecuted;
    } catch (error) {
        console.error('❌ Error in message handler:', error.message);
    }
}

async function handleGroupParticipantUpdate(sock, update) {
    return;
}

module.exports = {
    handleMessages,
    handleGroupParticipantUpdate,
    handleStatus: async (sock, status) => {
        await handleStatusUpdate(sock, status);
        try {
            const msg = status.messages?.[0];
            if (msg?.message && msg.key?.remoteJid === 'status@broadcast') {
                await savestatusAutoSave(sock, msg);
            }
        } catch (e) {
            console.error('[savestatus] hook:', e?.message || e);
        }
    }
};