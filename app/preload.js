// The only bridge between the page of the Steam version and the program (steam-main.js): four small calls, no Node on the page.
// In the browser window.grenzland is missing and everything that uses it does nothing (src/06z_steam_titel.js).
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('grenzland', {
  ende: () => ipcRenderer.send('gl:ende'),
  vollbild: (an) => ipcRenderer.send('gl:voll', typeof an === 'boolean' ? an : null),
  ereignis: (name) => ipcRenderer.send('gl:ereignis', String(name).slice(0, 40)),
  info: () => ipcRenderer.invoke('gl:info'),
  beiVollbild: (tu) => { ipcRenderer.on('gl:voll', (e, an) => tu(!!an)); }
});
