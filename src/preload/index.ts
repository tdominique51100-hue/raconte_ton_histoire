import { contextBridge } from 'electron'
import type { Api } from '../shared/ipc'

const api: Api = {}
contextBridge.exposeInMainWorld('api', api)
