const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('dsNative',{
 gmailConnect:(id,secret)=>ipcRenderer.invoke('gmail:connect',id,secret),
 gmailToken:()=>ipcRenderer.invoke('gmail:token'),
 gmailStatus:()=>ipcRenderer.invoke('gmail:status'),
 user:id=>ipcRenderer.invoke('user',id),adopt:key=>ipcRenderer.invoke('adopt',key),
 gmailForget:()=>ipcRenderer.invoke('gmail:forget'),
 gmailCancel:()=>ipcRenderer.invoke('gmail:cancel'),
 gmailDisconnect:()=>ipcRenderer.invoke('gmail:disconnect')});
