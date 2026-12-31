
const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '../data/userGroupData.json');

function normalizeJid(jid) {
    if (typeof jid !== 'string') return '';

    const value = jid.trim().toLowerCase();
    const at = value.indexOf('@');

    if (at === -1) return value;

    const user = value.slice(0, at).split(':')[0];
    const server = value.slice(at + 1);

    return user && server ? `${user}@${server}` : '';
}

function loadData() {
    try {
        if (!fs.existsSync(DATA_PATH)) {
            return { sudo: [] };
        }

        const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            throw new Error('Invalid user group data format');
        }

        if (!Array.isArray(data.sudo)) {
            data.sudo = [];
        }

        return data;
    } catch (error) {
        console.error('[SUDO] Failed to load data:', error.message);
        return null;
    }
}

function saveData(data) {
    const tempPath = `${DATA_PATH}.${process.pid}.tmp`;

    try {
        fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });

        fs.writeFileSync(tempPath, JSON.stringify(data, null, 2));
        fs.renameSync(tempPath, DATA_PATH);

        return true;
    } catch (error) {
        console.error('[SUDO] Failed to save data:', error.message);

        try {
            if (fs.existsSync(tempPath)) {
                fs.unlinkSync(tempPath);
            }
        } catch {}

        return false;
    }
}

async function isSudo(userId) {
    const jid = normalizeJid(userId);
    if (!jid) return false;

    const data = loadData();
    if (!data) return false;

    return data.sudo.some(id => normalizeJid(id) === jid);
}

async function addSudo(userJid) {
    const jid = normalizeJid(userJid);
    if (!jid) return false;

    const data = loadData();
    if (!data) return false;

    if (data.sudo.some(id => normalizeJid(id) === jid)) {
        return true;
    }

    data.sudo.push(jid);
    return saveData(data);
}

async function removeSudo(userJid) {
    const jid = normalizeJid(userJid);
    if (!jid) return false;

    const data = loadData();
    if (!data) return false;

    data.sudo = data.sudo.filter(id => normalizeJid(id) !== jid);

    return saveData(data);
}

async function getSudoList() {
    const data = loadData();
    return data ? [...data.sudo] : [];
}

module.exports = {
    isSudo,
    addSudo,
    removeSudo,
    getSudoList
};
