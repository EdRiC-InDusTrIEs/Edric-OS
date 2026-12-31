
const settings = require('../settings');
const os = require('os');
const metrics = require('../lib/metrics');

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  return [
    days ? `${days}d` : null,
    hours ? `${hours}h` : null,
    minutes ? `${minutes}m` : null,
    `${secs}s`
  ].filter(Boolean).join(' ');
}

function neonBar(percent, size = 12) {
  const value = Math.max(0, Math.min(100, percent));
  const filled = Math.round((value / 100) * size);

  return '▰'.repeat(filled) + '▱'.repeat(size - filled);
}

function formatDate(date) {
  if (!date) return 'UNKNOWN';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return 'UNKNOWN';

  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

async function aliveCommand(sock, chatId, message) {
  try {
    const botName = settings.botName || 'Edric';
    const owner = settings.ownerName || settings.botOwner || 'The Boss';
    const version = settings.version || '1.0.0';

    const memory = process.memoryUsage();
    const stats = metrics.getSnapshot();

    const mb = value => (value / 1024 / 1024).toFixed(1);

    const ram = memory.rss / 1024 / 1024;
    const heap = memory.heapUsed / 1024 / 1024;
    const heapTotal = memory.heapTotal / 1024 / 1024;

    // Set this to your actual hosting RAM limit.
    const ramLimit = Number(settings.aliveRamLimitMB) || 200;

    const ramPercent = (ram / ramLimit) * 100;
    const heapPercent = heapTotal
      ? (memory.heapUsed / memory.heapTotal) * 100
      : 0;

    const ramWarning = ramPercent >= 85;
    const heapWarning = heapPercent >= 90;

    const wsState = sock?.ws?.readyState;

    const connection =
      wsState === 1 ? 'CONNECTED' :
      wsState === 0 ? 'CONNECTING' :
      wsState === 2 ? 'CLOSING' :
      wsState === 3 ? 'DISCONNECTED' :
      'UNKNOWN';

    const cpu = stats.cpu === null
      ? 'SAMPLING...'
      : `${stats.cpu.toFixed(1)}%`;

    const eventDelay = `${stats.eventLoop.toFixed(2)} ms`;

    const cpuBar = stats.cpu === null
      ? 'SAMPLING...'
      : neonBar(stats.cpu);

    const eventHealth =
      stats.eventLoop < 50 ? 'NORMAL' :
      stats.eventLoop < 100 ? 'MODERATE' : 'HIGH';

    const ramStatus = ramWarning ? '⚠ HIGH' : '✓ NORMAL';
    const heapStatus = heapWarning ? '⚠ HIGH' : '✓ NORMAL';

    const text = `
╭━━━〔 💜 𝗘𝗱𝗥𝗶𝗖 〕━━━╮
       ⚡ 𝗜𝗦 𝗢𝗡𝗟𝗜𝗡𝗘 ⚡
╰━━━━━━━━━━━━━━━━━━━━╯

       『 𝑵𝑬𝑶𝑵 𝑺𝒀𝑺𝑻𝑬𝑴 𝑷𝑨𝑵𝑬𝑳 』

╭─〔 ◈ 𝗕𝗢𝗧 𝗜𝗡𝗙𝗢 〕
│
│  🤖 𝗡𝗔𝗠𝗘
│  └─ ${botName} Mini
│
│  👑 𝗢𝗪𝗡𝗘𝗥
│  └─ ${owner}
│
│  🔖 𝗩𝗘𝗥𝗦𝗜𝗢𝗡
│  └─ ${version}
│
╰━━━━━━━━━━━━━━━━━━━━

╭─〔 ◈ 𝗦𝗬𝗦𝗧𝗘𝗠 𝗦𝗧𝗔𝗧𝗦 〕
│
│  🟢 𝗦𝗧𝗔𝗧𝗨𝗦
│  └─ ONLINE
│
│  ⏳ 𝗕𝗢𝗧 𝗨𝗣𝗧𝗜𝗠𝗘
│  └─ ${formatUptime(process.uptime())}
│
│  🖥️ 𝗦𝗘𝗥𝗩𝗘𝗥 𝗨𝗣𝗧𝗜𝗠𝗘
│  └─ ${formatUptime(os.uptime())}
│
│  📊 𝗥𝗔𝗠 𝗨𝗦𝗘𝗗
│  └─ ${mb(memory.rss)} / ${ramLimit} MB
│  └─ ${neonBar(ramPercent)} ${ramPercent.toFixed(1)}%
│  └─ ${ramStatus}
│
│  💾 𝗛𝗘𝗔𝗣 𝗨𝗦𝗘𝗗
│  └─ ${mb(memory.heapUsed)} / ${mb(memory.heapTotal)} MB
│  └─ ${neonBar(heapPercent)} ${heapPercent.toFixed(1)}%
│  └─ ${heapStatus}
│
│  🔹 𝗘𝗫𝗧𝗘𝗥𝗡𝗔𝗟
│  └─ ${mb(memory.external)} MB
│
╰━━━━━━━━━━━━━━━━━━━━

╭─〔 ◈ 𝗣𝗘𝗥𝗙𝗢𝗥𝗠𝗔𝗡𝗖𝗘 〕
│
│  ⚡ 𝗖𝗣𝗨 𝗨𝗦𝗔𝗚𝗘
│  └─ ${cpu}
│  └─ ${cpuBar}
│
│  🔄 𝗘𝗩𝗘𝗡𝗧 𝗟𝗢𝗢𝗣
│  └─ ${eventDelay}
│  └─ ${eventHealth}
│
╰━━━━━━━━━━━━━━━━━━━━

╭─〔 ◈ 𝗕𝗢𝗧 𝗔𝗖𝗧𝗜𝗩𝗜𝗧𝗬 〕
│
│  💬 𝗠𝗘𝗦𝗦𝗔𝗚𝗘𝗦
│  └─ ${stats.messages.toLocaleString()}
│
│  ⚙️ 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦
│  └─ ${stats.commands.toLocaleString()}
│
│  ❌ 𝗘𝗥𝗥𝗢𝗥𝗦
│  └─ ${stats.errors.toLocaleString()}
│
│  👥 𝗚𝗥𝗢𝗨𝗣𝗦 𝗦𝗘𝗘𝗡
│  └─ ${stats.groups.toLocaleString()}
│
╰━━━━━━━━━━━━━━━━━━━━

╭─〔 ◈ 𝗖𝗢𝗡𝗡𝗘𝗖𝗧𝗜𝗢𝗡 〕
│
│  📡 𝗪𝗛𝗔𝗧𝗦𝗔𝗣𝗣
│  └─ ${connection}
│
│  🔁 𝗥𝗘𝗦𝗧𝗔𝗥𝗧 𝗖𝗢𝗨𝗡𝗧
│  └─ ${stats.restarts}
│
│  🕒 𝗟𝗔𝗦𝗧 𝗥𝗘𝗦𝗧𝗔𝗥𝗧
│  └─ ${formatDate(stats.lastRestart)}
│
╰━━━━━━━━━━━━━━━━━━━━

╭─〔 ◈ 𝗛𝗢𝗦𝗧 𝗜𝗡𝗙𝗢 〕
│
│  ⚙️ 𝗡𝗢𝗗𝗘
│  └─ ${process.version}
│
│  🖥️ 𝗣𝗟𝗔𝗧𝗙𝗢𝗥𝗠
│  └─ ${process.platform}
│
│  📟 𝗣𝗥𝗢𝗖𝗘𝗦𝗦 𝗜𝗗
│  └─ ${process.pid}
│
│  🏗️ 𝗔𝗥𝗖𝗛𝗜𝗧𝗘𝗖𝗧𝗨𝗥𝗘
│  └─ ${process.arch}
│
╰━━━━━━━━━━━━━━━━━━━━

    ✧ 𝑨𝑳𝑾𝑨𝒀𝑺 𝑨𝑪𝑻𝑰𝑽𝑬 • 𝑨𝑳𝑾𝑨𝒀𝑺 𝑹𝑬𝑨𝑫𝒀 ✧
          ♛ 𝑷𝑶𝑾𝑬𝑹𝑬𝑫 𝑩𝒀 ${botName} ♛
`.trim();

    await sock.sendMessage(
      chatId,
      { text },
      { quoted: message }
    );

  } catch (err) {
    console.error('[ALIVE]', err?.message || err);

    metrics.recordError();

    await sock.sendMessage(chatId, {
      text: '💜 𝑬𝒅𝑹𝒊𝑪 𝑶𝑺\n\n❌ Unable to retrieve system status.'
    }, { quoted: message });
  }
}

module.exports = aliveCommand;
