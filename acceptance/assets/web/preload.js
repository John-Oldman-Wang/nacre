// Preload script for the acceptance tests. Runs before the page's own scripts, in the main document
// only.
// ipcRenderer and contextBridge are provided by the runtime; they are not globals.

contextBridge.exposeInMainWorld('app', {
  version: '1.0',
  // One way: tell the App something
  say: (text) => ipcRenderer.send('say', text, { at: 1 }),
  // Request-response: ask the App for a result
  ask: (question) => ipcRenderer.invoke('ask', question),
  askNobody: () => ipcRenderer.invoke('nobody'),
  // A value that cannot be carried across: should throw on the spot
  sayFunction: () => ipcRenderer.send('bad', () => 1),
  // Stop receiving to-page messages from the App
  mute: () => { ipcRenderer.removeAllListeners('to-page'); },
});

// When the preload script runs the document has only just started: there is no <body> yet
window.preloadSawBody = !!document.body;

// Messages from the App
window.received = [];
ipcRenderer.on('to-page', (event, a, b) => { window.received.push([a, b]); });
ipcRenderer.once('only-once', (event, value) => { window.received.push(['once', value]); });
// A listener added and then removed: should receive nothing
const removed = () => { window.received.push(['不该出现']); };
ipcRenderer.on('to-page', removed);
ipcRenderer.off('to-page', removed);
