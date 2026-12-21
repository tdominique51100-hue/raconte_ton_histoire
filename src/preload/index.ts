import { contextBridge, ipcRenderer } from 'electron'
import type { Api } from '../shared/ipc'

const api: Api = {
  listBooks: () => ipcRenderer.invoke('books:list'),
  loadBook: id => ipcRenderer.invoke('books:load', id),
  saveBook: book => ipcRenderer.invoke('books:save', book),
  deleteBook: id => ipcRenderer.invoke('books:delete', id),
  pickImages: bookId => ipcRenderer.invoke('images:pick', bookId)
}
contextBridge.exposeInMainWorld('api', api)
