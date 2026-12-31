require('./settings')
const { Boom } = require('@hapi/boom')
const fs = require('fs')
const chalk = require('chalk')
const path = require('path')
const axios = require('axios')
const http = require('http')
const { handleMessages, handleGroupParticipantUpdate, handleStatus } = require('./main');
const PhoneNumber = require('awesome-phonenumber')
const { smsg, isUrl, generateMessageTag, getBuffer, getSizeMedia, fetch, await: _await, sleep } = require('./lib/myfunc')
const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    fetchLatestWaWebVersion,
    jidDecode,
    proto,
    jidNormalizedUser,
    makeCacheableSignalKeyStore,
    delay,
    Browsers
} = require("@whiskeysockets/baileys")
const viewOnce = require('./lib/viewOnce')
const NodeCache = require("node-cache")
const pino = require("pino")
const { rmSync } = require('fs')

const store = require('./lib/lightweight_store')
store.readFromFile()
const settings = require('./settings')
setInterval(() => store.writeToFile(), settings.storeWriteInterval || 10000)

// ==== KEEP-ALIVE SERVER ON THE EXACT PANEL PORT (25413) ====
const KEEP_ALIVE_PORT = process.env.SERVER_PORT || 25413
http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' })
    res.end('Edric Mini is alive')
}).listen(KEEP_ALIVE_PORT, () => {
    console.log(`🌐 Keep-alive server listening on port ${KEEP_ALIVE_PORT}`)
})

// GC if available
setInterval(() => {
    if (global.gc) {
        global.gc()
        console.log('🧹 Garbage collection completed')
    }
}, 60_000)

// Restart if RAM too high — safer threshold for 200MB panel
setInterval(() => {
    const used = process.memoryUsage().rss / 1024 / 1024
    if (used > 170) {
        console.log(`⚠️ RAM too high (${used.toFixed(1)}MB > 170MB), restarting bot...`)
        process.exit(1)
    }
}, 30_000)

// Safe 12-hour restart
setInterval(() => {
    console.log('🔄 12-hour safe restart...')
    process.exit(0)
}, 12 * 60 * 60 * 1000)

// Auto-read number from settings.js
let rawNumber = String(settings.ownerNumber || '').replace(/[^0-9]/g, '')
if (!rawNumber) {
    console.error('❌ ownerNumber is missing in settings.js!')
    process.exit(1)
}

let owner = [];
try {
    owner = JSON.parse(fs.readFileSync('./data/owner.json'))
} catch {
    owner = [rawNumber + '@s.whatsapp.net']
}

global.botname = "Edric"
global.themeemoji = "•"
global.phoneNumber = rawNumber

async function startEdricBot() {
    try {
        let { version } = await fetchLatestWaWebVersion()
        const { state, saveCreds } = await useMultiFileAuthState(`./session`)
        const msgRetryCounterCache = new NodeCache()

        // KEY FIX:
        // - If not paired yet (no state.creds.me) → use Ubuntu/Chrome so pairing code works
        // - If already paired (state.creds.me exists) → use Android 13 so WhatsApp sends view-once keys
        const isPaired = !!(state.creds && state.creds.me && state.creds.me.id)
        const browserIdentity = isPaired ? Browsers.android('13') : Browsers.ubuntu("Chrome")

        console.log(chalk.cyan(`🌐 Browser identity: ${isPaired ? 'Android 13 (paired)' : 'Ubuntu Chrome (pairing)'}`))

        const EdricBot = makeWASocket({
            version,
            logger: pino({ level: 'silent' }),
            printQRInTerminal: false,
            browser: browserIdentity,
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "fatal" }).child({ level: "fatal" })),
            },
            markOnlineOnConnect: false,
            generateHighQualityLinkPreview: false,
            syncFullHistory: false,
            getMessage: async (key) => {
                let jid = jidNormalizedUser(key.remoteJid)
                let msg = await store.loadMessage(jid, key.id)
                return msg?.message || ""
            },
            msgRetryCounterCache,
            defaultQueryTimeoutMs: 60000,
            connectTimeoutMs: 60000,
            keepAliveIntervalMs: 10000,
        })

        EdricBot.ev.on('creds.update', saveCreds)
        store.bind(EdricBot.ev)

        EdricBot.ev.on('messages.upsert', async chatUpdate => {
            try {
                for (const m of chatUpdate.messages) viewOnce.cacheViewOnce(m)
                const mek = chatUpdate.messages[0]
                if (!mek.message) return
                mek.message = (Object.keys(mek.message)[0] === 'ephemeralMessage') ? mek.message.ephemeralMessage.message : mek.message
                if (mek.key && mek.key.remoteJid === 'status@broadcast') {
                    await handleStatus(EdricBot, chatUpdate);
                    return;
                }
                if (!EdricBot.public && !mek.key.fromMe && chatUpdate.type === 'notify') {
                    const isGroup = mek.key?.remoteJid?.endsWith('@g.us')
                    if (!isGroup) return
                }
                if (mek.key.id.startsWith('BAE5') && mek.key.id.length === 16) return

                if (EdricBot?.msgRetryCounterCache) {
                    EdricBot.msgRetryCounterCache.clear()
                }

                try {
                    await handleMessages(EdricBot, chatUpdate, true)
                } catch (err) {
                    console.error("Error in handleMessages:", err)
                }
            } catch (err) {
                console.error("Error in messages.upsert:", err)
            }
        })

        EdricBot.decodeJid = (jid) => {
            if (!jid) return jid
            if (/:\d+@/gi.test(jid)) {
                let decode = jidDecode(jid) || {}
                return decode.user && decode.server && decode.user + '@' + decode.server || jid
            } else return jid
        }

        EdricBot.ev.on('contacts.update', update => {
            for (let contact of update) {
                let id = EdricBot.decodeJid(contact.id)
                if (store && store.contacts) store.contacts[id] = { id, name: contact.notify }
            }
        })

        EdricBot.getName = (jid, withoutContact = false) => {
            const id = EdricBot.decodeJid(jid)
            withoutContact = EdricBot.withoutContact || withoutContact
            let v
            if (id.endsWith("@g.us")) return new Promise(async (resolve) => {
                v = store.contacts[id] || {}
                if (!(v.name || v.subject)) v = EdricBot.groupMetadata(id) || {}
                resolve(v.name || v.subject || PhoneNumber('+' + id.replace('@s.whatsapp.net', '')).getNumber('international'))
            })
            else v = id === '0@s.whatsapp.net' ? {
                id, name: 'WhatsApp'
            } : id === EdricBot.decodeJid(EdricBot.user.id) ? EdricBot.user : (store.contacts[id] || {})
            return (withoutContact ? '' : v.name) || v.subject || v.verifiedName || PhoneNumber('+' + jid.replace('@s.whatsapp.net', '')).getNumber('international')
        }

        // Read mode from settings.js: 'public' or 'private'
        EdricBot.public = (settings.commandMode || 'public') === 'public'
        console.log(chalk.cyan(`📱 Bot mode: ${EdricBot.public ? 'PUBLIC' : 'PRIVATE'}`))

        EdricBot.serializeM = (m) => smsg(EdricBot, m, store)

        let pairingRequested = false
        let lastConnectMsg = 0

        EdricBot.ev.on('connection.update', async (s) => {
            const { connection, lastDisconnect, qr } = s

            if (qr && !pairingRequested && !EdricBot.authState.creds.registered) {
                pairingRequested = true
                console.log(chalk.yellow(`📱 Requesting pairing code for ${rawNumber}...`))
                try {
                    let code = await EdricBot.requestPairingCode(rawNumber)
                    code = code?.match(/.{1,4}/g)?.join("-") || code
                    console.log(chalk.black(chalk.bgGreen(`✅ READY — Enter this NOW: `)), chalk.black(chalk.white(code)))
                    console.log(chalk.yellow(`\nEnter this code in WhatsApp:\n1. Open WhatsApp\n2. Settings > Linked Devices\n3. Link a Device > Link with phone number\n4. Enter: ${code}`))
                } catch (error) {
                    console.error('Error requesting pairing code:', error.message || error)
                }
            }

            if (connection === 'connecting') console.log(chalk.yellow('🔄 Connecting to WhatsApp...'))

            if (connection == "open") {
                console.log(chalk.green(`😈 Edric Connected Successfully! ✅`))
                console.log(chalk.blue(`Bot Version: ${settings.version || '1.0.0'}`))

                // If we just paired (Chrome identity) — reconnect once as Android so view-once works
                const creds = EdricBot.authState?.creds
                if (creds?.me?.id && !global._switchedToAndroid) {
                    global._switchedToAndroid = true
                    console.log(chalk.yellow('🔄 Switching to Android identity for view-once support...'))
                    await delay(2000)
                    try { EdricBot.end(new Error('identity switch')) } catch {}
                    // The close handler will auto-reconnect with Android identity
                    return
                }

                const now = Date.now()
                if (now - lastConnectMsg > 10 * 60 * 1000) {
                    lastConnectMsg = now
                    try {
                        const ownerJid = `${rawNumber}@s.whatsapp.net`
                        const ram = (process.memoryUsage().rss / 1024 / 1024).toFixed(1)
                        const uptime = process.uptime()
                        const hrs = Math.floor(uptime / 3600)
                        const mins = Math.floor((uptime % 3600) / 60)

                        await EdricBot.sendMessage(ownerJid, {
                            text: `😈 *Edric Mini Connected!* ✅\n\n` +
                                  `⏰ Time: ${new Date().toLocaleString()}\n` +
                                  `📊 RAM: ${ram} MB\n` +
                                  `⏳ Uptime: ${hrs}h ${mins}m\n` +
                                  `🧬 Version: ${settings.version || '1.0.0'}\n` +
                                  `📱 Mode: ${EdricBot.public ? 'Public' : 'Private'}\n\n` +
                                  `_Bot is online and ready to use._`
                        })
                        console.log('📩 Connection message sent to owner DM')
                    } catch (e) {
                        console.error('❌ Could not send DM connection message:', e.message)
                    }
                }
            }

            if (connection === 'close') {
                const statusCode = lastDisconnect?.error?.output?.statusCode
                const errMsg = String(lastDisconnect?.error?.message || lastDisconnect?.error || '')
                const isLoggedOut = statusCode === DisconnectReason.loggedOut || statusCode === 401
                const isConflict =
                    statusCode === DisconnectReason.connectionReplaced ||
                    statusCode === 440 ||
                    /conflict|replaced/i.test(errMsg)
                const shouldReconnect = !isLoggedOut && !isConflict

                console.log(chalk.red(`Connection closed (${statusCode}), reconnecting ${shouldReconnect}`))

                if (isConflict) {
                    console.log(chalk.yellow('⚠️ Session conflict: another device/instance connected.'))
                    return
                }
                if (isLoggedOut) {
                    try {
                        rmSync('./session', { recursive: true, force: true })
                        console.log(chalk.yellow('Session folder deleted. Please re-authenticate.'))
                    } catch (error) { console.error('Error deleting session:', error) }
                    return
                }
                if (shouldReconnect) {
                    console.log(chalk.yellow('Reconnecting...'))
                    await delay(5000)
                    startEdricBot()
                }
            }
        })

        EdricBot.ev.on('group-participants.update', async (update) => {
            await handleGroupParticipantUpdate(EdricBot, update);
        });

        EdricBot.ev.on('status.update', async (status) => {
            await handleStatus(EdricBot, status);
        });

        EdricBot.ev.on('messages.reaction', async (status) => {
            await handleStatus(EdricBot, status);
        });

        return EdricBot
    } catch (error) {
        console.error('Error in startEdricBot:', error)
        await delay(5000)
        startEdricBot()
    }
}

startEdricBot().catch(error => {
    console.error('Fatal error:', error)
    process.exit(1)
})
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err)
})
process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err)
})