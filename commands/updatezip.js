const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const isOwnerOrSudo = require('../lib/isOwner');

const REPO = 'EdRiC-InDusTrIEs/Edric-OS';
const BRANCH = 'main'; // change to 'master' if needed

let lastRun = 0;

function download(url, dest, visited = new Set()) {
  return new Promise((resolve, reject) => {
    if (visited.has(url) || visited.size > 5) return reject(new Error('Too many redirects'));
    visited.add(url);
    https.get(url, { headers: { 'User-Agent': 'Edric-OS-Bot' } }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode)) {
        const loc = res.headers.location;
        res.resume();
        return download(new URL(loc, url).toString(), dest, visited).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode));
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
      file.on('error', reject);
    }).on('error', reject);
  });
}

async function updateZipCommand(sock, chatId, msg) {
  const senderId = msg.key.participant || msg.key.remoteJid;
  const isOwner = msg.key.fromMe || (await isOwnerOrSudo(senderId, sock, chatId));
  if (!isOwner) return sock.sendMessage(chatId, { text: '❌ Owner only.' }, { quoted: msg });
  if (Date.now() - lastRun < 120000) return sock.sendMessage(chatId, { text: '⏱️ Wait 2 minutes.' }, { quoted: msg });
  lastRun = Date.now();

  const tmpDir = path.join(process.cwd(), 'temp', 'upd');
  const zipPath = path.join(tmpDir, 'main.zip');
  const extractDir = path.join(tmpDir, 'extract');

  await sock.sendMessage(chatId, { text: '📥 Downloading latest zip from GitHub...' }, { quoted: msg });

  try {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    fs.mkdirSync(tmpDir, { recursive: true });

    await download(`https://github.com/${REPO}/archive/refs/heads/${BRANCH}.zip`, zipPath);
    execSync(`unzip -q "${zipPath}" -d "${extractDir}"`, { timeout: 60000 });

    const top = fs.readdirSync(extractDir, { withFileTypes: true }).find(e => e.isDirectory());
    if (!top) throw new Error('No folder in zip');
    const src = path.join(extractDir, top.name);

    // Preserve ownerNumber + botOwner from current settings
    let preservedOwner = null, preservedBotOwner = null;
    try {
      const cur = require('../settings');
      preservedOwner = cur?.ownerNumber ? String(cur.ownerNumber) : null;
      preservedBotOwner = cur?.botOwner ? String(cur.botOwner) : null;
    } catch {}

    const SKIP = new Set(['session', 'data', 'settings.js', 'node_modules', 'temp', 'package-lock.json', '.git']);

    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue;
      const from = path.join(src, entry.name);
      const to = path.join(process.cwd(), entry.name);
      execSync(`rm -rf "${to}" && cp -r "${from}" "${to}"`);
    }

    // Re-apply preserved owner values into settings.js
    if (preservedOwner) {
      try {
        const settingsPath = path.join(process.cwd(), 'settings.js');
        if (fs.existsSync(settingsPath)) {
          let text = fs.readFileSync(settingsPath, 'utf8');
          text = text.replace(/ownerNumber:\s*['"][^'"]*['"]/, `ownerNumber: '${preservedOwner}'`);
          if (preservedBotOwner) {
            text = text.replace(/botOwner:\s*['"][^'"]*['"]/, `botOwner: '${preservedBotOwner}'`);
          }
          fs.writeFileSync(settingsPath, text);
        }
      } catch (e) {
        console.log('[updatezip] settings restore:', e.message);
      }
    }

    fs.rmSync(tmpDir, { recursive: true, force: true });

    await sock.sendMessage(chatId, { text: '✅ Files updated!\n\n🔁 Restarting bot...' }, { quoted: msg });
    await new Promise(r => setTimeout(r, 1500));
    process.exit(0);
  } catch (err) {
    await sock.sendMessage(chatId, {
      text: `❌ Update failed: ${err.message}\n\n📥 Manual update:\nhttps://github.com/${REPO}`
    }, { quoted: msg });
  }
}

module.exports = updateZipCommand;
