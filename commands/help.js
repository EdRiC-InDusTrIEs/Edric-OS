const fs = require('fs');
const path = require('path');
const settings = require('../settings');

const botStartTime = Date.now();

// Bold font converter
const toBold = (str) => {
  const map = {
    A:'𝗔',B:'𝗕',C:'𝗖',D:'𝗗',E:'𝗘',F:'𝗙',G:'𝗚',H:'𝗛',I:'𝗜',J:'𝗝',
    K:'𝗞',L:'𝗟',M:'𝗠',N:'𝗡',O:'𝗢',P:'𝗣',Q:'𝗤',R:'𝗥',S:'𝗦',
    T:'𝗧',U:'𝗨',V:'𝗩',W:'𝗪',X:'𝗫',Y:'𝗬',Z:'𝗭',
    a:'𝗮',b:'𝗯',c:'𝗰',d:'𝗱',e:'𝗲',f:'𝗳',g:'𝗴',h:'𝗵',i:'𝗶',j:'𝗷',
    k:'𝗸',l:'𝗹',m:'𝗺',n:'𝗻',o:'𝗼',p:'𝗽',q:'𝗾',r:'𝗿',s:'𝘀',
    t:'𝘁',u:'𝘂',v:'𝘃',w:'𝘄',x:'𝘅',y:'𝘆',z:'𝘇',
    0:'𝟬',1:'𝟭',2:'𝟮',3:'𝟯',4:'𝟰',5:'𝟱',6:'𝟲',7:'𝟳',8:'𝟴',9:'𝟵'
  };

  return String(str).split('').map(c => map[c] || c).join('');
};

// Time-based greeting
function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) return 'Good morning ☀️';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Still awake tonight? 🌙';
}

// Rotating quotes
const quotes = [
  'Silent moves. Powerful results.',
  'Stay focused. Keep building.',
  'Excellence is never accidental.',
  'Small steps. Greater achievements.',
  'Built to serve. Designed to perform.',
  'Consistency turns vision into reality.',
  'Your limits are not your destination.'
];

let lastQuoteIndex = -1;

function getRandomQuote() {
  if (quotes.length === 1) return quotes[0];

  let index;
  do {
    index = Math.floor(Math.random() * quotes.length);
  } while (index === lastQuoteIndex);

  lastQuoteIndex = index;
  return quotes[index];
}

// Uptime formatter
function formatUptime(ms) {
  const sec = Math.floor(ms / 1000);
  const days = Math.floor(sec / 86400);
  const hrs = Math.floor((sec % 86400) / 3600);
  const min = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;

  return `${days}d ${hrs}h ${min}m ${seconds}s`;
}

async function helpCommand(sock, chatId, message) {
  try {
    const botName = settings.botName || 'Edric';
    const botOwner = settings.botOwner || 'The Boss';
    const creator = settings.ownerName || botOwner;
    const version = settings.version || '1.0.0';
    const prefix = settings.prefix || '.';

    const waChannel =
      settings.waChannel ||
      'https://whatsapp.com/channel/0029VbAfhCo90x2mMhlHmX2F';

    const uptime = formatUptime(Date.now() - botStartTime);
    const ramMB = Math.round(process.memoryUsage().rss / 1024 / 1024);

    const greeting = getGreeting();
    const quote = getRandomQuote();

    const helpMessage = `
╭━━━━━━━━━━━━━━━━━━━━╮
       ${toBold('E D R I C  O S')}
       ${toBold('COMMAND CENTER')}
╰━━━━━━━━━━━━━━━━━━━━╯

  ${greeting}

  ❝ ${quote} ❞

┏━━━〔 ${toBold('SYSTEM STATUS')} 〕
┃
┃ ◈ Bot     : ${botName}
┃ ◈ Status  : ONLINE
┃ ◈ Version : ${version}
┃ ◈ Uptime  : ${uptime}
┃ ◈ Memory  : ${ramMB} MB
┃
┗━━━━━━━━━━━━━━━━━━━━

┏━━━〔 ${toBold('GENERAL COMMANDS')} 〕
┃
┃ ▸ ${prefix}about
┃   └ About the bot
┃
┃ ▸ ${prefix}alive
┃   └ Bot status
┃
┃ ▸ ${prefix}ping
┃   └ Response speed
┃
┃ ▸ ${prefix}help
┃   └ Show this menu
┃
┃ ▸ ${prefix}getjid
┃   └ Get chat/group JID
┃
┗━━━━━━━━━━━━━━━━━━━━

┏━━━〔 ${toBold('GROUP MANAGEMENT')} 〕
┃
┃ ▸ ${prefix}groupinfo
┃   └ Group details
┃
┃ ▸ ${prefix}promote
┃   └ Promote a member
┃
┃ ▸ ${prefix}demote
┃   └ Demote a member
┃
┃ ▸ ${prefix}tag
┃   └ Tag user / reply
┃
┃ ▸ ${prefix}tagall
┃   └ Tag everyone
┃
┃ ▸ ${prefix}groupstatus
┃   └ Post group status
┃
┗━━━━━━━━━━━━━━━━━━━━

┏━━━〔 ${toBold('MEDIA & STATUS')} 〕
┃
┃ ▸ ${prefix}vv
┃   └ Open view-once media
┃
┃ ▸ ${prefix}vv2
┃   └ Send view-once to owner
┃
┃ ▸ ${prefix}savestatus
┃   └ Save status media
┃
┃ ▸ ${prefix}autostatus
┃   └ Auto-view status
┃
┃ ▸ ${prefix}autostatusreact
┃   └ Auto-react to status
┃
┗━━━━━━━━━━━━━━━━━━━━

┏━━━〔 ${toBold('UPDATES')} 〕
┃
┃ ▸ ${prefix}updatezip
┃   └ Pull latest version from GitHub
┃
┃ ▸ ${prefix}update
┃   └ Git pull (if .git exists)
┃
┃ ▸ ${prefix}restart
┃   └ Restart the bot
┃
┗━━━━━━━━━━━━━━━━━━━━

┏━━━〔 ${toBold('PERMISSION GUIDE')} 〕
┃
┃ [ALL]   Everyone
┃ [ADMIN] Group administrators
┃ [SUDO]  Authorized users
┃ [OWNER] Bot owner only
┃
┗━━━━━━━━━━━━━━━━━━━━

┏━━━〔 ${toBold('SUPPORT & COMMUNITY')} 〕
┃
┃ ◈ WhatsApp Channel:
┃ ${waChannel}
┃
┃ ◈ Need assistance?
┃ Contact the bot owner.
┃
┗━━━━━━━━━━━━━━━━━━━━

  ◈ COMMAND PREFIX: ${prefix}
  ◈ Example: ${prefix}help

━━━━━━━━━━━━━━━━━━━━━━
       ${toBold('POWERED BY EDRIC OS')}
       Created by ${creator}
       ${toBold('MIDNIGHT MONO')}
━━━━━━━━━━━━━━━━━━━━━━
`.trim();

    const imagePath = path.join(__dirname, '../media/Edric.jpg');

    const sendOptions = {
      contextInfo: {
        forwardingScore: 1,
        isForwarded: true
      }
    };

    if (fs.existsSync(imagePath)) {
      sendOptions.image = { url: imagePath };
      sendOptions.caption = helpMessage;
    } else {
      sendOptions.text = helpMessage;
    }

    await sock.sendMessage(chatId, sendOptions, {
      quoted: message
    });

  } catch (err) {
    console.error('[HELP MENU ERROR]', err);

    await sock.sendMessage(chatId, {
      text: '❌ Failed to load help commands!'
    }, {
      quoted: message
    });
  }
}

module.exports = helpCommand;
