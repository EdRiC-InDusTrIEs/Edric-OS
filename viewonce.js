const { unwrapViewOnce, logNoKey, NO_KEY_TEXT, getViewOnceMedia } = require('../lib/viewOnce');
const settings = require('../settings');

function getQuotedContext(message) {
    const m = message.message;
    return m?.extendedTextMessage?.contextInfo
        || m?.imageMessage?.contextInfo
        || m?.videoMessage?.contextInfo
        || m?.buttonsResponseMessage?.contextInfo
        || m?.listResponseMessage?.contextInfo;
}

function isViewOnce(q) {
    return !!(q.viewOnceMessageV2 || q.viewOnceMessageV2Extension || q.viewOnceMessage || q.viewOnce
        || q.imageMessage?.viewOnce || q.videoMessage?.viewOnce || q.audioMessage?.viewOnce
        || q.documentMessage?.viewOnce);
}

function buildTagText() {
    const owner = settings?.ownerName || 'The Boss';
    return `\n\n🔖 Unlocked by Edric — Respect ${owner} 👑`;
}

function toPayload({ buffer, mtype, caption }) {
    const tagText = buildTagText();
    const captionWithTag = `${caption || '🔓 View-once unlocked'}${tagText}`;

    if (/video/.test(mtype)) {
        return { video: buffer, caption: captionWithTag, mimetype: 'video/mp4', fileName: 'viewonce.mp4' };
    }
    if (/image/.test(mtype)) {
        return { image: buffer, caption: captionWithTag, fileName: 'viewonce.jpg' };
    }
    if (/document/.test(mtype)) {
        return { document: buffer, caption: captionWithTag, fileName: 'viewonce_file' };
    }
    return { audio: buffer, ptt: true, mimetype: 'audio/ogg; codecs=opus', fileName: 'viewonce_audio.mp3' };
}

async function resolveViewOnce(sock, chatId, message, cmd) {
    const fail = (text) => sock.sendMessage(chatId, { text }, { quoted: message }).then(() => null);
    const ctx = getQuotedContext(message);

    if (!ctx?.quotedMessage || !ctx?.stanzaId) {
        return fail(cmd === 'vv2'
            ? '🗑️ Reply to a *view-once* message.\nIt will be sent to your DM.'
            : '🗑️ Reply to a *view-once* message to reveal it.');
    }

    if (!isViewOnce(ctx.quotedMessage)) {
        return fail('❌ That’s not a view-once image, video, audio, or document 😏.');
    }

    const { actualMsg, mtype } = unwrapViewOnce(ctx.quotedMessage);
    if (!mtype || !actualMsg?.[mtype]) {
        return fail('❌ Unsupported view-once message type.');
    }

    const got = await getViewOnceMedia(ctx, actualMsg, mtype);
    if (!got) {
        logNoKey(cmd, message, ctx, actualMsg[mtype]);
        return fail(NO_KEY_TEXT.replace('.vv', '.' + cmd));
    }
    return got;
}

async function viewonceCommand(sock, chatId, message) {
    try {
        const got = await resolveViewOnce(sock, chatId, message, 'vv');
        if (got) await sock.sendMessage(chatId, toPayload(got), { quoted: message });
    } catch (error) {
        console.error('[vv]', error?.message || error);
        await sock.sendMessage(chatId, {
            text: '⚠️ Failed to unlock view-once media: ' + (error.message || 'Unknown error')
        }, { quoted: message });
    }
}

module.exports = viewonceCommand;
module.exports.resolveViewOnce = resolveViewOnce;
module.exports.toPayload = toPayload;