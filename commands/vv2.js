const { resolveViewOnce, toPayload } = require('./viewonce');
const settings = require('../settings');

// Always resolve to the owner's DM (from settings.ownerNumber)
function ownerDmJid() {
  const raw = String(settings.ownerNumber || '').replace(/[^0-9]/g, '');
  return raw ? `${raw}@s.whatsapp.net` : null;
}

async function vv2Command(sock, chatId, message, senderId) {
  const owner = settings?.ownerName || 'The Boss';
  const dest = ownerDmJid();

  try {
    if (!dest) {
      return sock.sendMessage(chatId, {
        text: '❌ ownerNumber is not set in settings.js!'
      }, { quoted: message });
    }

    // Resolve the quoted view-once media
    const got = await resolveViewOnceSilent(sock, chatId, message);
    if (!got) {
      // Failure notice goes to DM only, not the group
      try {
        await sock.sendMessage(dest, {
          text: '❌ Could not unlock that view-once. Either it was sent from WhatsApp Web/Desktop, or it was already opened.'
        });
      } catch {}
      return;
    }

    // Send media to owner DM ONLY
    await sock.sendMessage(dest, toPayload(got));
    // No message in group — completely silent
  } catch (error) {
    console.error('[vv2]', error?.message || error);
    try {
      await sock.sendMessage(dest, {
        text: `❌ Error processing view-once: ${error.message || 'Unknown error'}`
      });
    } catch {}
  }
}

// Silent wrapper around resolveViewOnce — no chat messages sent on failure
async function resolveViewOnceSilent(sock, chatId, message) {
  const m = message.message;
  const ctx = m?.extendedTextMessage?.contextInfo
    || m?.imageMessage?.contextInfo
    || m?.videoMessage?.contextInfo
    || m?.buttonsResponseMessage?.contextInfo
    || m?.listResponseMessage?.contextInfo;

  if (!ctx?.quotedMessage || !ctx?.stanzaId) return null;

  const q = ctx.quotedMessage;
  const isVO = !!(q.viewOnceMessageV2 || q.viewOnceMessageV2Extension || q.viewOnceMessage || q.viewOnce
    || q.imageMessage?.viewOnce || q.videoMessage?.viewOnce || q.audioMessage?.viewOnce
    || q.documentMessage?.viewOnce);
  if (!isVO) return null;

  const { unwrapViewOnce, getViewOnceMedia } = require('../lib/viewOnce');
  const { actualMsg, mtype } = unwrapViewOnce(q);
  if (!mtype || !actualMsg?.[mtype]) return null;

  const got = await getViewOnceMedia(ctx, actualMsg, mtype);
  if (!got) return null;

  return got;
}

module.exports = vv2Command;