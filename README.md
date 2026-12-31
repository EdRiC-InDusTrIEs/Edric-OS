# 🤖 Edric Mini

A lightweight WhatsApp bot built with Baileys, trimmed down for small servers (200MB RAM friendly).

## ✨ Commands (15 total)

### Core
- `.about` — About the bot
- `.alive` — Check bot status
- `.ping` — Check response speed
- `.help` — Show command menu
- `.getjid` — Get current chat/group JID

### Group Tools
- `.groupinfo` — Show group details
- `.promote` — Promote a member to admin
- `.demote` — Demote an admin
- `.tag` — Tag a user / reply
- `.tagall` — Tag everyone in the group
- `.groupstatus` — Post to group status

### Media & Status
- `.vv` — Open view-once media
- `.vv2` — Save view-once media
- `.savestatus` — Save someone's status
- `.autostatus` — Toggle auto status view
- `.autostatusreact` — Auto react to statuses

## 🚀 Setup

1. Edit `settings.js` and set your `ownerNumber`.
2. Install dependencies:
   ```bash
   npm install --omit=dev