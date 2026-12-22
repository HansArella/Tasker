const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('dsNative',{
 gmailConnect:(id,secret)=>ipcRenderer.invoke('gmail:connect',id,secret),
 gmailToken:()=>ipcRenderer.invoke('gmail:token'),
 gmailStatus:()=>ipcRenderer.invoke('gmail:status'),
 lockUnlock:h=>ipcRenderer.invoke('lock:unlock',h),lockLock:()=>ipcRenderer.invoke('lock:lock'),lockRekey:(o,n)=>ipcRenderer.invoke('lock:rekey',o,n),lockErase:()=>ipcRenderer.invoke('lock:erase'),
 gmailForget:()=>ipcRenderer.invoke('gmail:forget'),
 gmailCancel:()=>ipcRenderer.invoke('gmail:cancel'),
 gmailDisconnect:()=>ipcRenderer.invoke('gmail:disconnect')});
