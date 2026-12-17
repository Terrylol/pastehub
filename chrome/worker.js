function createMenu(){
 chrome.contextMenus.removeAll(()=>{
  chrome.contextMenus.create({id:'send',title:chrome.i18n.getMessage('menuSend')||'Send…',contexts:['selection','link']})
 })
}
chrome.runtime.onInstalled.addListener(createMenu)
chrome.runtime.onStartup.addListener(createMenu)
chrome.contextMenus.onClicked.addListener(async info=>{
 if(info.menuItemId!=='send') return
 await chrome.storage.session.set({draft:{text:info.selectionText||info.linkUrl,time:Date.now()}})
 try {await chrome.action.openPopup()} catch {await chrome.tabs.create({url:'popup.html'})}
})
