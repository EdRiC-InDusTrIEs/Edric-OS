const chalk = require('chalk');
const settings = require('./settings.js');

// ==== Validation ====
if (!settings.ownerNumber) {
    console.error(chalk.red('❌ ERROR: ownerNumber not set in settings.js!'));
    process.exit(1);
}

// ==== Bot Identity ====
global.BOT_NAME = settings.botName;
global.OWNER_NAME = settings.botOwner;

// Handle ownerNumber with or without @s.whatsapp.net
global.OWNER_JID = settings.ownerNumber.includes('@s.whatsapp.net')
    ? settings.ownerNumber
    : `${settings.ownerNumber}@s.whatsapp.net`;

// ==== Bot Settings ====
global.PUBLIC_MODE = settings.commandMode === 'public';
global.START_TIME = Date.now();

// ==== Console Output ====
console.log(chalk.green('\n✅ Edric Mini Config Loaded'));
console.log(chalk.cyan(`🧬 Version: ${settings.version}`));
console.log(chalk.magenta(`🛡️ Mode: ${settings.commandMode.toUpperCase()}`));

module.exports = {
    BOT_NAME: global.BOT_NAME,
    OWNER_NAME: global.OWNER_NAME,
    OWNER_JID: global.OWNER_JID,
    PUBLIC_MODE: global.PUBLIC_MODE
};