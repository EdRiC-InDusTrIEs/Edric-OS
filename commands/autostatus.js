const fs = require('fs');
const path = require('path');
const isOwnerOrSudo = require('../lib/isOwner');

const configPath = path.join(__dirname, '../data/autoStatus.json');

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

const defaultConfig = {
  enabled: false,
  reactOn: false,
  emoji: '💚'
};

// React to ~40% of statuses (looks human, lowers ban risk)
const REACT_CHANCE = 0.4;

const EMOJI_PALETTE = [
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔',
  '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃',
  '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😙', '😚',
  '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥳',
  '🥺', '😢', '😭', '😤', '😠', '😡', '🤯', '😳', '🥵', '🥶',
  '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥',
  '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '👏', '🙌', '🤝',
  '🙏', '💪', '👊', '✊', '👋', '✨', '⭐', '🌟', '💫', '⚡',
  '🔥', '💥', '💯', '🎉', '🎊', '🎁', '🏆', '🥇', '👑', '💎'
];

function readConfig() {
  if (!fs.existsSync(configPath)) {
    fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2));
  }
  try {
    const data = JSON.parse(fs.readFileSync(configPath));
    return {
      enabled: !!data.enabled,
      reactOn: !!data.reactOn,
      emoji: data.emoji || '💚'
    };
  } catch {
    return { ...defaultConfig };
  }
}

function writeConfig(config) {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

// ==================== .autostatus ====================
async function autoStatusCommand(sock, chatId, msg, args) {
  try {
    const senderId = msg.key.participant || msg.key.remoteJid;
    const isOwner = await isOwnerOrSudo(senderId, sock, chatId);

    if (!msg.key.fromMe && !isOwner) {
      return await sock.sendMessage(chatId, {
        text: '❌ This command can only be used by the owner or sudo!',
        ...channelInfo
      }, { quoted: msg });
    }

    const config = readConfig();

    if (!args || args.length === 0) {
      const status = config.enabled ? '✅ Enabled' : '❌ Disabled';
      const reactStatus = config.reactOn ? '✅ Enabled' : '❌ Disabled';
      await sock.sendMessage(chatId, {
        text: `🔄 *Auto Status Settings*\n\n` +
              `📱 Auto Status View: ${status} (100%)\n` +
              `💫 Status Reactions: ${reactStatus} (~40% random)\n` +
              `🧠 Emoji: ${config.emoji}\n\n` +
              `🛠️ Commands:\n` +
              `.autostatus on/off — Enable/disable auto status view\n` +
              `.autostatus react on/off — Enable/disable status reactions\n` +
              `.autostatus emoji ❤️ — Set reaction emoji\n` +
              `.autostatusreact 💚 — Quick setup (view + react + emoji in one)`,
        ...channelInfo
      }, { quoted: msg });
      return;
    }

    const command = args[0].toLowerCase();

    if (command === 'on' || command === 'off') {
      config.enabled = command === 'on';
      writeConfig(config);
      await sock.sendMessage(chatId, {
        text: `📱 Auto status view is now ${config.enabled ? '✅ Enabled' : '❌ Disabled'}!`,
        ...channelInfo
      }, { quoted: msg });
    } else if (command === 'react') {
      const toggle = args[1]?.toLowerCase();
      if (!toggle || !['on', 'off'].includes(toggle)) {
        return await sock.sendMessage(chatId, {
          text: '❌ Specify on/off for reactions!\nUse: .autostatus react on/off',
          ...channelInfo
        }, { quoted: msg });
      }
      config.reactOn = toggle === 'on';
      writeConfig(config);
      await sock.sendMessage(chatId, {
        text: `💫 Status reactions are now ${config.reactOn ? '✅ Enabled (~40% random)' : '❌ Disabled'}!`,
        ...channelInfo
      }, { quoted: msg });
    } else if (command === 'emoji') {
      const emoji = args[1];
      if (!emoji || emoji.length > 8) {
        return await sock.sendMessage(chatId, {
          text: '❌ Provide a valid emoji. Example: .autostatus emoji ❤️',
          ...channelInfo
        }, { quoted: msg });
      }
      config.emoji = emoji;
      writeConfig(config);
      await sock.sendMessage(chatId, {
        text: `✅ Reaction emoji updated to ${emoji}`,
        ...channelInfo
      }, { quoted: msg });
    } else {
      await sock.sendMessage(chatId, {
        text: '❌ Invalid command!\nUse .autostatus on/off, .autostatus react on/off, or .autostatus emoji ❤️',
        ...channelInfo
      }, { quoted: msg });
    }

  } catch (error) {
    console.error('❌ Error in autostatus command:', error.message);
    await sock.sendMessage(chatId, {
      text: `❌ Error: ${error.message}`,
      ...channelInfo
    }, { quoted: msg });
  }
}

// ==================== .autostatusreact ====================
async function autoStatusReactCommand(sock, chatId, msg, args) {
  try {
    const senderId = msg.key.participant || msg.key.remoteJid;
    const isOwner = await isOwnerOrSudo(senderId, sock, chatId);

    if (!msg.key.fromMe && !isOwner) {
      return await sock.sendMessage(chatId, {
        text: '❌ This command can only be used by the owner or sudo!',
        ...channelInfo
      }, { quoted: msg });
    }

    const config = readConfig();
    const emoji = args && args[0] ? args[0].trim() : null;

    if (!emoji) {
      const rows = [];
      for (let i = 0; i < EMOJI_PALETTE.length; i += 10) {
        rows.push(EMOJI_PALETTE.slice(i, i + 10).join(' '));
      }
      const currentStatus = config.reactOn ? '✅ ON' : '❌ OFF';

      const paletteText = rows.join('\n');
      await sock.sendMessage(chatId, {
        text: `💫 *Auto Status React*\n\n` +
              `Current: *${currentStatus}* (emoji: ${config.emoji})\n\n` +
              `*Pick an emoji below and reply with:*\n` +
              `\`.autostatusreact <emoji>\`\n\n` +
              `*Suggested emojis:*\n${paletteText}\n\n` +
              `Example: \`.autostatusreact 💚\``,
        ...channelInfo
      }, { quoted: msg });
      return;
    }

    config.emoji = emoji;
    config.reactOn = true;
    config.enabled = true;
    writeConfig(config);

    await sock.sendMessage(chatId, {
      text: `✅ *Auto Status React enabled!*\n\n` +
            `🧠 Emoji: ${emoji}\n` +
            `📱 Auto-view: *ON* (100%)\n` +
            `💫 Reactions: *ON* (~40% random — human-like)\n\n` +
            `_Every new status will be viewed. ~40% will be reacted with ${emoji}._`,
      ...channelInfo
    }, { quoted: msg });

  } catch (error) {
    console.error('❌ Error in autostatusreact command:', error.message);
    await sock.sendMessage(chatId, {
      text: `❌ Error: ${error.message}`,
      ...channelInfo
    }, { quoted: msg });
  }
}

function isAutoStatusEnabled() {
  return readConfig().enabled;
}

function isStatusReactionEnabled() {
  return readConfig().reactOn;
}

async function reactToStatus(sock, statusKey) {
  if (!isStatusReactionEnabled()) return;

  const config = readConfig();
  const emoji = config.emoji || '💚';

  try {
    await sock.relayMessage(
      'status@broadcast',
      {
        reactionMessage: {
          key: {
            remoteJid: 'status@broadcast',
            id: statusKey.id,
            participant: statusKey.participant || statusKey.remoteJid,
            fromMe: false
          },
          text: emoji,
          senderTimestampMs: Date.now()
        }
      },
      {
        messageId: statusKey.id,
        statusJidList: [statusKey.remoteJid, statusKey.participant || statusKey.remoteJid]
      }
    );
  } catch (err) {
    console.error('❌ Error reacting to status:', err.message);
  }
}

// ==================== OPTION A: VIEW 100% / REACT 40% ====================
async function handleStatusUpdate(sock, status) {
  if (!isAutoStatusEnabled()) return;

  // Random 5–15 second delay before acting (human-like)
  const delayMs = 5000 + Math.floor(Math.random() * 10000);
  await new Promise(res => setTimeout(res, delayMs));

  const keys = [];
  if (status.messages?.length) keys.push(status.messages[0].key);
  if (status.key?.remoteJid === 'status@broadcast') keys.push(status.key);
  if (status.reaction?.key?.remoteJid === 'status@broadcast') keys.push(status.reaction.key);

  for (const key of keys) {
    // 1. Always view (100%)
    try {
      await sock.readMessages([key]);
    } catch (err) {
      if (err.message?.includes('rate-overlimit')) {
        const retryDelay = 3000 + Math.floor(Math.random() * 3000);
        console.log(`⏳ Rate-limited on view, waiting ${retryDelay}ms...`);
        await new Promise(res => setTimeout(res, retryDelay));
        try {
          await sock.readMessages([key]);
        } catch (e2) {
          console.error('❌ View retry failed:', e2.message);
        }
      } else {
        console.error('❌ Error reading status:', err.message);
      }
    }

    // 2. React only ~40% of the time (random human-like)
    if (Math.random() < REACT_CHANCE) {
      try {
        await reactToStatus(sock, key);
      } catch (err) {
        if (err.message?.includes('rate-overlimit')) {
          const retryDelay = 3000 + Math.floor(Math.random() * 3000);
          await new Promise(res => setTimeout(res, retryDelay));
          try { await reactToStatus(sock, key); } catch (e2) {}
        }
      }
    } else {
      console.log('🤫 Viewed only (skipped reaction this time)');
    }
  }
}

module.exports = {
  autoStatusCommand,
  autoStatusReactCommand,
  handleStatusUpdate
};