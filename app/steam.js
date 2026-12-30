// The connection to Steam (achievements), only when all of it is there: the number of the app, the package
// steamworks-ffi-node, the files of the Steamworks SDK and a running Steam. Anything missing: the game runs the same
// without it, and state() says what is missing. See LIESMICH.md, «Steam».
const path = require('path'), fs = require('fs');
const LIST = require('./erfolge.json').erfolge;
let api = null, timer = 0, why = 'nicht gestartet', dir = '', got = {};

// The number Valve gives the app. NOT there yet: nobody has registered the game. Never guess one here.
function appId() {
  let t = process.env.GRENZLAND_STEAM_APPID || '';
  if (!t) try { t = fs.readFileSync(path.join(__dirname, 'steam_appid.txt'), 'utf8'); } catch (e) { /* none */ }
  const n = /^\s*(\d{1,10})\s*$/.exec(t); return n ? +n[1] : 0;
}
const store = () => path.join(dir, 'erfolge.json');
function load() { try { got = JSON.parse(fs.readFileSync(store(), 'utf8')) || {}; } catch (e) { got = {}; } }
function save() { try { fs.writeFileSync(store(), JSON.stringify(got)); } catch (e) { /* tried again with the next one */ } }

// true: Steam starts the game itself again, this process has to end
function start(app) {
  dir = app.getPath('userData'); load();
  const id = appId(); if (!id) { why = 'keine App-Nummer (steam_appid.txt)'; return false; }
  let S; try { const m = require('steamworks-ffi-node'); S = m.default || m.SteamworksSDK || m; } catch (e) { why = 'steamworks-ffi-node ist nicht installiert'; return false; }
  try {
    const s = S.getInstance(); if (s.setSdkPath && fs.existsSync(path.join(__dirname, 'steamworks_sdk'))) s.setSdkPath(path.join(__dirname, 'steamworks_sdk'));
    if (app.isPackaged && s.restartAppIfNecessary && s.restartAppIfNecessary(id)) { app.quit(); return true; }
    if (!s.init({ appId: id })) { why = 'Steam läuft nicht oder die SDK-Dateien fehlen'; return false; }
    api = s; why = 'verbunden'; timer = setInterval(() => { try { api.runCallbacks(); } catch (e) { /* the next one */ } }, 200);
    for (const k in got) if (got[k] === 1) unlock(k);     // reached without Steam: handed in now
  } catch (e) { api = null; why = 'Fehler: ' + e.message; console.error('Steam:', e.message); }
  return false;
}
async function unlock(name) {
  try { if (api && await api.achievements.unlockAchievement(LIST[name].steam)) { got[name] = 2; save(); } } catch (e) { console.error('Steam: Erfolg', name, e.message); }
}
// an event of the page; only names of erfolge.json count. 1: reached, 2: Steam knows it
function event(name) {
  if (typeof name !== 'string' || !Object.prototype.hasOwnProperty.call(LIST, name) || got[name]) return;
  got[name] = 1; save(); unlock(name);
}
function stop() { clearInterval(timer); if (api) try { api.shutdown(); } catch (e) { /* the program ends */ } api = null; }
module.exports = { appId, start, stop, event, state: () => ({ an: !!api, grund: why, erfolge: Object.keys(got) }) };
