import { invoke, isTauri } from '@tauri-apps/api/core'
import { ask, open, save } from '@tauri-apps/plugin-dialog'
import { readTextFile } from '@tauri-apps/plugin-fs'
import type { StudioDocument } from '../studio/types/studio'
import { deserializeStudioDoc, serializeStudioDoc } from './signFileFormat'
import { download } from '../renderer/exportEngine'
import { listLocal, saveLocal } from './localLibrary'

const filter = { name: 'Sign Generation 项目', extensions: ['sign'] }
export const safeFilename = (name: string) => name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').replace(/[. ]+$/, '').slice(0, 100) || 'sign'

export interface ProjectFile {
  document: StudioDocument
  path?: string
}
export interface RecentProject extends ProjectFile {
  id: string
  openedAt: number
}

export async function readProject(path: string): Promise<ProjectFile> {
  return { path, document: deserializeStudioDoc(await readTextFile(path)) }
}

export async function pickProject() {
  if (isTauri()) {
    const path = await open({ filters: [filter] })
    return path ? readProject(path) : undefined
  }
  return new Promise<ProjectFile | undefined>((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.sign'
    input.oncancel = () => resolve(undefined)
    input.onchange = async () => {
      const file = input.files?.[0]
      try { resolve(file ? { document: deserializeStudioDoc(await file.text()) } : undefined) }
      catch (error) { reject(error) }
    }
    input.click()
  })
}

export async function writeProject(document: StudioDocument, existingPath?: string): Promise<{ path?: string } | undefined> {
  const content = serializeStudioDoc(document)
  const defaultName = safeFilename(document.name) + '.sign'
  if (!isTauri()) {
    download(new Blob([content], { type: 'application/json' }), defaultName)
    return {}
  }
  const chosen = existingPath || await save({ defaultPath: defaultName, filters: [filter] })
  if (!chosen) return undefined
  await invoke('write_sign_file', { path: chosen, content })
  return { path: chosen }
}

export const launchFiles = () => isTauri() ? invoke<string[]>('take_launch_files') : Promise.resolve([])
export const confirmClose = (name: string) => isTauri()
  ? ask('关闭「' + name + '」并放弃未保存的修改？', { title: '未保存的修改', kind: 'warning' })
  : Promise.resolve(window.confirm('关闭「' + name + '」并放弃未保存的修改？'))

export async function getRecent() {
  return (await listLocal<RecentProject>('projects')).sort((a, b) => b.openedAt - a.openedAt).slice(0, 12)
}

export async function rememberProject(file: ProjectFile) {
  await saveLocal('projects', { ...file, id: file.path ?? file.document.id, openedAt: Date.now() })
}
