import { produce } from 'immer'
import { create } from 'zustand'
import { appendSnapshot, type History } from '../../store/historyMiddleware'
import { isGbSign, isMainSign, isStationSign, isWallSign, type GbSignDoc, type MainSignDoc, type StationSignDoc, type StudioDocument, type WallSignDoc } from '../types/studio'

export interface StudioTab extends History<StudioDocument> {
  key: string
  document: StudioDocument
  savedDocument?: StudioDocument
  path?: string
}

export type StudioView = 'home' | 'templates' | 'editor'

interface StudioState {
  view: StudioView
  tabs: StudioTab[]
  activeKey?: string
  show: (view: StudioView) => void
  openDoc: (document: StudioDocument, file?: { path?: string }) => void
  activate: (key: string) => void
  close: (key: string) => void
  markSaved: (key: string, document: StudioDocument, path?: string) => void
  editMain: (mutate: (draft: MainSignDoc) => void) => void
  editWall: (mutate: (draft: WallSignDoc) => void) => void
  editStation: (mutate: (draft: StationSignDoc) => void) => void
  editGb: (mutate: (draft: GbSignDoc) => void) => void
  replaceActiveDoc: (document: StudioDocument) => void
  undo: () => void
  redo: () => void
}

export const activeStudioTab = (state: Pick<StudioState, 'activeKey' | 'tabs'>) =>
  state.tabs.find((tab) => tab.key === state.activeKey)

export const useStudio = create<StudioState>((set) => {
  function updateActive(update: (tab: StudioTab) => StudioTab) {
    set((state) => ({ tabs: state.tabs.map((tab) => tab.key === state.activeKey ? update(tab) : tab) }))
  }

  function editGeneric(mutate: (draft: StudioDocument) => void) {
    updateActive((tab) => {
      const next = produce(tab.document, mutate)
      if (next === tab.document) return tab
      return {
        ...tab,
        document: next,
        past: appendSnapshot(tab.past, tab.document),
        future: [],
      }
    })
  }

  return {
    view: 'home',
    tabs: [],
    show: (view) => set({ view }),
    openDoc: (document, file) => set((state) => {
      const existing = file?.path && state.tabs.find((tab) => tab.path === file.path)
      if (existing) return { view: 'editor', activeKey: existing.key }
      const key = crypto.randomUUID()
      return {
        view: 'editor',
        activeKey: key,
        tabs: [...state.tabs, { key, document, savedDocument: file ? document : undefined, path: file?.path, past: [], future: [] }],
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
    editMain: (mutate) => editGeneric((draft) => { if (isMainSign(draft)) mutate(draft) }),
    editWall: (mutate) => editGeneric((draft) => { if (isWallSign(draft)) mutate(draft) }),
    editStation: (mutate) => editGeneric((draft) => { if (isStationSign(draft)) mutate(draft) }),
    editGb: (mutate) => editGeneric((draft) => { if (isGbSign(draft)) mutate(draft) }),
    replaceActiveDoc: (document) => updateActive((tab) => ({
      ...tab,
      document,
      past: appendSnapshot(tab.past, tab.document),
      future: [],
    })),
    undo: () => updateActive((tab) => {
      const previous = tab.past.at(-1)
      if (!previous) return tab
      return { ...tab, document: previous, past: tab.past.slice(0, -1), future: appendSnapshot(tab.future, tab.document) }
    }),
    redo: () => updateActive((tab) => {
      const next = tab.future.at(-1)
      if (!next) return tab
      return { ...tab, document: next, past: appendSnapshot(tab.past, tab.document), future: tab.future.slice(0, -1) }
    }),
  }
})
