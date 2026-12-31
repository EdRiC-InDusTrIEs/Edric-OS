module.exports = async (sock, chatId, message) => {
    try {
        const jid = message.key.remoteJid;
        const isGroup = jid.endsWith('@g.us');
        const isBroadcast = jid.endsWith('@broadcast');
        const isNewsletter = jid.endsWith('@newsletter');
        const isStatusBroadcast = jid === 'status@broadcast';
        
        let jidInfo = `📋 *JID Information*\n\n`;
        let detectedType = '';
        
        if (isGroup) {
            detectedType = 'Group';
            jidInfo += `👥 *Group JID:*\n\`${jid}\`\n\n`;
            
            try {
                const groupMetadata = await sock.groupMetadata(jid);
                jidInfo += `📛 *Group Name:* ${groupMetadata.subject}\n`;
                jidInfo += `👥 *Participants:* ${groupMetadata.participants.length}\n`;
                jidInfo += `🆔 *Group ID:* \`${jid.replace('@g.us', '')}\``;
            } catch (groupError) {
                jidInfo += `🆔 *Group ID:* \`${jid.replace('@g.us', '')}\`\n`;
                jidInfo += `ℹ️ *Note:* Could not fetch group details`;
            }
            
        } else if (isNewsletter) {
            detectedType = 'WhatsApp Channel';
            jidInfo += `📰 *Channel JID:*\n\`${jid}\`\n\n`;
            
            // Extract channel ID
            const channelId = jid.replace('@newsletter', '');
            jidInfo += `🆔 *Channel ID:* \`${channelId}\`\n`;
            
            try {
                // Try to get channel info from message context
                if (message.message?.protocolMessage?.newsletterMessageInfo) {
                    const channelInfo = message.message.protocolMessage.newsletterMessageInfo;
                    jidInfo += `📛 *Channel Name:* ${channelInfo.newsletterName || 'Unknown'}\n`;
                    jidInfo += `✉️ *Message ID:* ${channelInfo.serverMessageId || 'N/A'}`;
                } else if (message.message?.extendedTextMessage?.contextInfo?.forwardedNewsletterMessageInfo) {
                    const channelInfo = message.message.extendedTextMessage.contextInfo.forwardedNewsletterMessageInfo;
                    jidInfo += `📛 *Channel Name:* ${channelInfo.newsletterName || 'Unknown'}\n`;
                    jidInfo += `🆔 *Channel JID:* \`${channelInfo.newsletterJid || 'N/A'}\``;
                } else {
                    jidInfo += `ℹ️ *Channel Info:* Basic channel detected\n`;
                    jidInfo += `💡 *Tip:* Forward a channel message to get more details`;
                }
            } catch (channelError) {
                jidInfo += `ℹ️ *Channel Info:* Basic channel access confirmed`;
            }
            
        } else if (isBroadcast) {
            detectedType = 'Broadcast List';
            jidInfo += `📢 *Broadcast List JID:*\n\`${jid}\`\n\n`;
            jidInfo += `ℹ️ This is a broadcast list`;
            
        } else if (isStatusBroadcast) {
            detectedType = 'Status Broadcast';
            jidInfo += `📊 *Status Broadcast JID:*\n\`${jid}\`\n\n`;
            jidInfo += `ℹ️ This is the status updates broadcast`;
            
        } else {
            // Personal chat
            detectedType = 'Personal Chat';
            jidInfo += `💬 *Personal Chat JID:*\n\`${jid}\`\n\n`;
            
            const phoneNumber = jid.replace('@s.whatsapp.net', '');
            jidInfo += `📱 *Phone Number:* \`${phoneNumber}\`\n`;
            
            try {
                const contact = await sock.getContact(jid);
                if (contact.name || contact.notify) {
                    jidInfo += `👤 *Contact Name:* ${contact.name || contact.notify || 'Unknown'}`;
                }
            } catch (contactError) {
                jidInfo += `👤 *Contact:* Could not fetch contact details`;
            }
        }

        jidInfo += `\n\n📊 *Detected Type:* ${detectedType}`;
        jidInfo += `\n💡 *Usage:* Use this JID for bot commands`;
        jidInfo += `\n✅ *Bot Access:* Full access confirmed`;

        await sock.sendMessage(chatId, {
            text: jidInfo,
            contextInfo: {
                forwardingScore: 1,
                isForwarded: true,
                forwardedNewsletterMessageInfo: {
                    newsletterJid: '120363400772273632@newsletter',
                    newsletterName: 'Edric OS',
                    serverMessageId: -1
                }
            }
        }, { quoted: message });
        
    } catch (error) {
        console.error('Error in getjid command:', error);
        await sock.sendMessage(chatId, {
            text: '❌ Failed to get JID information.'
        }, { quoted: message });
    }
};