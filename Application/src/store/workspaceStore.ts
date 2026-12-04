import { produce } from 'immer'
import { create } from 'zustand'
import type { SceneNode, SignDocument } from '../types/document'
import { appendSnapshot, type History } from './historyMiddleware'

export interface DocumentTab extends History<SignDocument> {
  key: string
  document: SignDocument
  savedDocument?: SignDocument
  path?: string
  selection: string[]
}

export type WorkspaceView = 'home' | 'templates' | 'editor'
interface Workspace {
  view: WorkspaceView
  tabs: DocumentTab[]
  activeKey?: string
  show: (view: WorkspaceView) => void
  open: (document: SignDocument, file?: { path?: string }) => void
  activate: (key: string) => void
  close: (key: string) => void
  markSaved: (key: string, document: SignDocument, path?: string) => void
  select: (ids: string[]) => void
  edit: (mutate: (draft: SignDocument) => void) => void
  add: (nodes: SceneNode[]) => void
  begin: () => void
  commit: () => void
  cancel: () => void
  undo: () => void
  redo: () => void
}

function retainSelection(selection: string[], document: SignDocument) {
  const ids = new Set(document.nodes.map((node) => node.id))
  return selection.filter((id) => ids.has(id))
}

export const activeTab = (state: Pick<Workspace, 'activeKey' | 'tabs'>) =>
  state.tabs.find((tab) => tab.key === state.activeKey)

export const useWorkspace = create<Workspace>((set, get) => {
  function updateTab(update: (tab: DocumentTab) => DocumentTab) {
    set((state) => ({ tabs: state.tabs.map((tab) => tab.key === state.activeKey ? update(tab) : tab) }))
  }

  return {
    view: 'home', tabs: [],
    show: (view) => set({ view }),
    open: (document, file) => set((state) => {
      const existing = file?.path && state.tabs.find((tab) => tab.path === file.path)
      if (existing) return { view: 'editor', activeKey: existing.key }
      const key = crypto.randomUUID()
      return {
        view: 'editor', activeKey: key,
        tabs: [...state.tabs, { key, document, savedDocument: file ? document : undefined,
          path: file?.path, past: [], future: [], selection: [] }],
      }
    }),
    activate: (activeKey) => set({ activeKey, view: 'editor' }),
    close: (key) => set((state) => {
      const index = state.tabs.findIndex((tab) => tab.key === key)
      const tabs = state.tabs.filter((tab) => tab.key !== key)
      if (key !== state.activeKey) return { tabs }
      const next = tabs[Math.min(index, tabs.length - 1)]
      return { tabs, activeKey: next?.key, view: next ? state.view : 'home' }
    }),
    markSaved: (key, savedDocument, path) => set((state) => ({
      tabs: state.tabs.map((tab) => tab.key === key ? { ...tab, savedDocument, path } : tab),
    })),
    select: (selection) => updateTab((tab) => ({ ...tab, selection: retainSelection(selection, tab.document) })),
    edit: (mutate) => updateTab((tab) => {
      const document = produce(tab.document, mutate)
      if (document === tab.document) return tab
      return {
        ...tab, document, selection: retainSelection(tab.selection, document),
        past: tab.transactionStart ? tab.past : appendSnapshot(tab.past, tab.document),
        future: tab.transactionStart ? tab.future : [],
      }
    }),
    add: (nodes) => {
      get().edit((draft) => { draft.nodes.push(...nodes) })
      get().select(nodes.map((node) => node.id))
    },
    begin: () => updateTab((tab) => tab.transactionStart ? tab : { ...tab, transactionStart: tab.document }),
    commit: () => updateTab((tab) => {
      if (!tab.transactionStart) return tab
      if (tab.transactionStart === tab.document) return { ...tab, transactionStart: undefined }
      return { ...tab, transactionStart: undefined, past: appendSnapshot(tab.past, tab.transactionStart), future: [] }
    }),
    cancel: () => updateTab((tab) => tab.transactionStart
      ? { ...tab, document: tab.transactionStart, selection: retainSelection(tab.selection, tab.transactionStart), transactionStart: undefined }
      : tab),
    undo: () => {
      get().commit()
      updateTab((tab) => {
        const document = tab.past.at(-1)
        if (!document) return tab
        return { ...tab, document, selection: retainSelection(tab.selection, document),
          past: tab.past.slice(0, -1), future: appendSnapshot(tab.future, tab.document) }
      })
    },
    redo: () => {
      get().commit()
      updateTab((tab) => {
        const document = tab.future.at(-1)
        if (!document) return tab
        return { ...tab, document, selection: retainSelection(tab.selection, document),
          past: appendSnapshot(tab.past, tab.document), future: tab.future.slice(0, -1) }
      })
    },
  }
})
