const https = require('https');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const isOwnerOrSudo = require('../lib/isOwner');

const REPO = 'EdRiC-InDusTrIEs/Edric-OS';
const BRANCH = 'main'; // change to 'master' if your branch is master

let lastRun = 0;

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, { headers: { 'User-Agent': 'Edric-OS-Bot' } }, res => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        return download(res.headers.location, dest).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode));
      res.pipe(file);
      res.on('end', () => { file.close(); resolve(); });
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

    const SKIP = new Set(['session', 'data', 'settings.js', 'node_modules', 'temp', 'package-lock.json', '.git']);

    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue;
      const from = path.join(src, entry.name);
      const to = path.join(process.cwd(), entry.name);
      execSync(`rm -rf "${to}" && cp -r "${from}" "${to}"`);
    }

    fs.rmSync(tmpDir, { recursive: true, force: true });

    await sock.sendMessage(chatId, { text: '✅ Files updated!\n\n🔁 Restarting bot...' }, { quoted: msg });
    await new Promise(r => setTimeout(r, 1500));
    process.exit(0);
  } catch (err) {
    await sock.sendMessage(chatId, { text: '❌ Failed: ' + err.message }, { quoted: msg });
  }
}

module.exports = updateZipCommand;