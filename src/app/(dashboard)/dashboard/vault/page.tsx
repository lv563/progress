'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { stagger, fadeUp } from '@/lib/utils/motion'
import { FolderLock, Search, Plus, File, FileText, Key, Star, StarOff, Trash2 } from 'lucide-react'
import { GlassCard } from '@/components/ui/GlassCard'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { useVaultStore } from '@/stores/vault.store'
import { cn } from '@/lib/utils/cn'
import type { VaultItemType } from '@/types'

const TYPE_ICON: Record<VaultItemType, typeof File> = {
  document:   File,
  note:       FileText,
  credential: Key,
  link:       File,
  image:      File,
}


export default function VaultPage() {
  const { folders, items, toggleStar, deleteItem, searchItems, getFolderItems, addItem } = useVaultStore()
  const [query, setQuery] = useState('')
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null)
  const [addModal, setAddModal] = useState(false)
  const [noteModal, setNoteModal] = useState<string | null>(null)
  const [newItem, setNewItem] = useState({ title: '', type: 'note' as VaultItemType, content: '', folderId: '' })

  const displayItems = query
    ? searchItems(query)
    : selectedFolder
    ? getFolderItems(selectedFolder)
    : items

  const noteItem = items.find(i => i.id === noteModal)

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-5">
      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink flex items-center gap-2">
          <FolderLock size={24} className="text-warn" /> Bóveda
        </h1>
        <Button onClick={() => setAddModal(true)} variant="glow" size="sm">
          <Plus size={14} /> Agregar
        </Button>
      </motion.div>

      {/* Search */}
      <motion.div variants={fadeUp}>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar documentos, notas, credenciales..."
            className="w-full h-10 rounded-xl bg-fill border border-line text-sm text-ink placeholder-muted pl-9 pr-3 focus:outline-none focus:border-brand/50 transition-colors"
          />
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Folder sidebar */}
        <motion.div variants={fadeUp} className="lg:col-span-1">
          <GlassCard className="p-4" animate={false}>
            <h3 className="text-xs font-semibold text-muted mb-3">Carpetas</h3>
            <div className="space-y-1">
              <button
                onClick={() => setSelectedFolder(null)}
                className={cn('w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all', !selectedFolder ? 'bg-brand/15 text-brand' : 'text-muted hover:bg-fill hover:text-ink-2')}
              >
                <FolderLock size={14} />
                <span>Todo</span>
                <span className="ml-auto text-xs text-muted">{items.length}</span>
              </button>
              {folders.map(f => (
                <button
                  key={f.id}
                  onClick={() => setSelectedFolder(f.id === selectedFolder ? null : f.id)}
                  className={cn('w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all', selectedFolder === f.id ? 'text-ink' : 'text-muted hover:bg-fill hover:text-ink-2')}
                  style={selectedFolder === f.id ? { background: `color-mix(in srgb, ${f.color} 8%, transparent)` } : undefined}
                >
                  <span>{f.icon}</span>
                  <span>{f.name}</span>
                  <span className="ml-auto text-xs text-muted">{getFolderItems(f.id).length}</span>
                </button>
              ))}
            </div>

            {/* Starred */}
            <div className="mt-4 pt-4 border-t border-line">
              <h3 className="text-xs font-semibold text-muted mb-2">Favoritos</h3>
              {items.filter(i => i.starred).map(i => (
                <button key={i.id} onClick={() => setNoteModal(i.id)} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs text-muted hover:text-ink-2 hover:bg-fill transition-all text-left">
                  <Star size={10} className="text-warn shrink-0" />
                  <span className="truncate">{i.title}</span>
                </button>
              ))}
            </div>
          </GlassCard>
        </motion.div>

        {/* Items grid */}
        <motion.div variants={fadeUp} className="lg:col-span-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AnimatePresence>
              {displayItems.map(item => {
                const Icon = TYPE_ICON[item.type]

                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                  >
                    <GlassCard
                      className="p-4 cursor-pointer"
                      hoverable
                      animate={false}
                      onClick={() => item.type === 'note' && setNoteModal(item.id)}
                    >
                      <div className="flex items-start gap-3">
                        <div className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                          item.type === 'document' ? 'bg-brand/15' :
                          item.type === 'credential' ? 'bg-warn/15' :
                          item.type === 'note' ? 'bg-info/15' : 'bg-fill'
                        )}>
                          <Icon size={16} className="text-muted" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{item.title}</p>
                          {item.type === 'credential' && item.username && (
                            <p className="text-xs text-muted mt-0.5">{item.username}</p>
                          )}
                          {item.type === 'note' && item.content && (
                            <p className="text-xs text-muted mt-0.5 line-clamp-2">{item.content}</p>
                          )}
                          <div className="flex items-center gap-1 flex-wrap mt-1.5">
                            {item.tags.slice(0, 2).map(t => (
                              <Badge key={t} variant="outline" size="sm">#{t}</Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-line">
                        <span className="text-xs text-muted">
                          {new Date(item.updatedAt).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                        </span>
                        <div className="flex items-center gap-1 ml-auto">
                          <button aria-label={item.starred ? 'Quitar de favoritos' : 'Marcar como favorito'}
                            onClick={e => { e.stopPropagation(); toggleStar(item.id) }}
                            className={cn('p-1 transition-colors', item.starred ? 'text-warn' : 'text-muted hover:text-warn')}
                          >
                            {item.starred ? <Star size={12} /> : <StarOff size={12} />}
                          </button>
                          <button aria-label="Eliminar"
                            onClick={e => { e.stopPropagation(); deleteItem(item.id) }}
                            className="p-1 text-muted hover:text-danger transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </GlassCard>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>

          {displayItems.length === 0 && (
            <div className="text-center py-12 text-muted">
              <FolderLock size={32} className="mx-auto mb-2 opacity-40" />
              <p>{query ? `Sin resultados para "${query}"` : 'Esta carpeta está vacía'}</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Note viewer */}
      <Modal open={!!noteModal} onClose={() => setNoteModal(null)} title={noteItem?.title} size="lg">
        <div className="min-h-32">
          <p className="text-sm text-ink-2 whitespace-pre-wrap leading-relaxed">
            {noteItem?.content ?? 'Sin contenido'}
          </p>
        </div>
      </Modal>

      {/* Add item Modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Agregar a la bóveda">
        <div className="space-y-4">
          <p className="text-sm text-warn">Lo que guardes aquí no está cifrado. No escribas contraseñas ni números de documentos.</p>
          <div>
            <label className="text-sm text-muted font-medium block mb-1.5">Tipo</label>
            <div className="flex gap-2">
              {(['note', 'document', 'credential'] as VaultItemType[]).map(t => (
                <button key={t} onClick={() => setNewItem(i => ({ ...i, type: t }))}
                  className={cn('px-3 py-1 rounded-lg text-xs first-letter:uppercase transition-all', newItem.type === t ? 'bg-brand/15 text-brand border border-brand/30' : 'bg-card border border-line shadow-sm text-muted')}>
                  {{ note: 'Nota', document: 'Documento', credential: 'Cuenta' }[t as 'note' | 'document' | 'credential']}
                </button>
              ))}
            </div>
          </div>
          <Input label="Título" value={newItem.title} onChange={e => setNewItem(i => ({ ...i, title: e.target.value }))} placeholder="Nombre del elemento..." />
          <div>
            <label className="text-sm text-muted font-medium block mb-1.5">Carpeta</label>
            <select value={newItem.folderId} onChange={e => setNewItem(i => ({ ...i, folderId: e.target.value }))} className="w-full h-10 rounded-xl bg-fill border border-line text-sm text-ink px-3 focus:outline-none">
              <option value="">Sin carpeta</option>
              {folders.map(f => <option key={f.id} value={f.id}>{f.icon} {f.name}</option>)}
            </select>
          </div>
          {(newItem.type === 'note') && (
            <div>
              <label className="text-sm text-muted font-medium block mb-1.5">Contenido</label>
              <textarea value={newItem.content} onChange={e => setNewItem(i => ({ ...i, content: e.target.value }))} rows={4} className="w-full rounded-xl bg-fill border border-line text-sm text-ink placeholder-muted px-3 py-2.5 focus:outline-none focus:border-brand/50 resize-none" placeholder="Escribe tu nota..." />
            </div>
          )}
          <div className="flex gap-3 justify-end">
            <Button variant="ghost" onClick={() => setAddModal(false)}>Cancelar</Button>
            <Button variant="glow" onClick={() => {
              if (!newItem.title) return
              addItem({ ...newItem, folderId: newItem.folderId || undefined, tags: [], encrypted: false, starred: false })
              setAddModal(false)
              setNewItem({ title: '', type: 'note', content: '', folderId: '' })
            }}>Guardar</Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  )
}
