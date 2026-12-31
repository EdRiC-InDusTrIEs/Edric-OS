const settings = require('../settings');

module.exports = async (sock, chatId, message) => {
    try {
        const aboutText = `
╭────────────────────────────╮
│        🅔🅓🅡🅘🅒 🅞🅢        │
╰────────────────────────────╯

✨ *𝖢𝗋𝖾𝖺𝗍𝗈𝗋*: ${settings.ownerName || '𝚅𝚘𝚛𝚝𝚎𝚡𝚡'}
🎯 *𝖵𝖾𝗋𝗌𝗂𝗈𝗇*: ${settings.version || '𝟷.𝟶'}
🚀 *𝖯𝗅𝖺𝗍𝖿𝗈𝗋𝗆*: 𝖶𝗁𝖺𝗍𝗌𝖠𝗉𝗉

╭────────────────────────────╮
│         🅒🅞🅡🅔 🅢🅨🅢🅣🅔🅜        │
╰────────────────────────────╯

• 🎯 𝙶𝚛𝚘𝚞𝚙 𝙼𝚊𝚗𝚊𝚐𝚎𝚖𝚎𝚗𝚝 𝚃𝚘𝚘𝚕𝚜
• 🎨 𝙼𝚎𝚍𝚒𝚊 𝙿𝚛𝚘𝚌𝚎𝚜𝚜𝚒𝚗𝚐 𝚂𝚞𝚒𝚝𝚎
• ⚡ 𝙴𝚗𝚝𝚎𝚛𝚝𝚊𝚒𝚗𝚖𝚎𝚗𝚝 𝙵𝚎𝚊𝚝𝚞𝚛𝚎𝚜
• 🤖 𝙰𝙸-𝙿𝚘𝚠𝚎𝚛𝚎𝚍 𝙲𝚘𝚖𝚖𝚊𝚗𝚍𝚜
• 🔧 𝚄𝚝𝚒𝚕𝚒𝚝𝚢 𝙵𝚞𝚗𝚌𝚝𝚒𝚘𝚗𝚜

╭────────────────────────────╮
│          🅢🅣🅐🅣🅤🅢           │
╰────────────────────────────╯

🟢 𝙾𝚗𝚕𝚒𝚗𝚎 & 𝚁𝚎𝚜𝚙𝚘𝚗𝚜𝚒𝚟𝚎
⚡ 𝙵𝚊𝚜𝚝 𝙿𝚎𝚛𝚏𝚘𝚛𝚖𝚊𝚗𝚌𝚎  
🔒 𝚂𝚎𝚌𝚞𝚛𝚎 𝙾𝚙𝚎𝚛𝚊𝚝𝚒𝚘𝚗

💫 *𝙴𝚡𝚙𝚕𝚘𝚛𝚎 𝚌𝚘𝚖𝚖𝚊𝚗𝚍𝚜*: .menu

_𝙴𝙳𝚁𝙸𝙲 𝙾𝚂 - 𝙿𝚘𝚠𝚎𝚛𝚒𝚗𝚐 𝚈𝚘𝚞𝚛 𝚆𝚑𝚊𝚝𝚜𝙰𝚙𝚙 𝙴𝚡𝚙𝚎𝚛𝚒𝚎𝚗𝚌𝚎_
        `.trim();

        await sock.sendMessage(chatId, {
            text: aboutText,
            buttons: [
                {
                    buttonId: '.menu',
                    buttonText: { displayText: '📜 𝗦𝗬𝗦𝗧𝗘𝗠 𝗠𝗘𝗡𝗨' },
                    type: 1
                },
                {
                    buttonId: '.ping', 
                    buttonText: { displayText: '🚀 𝗦𝗬𝗦𝗧𝗘𝗠 𝗜𝗡𝗙𝗢' },
                    type: 1
                },
                {
                    buttonId: '.help',
                    buttonText: { displayText: '🔧 𝗦𝗨𝗣𝗣𝗢𝗥𝗧' },
                    type: 1
                }
            ],
            footer: "EDRIC OS Terminal - Ready for Commands",
            contextInfo: {
                forwardingScore: 1,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '120363400772273632@newsletter',
                    newsletterName: 'EDRIC OS',
                    serverMessageId: -1
                }
            }
        }, { quoted: message });
    } catch (error) {
        console.error('🎯 EDRIC OS Error:', error);
        await sock.sendMessage(chatId, {
            text: '❌ 🚫 𝗦𝘆𝘀𝘁𝗲𝗺 𝗘𝗿𝗿𝗼𝗿: 𝗨𝗻𝗮𝗯𝗹𝗲 𝘁𝗼 𝗹𝗼𝗮𝗱 𝗢𝗦 𝗶𝗻𝗳𝗼'
        }, { quoted: message });
    }
};
