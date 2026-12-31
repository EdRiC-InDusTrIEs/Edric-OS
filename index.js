// ============================================
//  EDRIC OS — index.js (auto-update wrapper)
// ============================================
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const https = require('https');

const REPO = 'EdRiC-InDusTrIEs/Edric-OS';
const BRANCH = 'main'; // change to 'master' if your branch is master
const cwd = process.cwd();

function dlFile(url, dest, redirects = 0) {
  return new Promise((resolve, reject) => {
    if (redirects > 10) return reject(new Error('Too many redirects'));
    https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Edric-Updater/1.0)',
        'Accept': 'application/zip, application/octet-stream, */*'
      }
    }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        const next = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).toString();
        return dlFile(next, dest, redirects + 1).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('HTTP ' + res.statusCode));
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => file.close(resolve));
      file.on('error', reject);
    }).on('error', reject);
  });
}

async function autoUpdate() {
  try {
    if (fs.existsSync(path.join(cwd, '.git'))) {
      console.log('🔄 Git repo — pulling latest...');
      try {
        execSync(`git pull origin ${BRANCH} --quiet`, { cwd, stdio: 'pipe', timeout: 60000 });
        console.log('✅ Git pull done');
      } catch (e) {
        console.log('⚠️ git pull failed (continuing):', e.message.split('\n')[0]);
      }
      return;
    }

    console.log('📥 Downloading latest zip from GitHub...');
    const tmpDir = path.join(cwd, 'temp', 'bootupd');
    const zipPath = path.join(tmpDir, 'main.zip');
    const extractDir = path.join(tmpDir, 'extract');

    fs.rmSync(tmpDir, { recursive: true, force: true });
    fs.mkdirSync(tmpDir, { recursive: true });

    await dlFile(`https://github.com/${REPO}/archive/refs/heads/${BRANCH}.zip`, zipPath);
    const sz = fs.statSync(zipPath).size;
    if (sz < 10 * 1024) throw new Error('zip too small (' + sz + 'b)');

    execSync(`unzip -q "${zipPath}" -d "${extractDir}"`, { timeout: 60000 });
    const top = fs.readdirSync(extractDir, { withFileTypes: true }).find(e => e.isDirectory());
    if (!top) throw new Error('no folder in zip');
    const src = path.join(extractDir, top.name);

    let preservedOwner = null, preservedBotOwner = null;
    try {
      const cur = require('./settings');
      preservedOwner = cur?.ownerNumber ? String(cur.ownerNumber) : null;
      preservedBotOwner = cur?.botOwner ? String(cur.botOwner) : null;
    } catch {}

    const SKIP = new Set(['session', 'data', 'settings.js', 'node_modules', 'temp', 'package-lock.json', '.git']);

    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue;
      const from = path.join(src, entry.name);
      const to = path.join(cwd, entry.name);
      execSync(`rm -rf "${to}" && cp -r "${from}" "${to}"`);
    }

    if (preservedOwner) {
      try {
        const settingsPath = path.join(cwd, 'settings.js');
        if (fs.existsSync(settingsPath)) {
          let text = fs.readFileSync(settingsPath, 'utf8');
          text = text.replace(/ownerNumber:\s*['"][^'"]*['"]/, `ownerNumber: '${preservedOwner}'`);
          if (preservedBotOwner) text = text.replace(/botOwner:\s*['"][^'"]*['"]/, `botOwner: '${preservedBotOwner}'`);
          fs.writeFileSync(settingsPath, text);
        }
      } catch (e) {
        console.log('[update] settings restore:', e.message);
      }
    }

    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log('✅ Zip update applied');
  } catch (e) {
    console.log('⚠️ Auto-update skipped (continuing):', e.message);
    try { fs.rmSync(path.join(cwd, 'temp', 'bootupd'), { recursive: true, force: true }); } catch {}
  }
}

(async () => {
  console.log('🚀 Edric OS booting...');
  await autoUpdate();
  require('./bot.js');
})();
