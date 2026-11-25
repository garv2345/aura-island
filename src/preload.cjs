const { contextBridge, ipcRenderer, webUtils } = require('electron');
const names = ['state', 'expand', 'interact', 'hide', 'quit', 'settings', 'note', 'clips', 'copy', 'files', 'openFile', 'revealFile', 'removeFile', 'addFiles', 'weather', 'media', 'system', 'notify', 'demo', 'activityClear', 'connection', 'chat', 'projectChoose', 'projectList', 'projectRead', 'capture', 'calendar', 'calendarSave', 'calendarDelete', 'focus', 'external'];
const api = Object.fromEntries(names.map(name => [name, payload => ipcRenderer.invoke('aura:' + name, payload)]));
for(const name of ['codexStatus','codexModels','codexLogin','codexCancelLogin','codexLogout','restart','resetPreferences','nativeSubscribe','systemSettings','customAppAdd','customAppRemove','customAppOpen','guardTest','guardChoice','speechStop','speak','lyrics','testEvent'])api[name]=payload=>ipcRenderer.invoke('aura:'+name,payload);
api.filePath = file => webUtils.getPathForFile(file);
api.adapterSet=payload=>ipcRenderer.invoke('aura:adapterSet',payload);
api.openSettings=view=>ipcRenderer.invoke('aura:openSettings',view);api.closeSettings=()=>ipcRenderer.invoke('aura:closeSettings');
api.subscribe = callback => { const listener = (_, data) => callback(data); ipcRenderer.on('aura:update', listener); return () => ipcRenderer.removeListener('aura:update', listener); };


api.approvalDecision=payload=>ipcRenderer.invoke('aura:approvalDecision',payload);
for(const name of ['buddyStart','buddyEnd','usageRefresh','updateCheck','updateDownload','updateInstall'])api[name]=payload=>ipcRenderer.invoke('aura:'+name,payload);
contextBridge.exposeInMainWorld('aura', Object.freeze(api));
