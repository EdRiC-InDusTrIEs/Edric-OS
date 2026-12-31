// ==================== 🔧 USER CONFIGURATION ====================
const userConfig = {
  ownerNumber: '2347037383885@s.whatsapp.net',
  botName: 'Edric',
  botOwner: 'VoRtExX',
  ownerName: 'VoRtExX 😎',
  commandMode: 'private'   // 'public' or 'private'
};

// ==================== ⚙️ CORE SETTINGS ====================
const settings = {
  ownerNumber: userConfig.ownerNumber,
  botName: userConfig.botName,
  botOwner: userConfig.botOwner,
  ownerName: userConfig.ownerName,
  version: '1.0.0',

  packname: 'Edric OS',
  author: 'Vortexx',
  description: 'Edric Mini - lightweight WhatsApp assistant',

  commandMode: userConfig.commandMode,
  maxStoreMessages: 20,
  storeWriteInterval: 10000,

  waChannel: 'https://whatsapp.com/channel/0029VbAfhCo90x2mMhlHmX2F'
};

module.exports = settings;