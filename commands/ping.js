
async function pingCommand(sock, chatId, message) {
  const start = Date.now();

  try {
    const sent = await sock.sendMessage(
      chatId,
      { text: '⚡ Checking...' },
      { quoted: message }
    );

    const ping = Date.now() - start;

    const result = `
⚡ 𝗣𝗢𝗡𝗚!

${ping} milliseconds.

— E D R I C  O S`.trim();

    await sock.sendMessage(chatId, {
      text: result,
      edit: sent.key
    });

  } catch (err) {
    console.error('[PING]', err?.message || err);

    await sock.sendMessage(chatId, {
      text: '⚠️ Ping failed.'
    }, { quoted: message });
  }
}

module.exports = pingCommand;
