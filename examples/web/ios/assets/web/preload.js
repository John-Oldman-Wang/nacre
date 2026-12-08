// Preload script. The app names it in webPreferences.preload, and it runs inside every page the web
// view loads, before the page's own scripts. It runs in the web page, not in the app: it can't see
// main.js or any native class. It has two names the page doesn't: contextBridge and ipcRenderer.
// It puts one small `app` object on the page's window, with one method per thing the page may do.

contextBridge.exposeInMainWorld('app', {
  // Request / response: a Promise of what the app's 'device-info' handler returns
  getDeviceInfo: () => ipcRenderer.invoke('device-info'),
  // App to page: messages the app sends with webContents.send()
  onNote: (callback) => ipcRenderer.on('note', (event, text) => callback(String(text))),
  onCookiesChanged: (callback) => ipcRenderer.on('cookies-changed', () => callback()),
});
