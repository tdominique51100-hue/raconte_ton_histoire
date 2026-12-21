import { contextBridge, ipcRenderer, webUtils } from 'electron'
import type { Api } from '../shared/ipc'

const api: Api = {
  listBooks: () => ipcRenderer.invoke('books:list'),
  loadBook: id => ipcRenderer.invoke('books:load', id),
  saveBook: book => ipcRenderer.invoke('books:save', book),
  deleteBook: id => ipcRenderer.invoke('books:delete', id),
  pickImages: bookId => ipcRenderer.invoke('images:pick', bookId),
  importPhotos: (bookId, paths) => ipcRenderer.invoke('images:import-paths', bookId, paths),
  pathForFile: f => webUtils.getPathForFile(f),
  checkUpdate: () => ipcRenderer.invoke('app:check-update'),
  openExternal: url => ipcRenderer.invoke('app:open-external', url),
  openTutorial: () => ipcRenderer.invoke('help:tutorial'),
  exportPdf: id => ipcRenderer.invoke('export:pdf', id),
  exportPng: id => ipcRenderer.invoke('export:png', id),
  spellCheck: (text, words) => ipcRenderer.invoke('spell:check', text, words),
  grammarCheck: text => ipcRenderer.invoke('grammar:check', text),
  spellSuggest: w => ipcRenderer.invoke('spell:suggest', w),
  searchImages: q => ipcRenderer.invoke('images:search', q),
  importWebImage: (bookId, url) => ipcRenderer.invoke('images:import-web', bookId, url),
  onBeforeClose: cb => { ipcRenderer.on('app:before-close', () => cb()) },
  closeReady: () => ipcRenderer.send('app:close-ready')
}
contextBridge.exposeInMainWorld('api', api)
