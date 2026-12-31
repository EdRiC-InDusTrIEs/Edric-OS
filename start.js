const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const cwd = process.cwd();
const hasGit = fs.existsSync(path.join(cwd, '.git'));

if (hasGit) {
  console.log('🔄 Checking for updates from GitHub...');
  try {
    execSync('git pull origin main --quiet', { cwd, stdio: 'pipe', timeout: 60000 });
    console.log('✅ Code up to date');
  } catch (err) {
    console.log('⚠️ git pull failed (continuing):', err.message.split('\n')[0]);
  }
} else {
  console.log('ℹ️ No .git folder — skipping auto-pull (zip deployment)');
}

console.log('🚀 Starting Edric Mini...');
require('./index.js');