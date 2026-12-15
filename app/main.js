// Grenzland as a Windows program (Phase 2, doku/plan-zukunft.md): the same game as docs/pixel.html,
// in its own window without a browser. F11: full screen.
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

// the program may use more memory than a browser tab (Phase 2: «braucht mehr Speicher»)
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=8192');

if (!app.requestSingleInstanceLock()) app.quit();

function open() {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 600,
    title: 'Grenzland', backgroundColor: '#1b2333', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  win.loadFile(path.join(__dirname, 'spiel', 'pixel.html'));
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  // links (Discord, YouTube …) open in the normal browser, not in the game's window
  win.webContents.setWindowOpenHandler(({ url }) => { require('electron').shell.openExternal(url); return { action: 'deny' }; });
}

app.whenReady().then(open);
app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
app.on('window-all-closed', () => app.quit());
