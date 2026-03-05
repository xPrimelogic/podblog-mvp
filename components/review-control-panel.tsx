'use client'

import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  FileEdit,
  Send,
  CheckCircle2,
  XCircle,
  Globe,
  RotateCcw,
  MessageSquare,
  History,
  Save,
  X,
  ChevronDown,
  ChevronUp,
  Clock,
  AlertTriangle,
} from 'lucide-react'

interface ReviewNote {
  id: string
  text: string
  status_from: string
  status_to: string
  created_at: string
  user_email: string
}

interface RevisionEntry {
  revision: number
  title: string
  content: string
  word_count: number
  saved_at: string
  user_email: string
}

interface Article {
  id: string
  title: string
  content: string | null
  transcript: string | null
  status: string
  review_status?: string
  review_notes?: ReviewNote[]
  revision_history?: RevisionEntry[]
  current_revision?: number
  reviewed_at?: string
  approved_at?: string
  published_at?: string
  error_message: string | null
  word_count: number | null
  created_at: string
  processing_started_at: string | null
  processing_completed_at: string | null
  social_content?: any
  newsletter_html?: string | null
  timestamps?: any
  quote_cards?: any[]
}

interface ReviewControlPanelProps {
  article: Article
  onArticleUpdate: (article: Article) => void
}

type ReviewStatus = 'draft' | 'in_review' | 'approved' | 'published' | 'rejected'

const STATUS_CONFIG: Record<ReviewStatus, {
  label: string
  color: string
  bgColor: string
  borderColor: string
  icon: React.ElementType
}> = {
  draft: {
    label: 'Bozza',
    color: 'text-gray-700',
    bgColor: 'bg-gray-100',
    borderColor: 'border-gray-200',
    icon: FileEdit,
  },
  in_review: {
    label: 'In Revisione',
    color: 'text-blue-700',
    bgColor: 'bg-blue-100',
    borderColor: 'border-blue-200',
    icon: Send,
  },
  approved: {
    label: 'Approvato',
    color: 'text-green-700',
    bgColor: 'bg-green-100',
    borderColor: 'border-green-200',
    icon: CheckCircle2,
  },
  published: {
    label: 'Pubblicato',
    color: 'text-purple-700',
    bgColor: 'bg-purple-100',
    borderColor: 'border-purple-200',
    icon: Globe,
  },
  rejected: {
    label: 'Rifiutato',
    color: 'text-red-700',
    bgColor: 'bg-red-100',
    borderColor: 'border-red-200',
    icon: XCircle,
  },
}

const TRANSITIONS: Record<ReviewStatus, { status: ReviewStatus; label: string; variant: 'default' | 'outline' | 'destructive' }[]> = {
  draft: [
    { status: 'in_review', label: 'Invia in Revisione', variant: 'default' },
  ],
  in_review: [
    { status: 'approved', label: 'Approva', variant: 'default' },
    { status: 'rejected', label: 'Rifiuta', variant: 'destructive' },
    { status: 'draft', label: 'Torna a Bozza', variant: 'outline' },
  ],
  approved: [
    { status: 'published', label: 'Pubblica', variant: 'default' },
    { status: 'in_review', label: 'Rimanda in Revisione', variant: 'outline' },
  ],
  rejected: [
    { status: 'draft', label: 'Torna a Bozza', variant: 'outline' },
    { status: 'in_review', label: 'Reinvia in Revisione', variant: 'default' },
  ],
  published: [
    { status: 'draft', label: 'Ritira (Torna a Bozza)', variant: 'outline' },
  ],
}

export function ReviewControlPanel({ article, onArticleUpdate }: ReviewControlPanelProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(article.title)
  const [editContent, setEditContent] = useState(article.content || '')
  const [noteText, setNoteText] = useState('')
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [pendingTransition, setPendingTransition] = useState<ReviewStatus | null>(null)
  const [loading, setLoading] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [showNotes, setShowNotes] = useState(false)
  const [savingContent, setSavingContent] = useState(false)
  const [selectedRevision, setSelectedRevision] = useState<RevisionEntry | null>(null)

  const currentStatus = (article.review_status || 'draft') as ReviewStatus
  const statusConfig = STATUS_CONFIG[currentStatus]
  const StatusIcon = statusConfig.icon
  const transitions = TRANSITIONS[currentStatus] || []
  const notes = Array.isArray(article.review_notes) ? article.review_notes : []
  const revisions = Array.isArray(article.revision_history) ? article.revision_history : []

  const handleStatusChange = useCallback(async (newStatus: ReviewStatus) => {
    if (showNoteInput && pendingTransition === newStatus) {
      // User is confirming with a note
      setLoading(true)
      try {
        const response = await fetch(`/api/article/${article.id}/review`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            review_status: newStatus,
            note: noteText.trim() || undefined,
          }),
        })
        const data = await response.json()
        if (data.success) {
          onArticleUpdate(data.article)
          setNoteText('')
          setShowNoteInput(false)
          setPendingTransition(null)
        } else {
          alert('Errore: ' + (data.error || 'Errore sconosciuto'))
        }
      } catch {
        alert('Errore nella comunicazione con il server')
      } finally {
        setLoading(false)
      }
    } else {
      // Show note input before confirming
      setPendingTransition(newStatus)
      setShowNoteInput(true)
    }
  }, [article.id, noteText, onArticleUpdate, pendingTransition, showNoteInput])

  const handleSaveContent = async () => {
    setSavingContent(true)
    try {
      const response = await fetch(`/api/article/${article.id}/content`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle !== article.title ? editTitle : undefined,
          content: editContent !== article.content ? editContent : undefined,
        }),
      })
      const data = await response.json()
      if (data.success) {
        onArticleUpdate(data.article)
        setIsEditing(false)
      } else {
        alert('Errore: ' + (data.error || 'Errore sconosciuto'))
      }
    } catch {
      alert('Errore nel salvataggio')
    } finally {
      setSavingContent(false)
    }
  }

  const handleRestoreRevision = async (revision: RevisionEntry) => {
    if (!confirm(`Vuoi ripristinare la revisione #${revision.revision}? Il contenuto attuale verrà salvato come nuova revisione.`)) {
      return
    }
    setSavingContent(true)
    try {
      const response = await fetch(`/api/article/${article.id}/content`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: revision.title,
          content: revision.content,
        }),
      })
      const data = await response.json()
      if (data.success) {
        onArticleUpdate(data.article)
        setSelectedRevision(null)
        setShowHistory(false)
      } else {
        alert('Errore: ' + (data.error || 'Errore sconosciuto'))
      }
    } catch {
      alert('Errore nel ripristino')
    } finally {
      setSavingContent(false)
    }
  }

  const cancelNoteInput = () => {
    setShowNoteInput(false)
    setPendingTransition(null)
    setNoteText('')
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Status progress bar
  const statusOrder: ReviewStatus[] = ['draft', 'in_review', 'approved', 'published']
  const currentStepIndex = statusOrder.indexOf(currentStatus === 'rejected' ? 'draft' : currentStatus)

  return (
    <div className="space-y-4">
      {/* Status Header */}
      <div className={`rounded-xl border ${statusConfig.borderColor} ${statusConfig.bgColor} p-4`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <StatusIcon className={`h-5 w-5 ${statusConfig.color}`} />
            <span className={`font-semibold ${statusConfig.color}`}>{statusConfig.label}</span>
            {currentStatus === 'rejected' && (
              <Badge variant="destructive" className="gap-1">
                <AlertTriangle className="h-3 w-3" />
                Necessita modifiche
              </Badge>
            )}
          </div>
          <span className="text-sm text-gray-500">
            Rev. {article.current_revision || 1}
          </span>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center gap-1 mb-4">
          {statusOrder.map((step, i) => {
            const isCompleted = i < currentStepIndex
            const isCurrent = i === currentStepIndex
            const config = STATUS_CONFIG[step]
            return (
              <div key={step} className="flex-1">
                <div
                  className={`h-2 rounded-full transition-colors ${
                    isCompleted
                      ? 'bg-green-500'
                      : isCurrent
                        ? currentStatus === 'rejected' ? 'bg-red-400' : 'bg-blue-500'
                        : 'bg-gray-300'
                  }`}
                />
                <span className={`text-xs mt-1 block text-center ${isCurrent ? 'font-medium text-gray-900' : 'text-gray-500'}`}>
                  {config.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Timestamps */}
        <div className="flex flex-wrap gap-4 text-xs text-gray-600">
          {article.reviewed_at && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> Revisione: {formatDate(article.reviewed_at)}
            </span>
          )}
          {article.approved_at && (
            <span className="flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Approvato: {formatDate(article.approved_at)}
            </span>
          )}
          {article.published_at && (
            <span className="flex items-center gap-1">
              <Globe className="h-3 w-3" /> Pubblicato: {formatDate(article.published_at)}
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        {transitions.map((t) => (
          <Button
            key={t.status}
            variant={t.variant}
            size="sm"
            onClick={() => handleStatusChange(t.status)}
            disabled={loading}
            className={t.variant === 'default' ? 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white' : ''}
          >
            {STATUS_CONFIG[t.status].icon && (() => {
              const Icon = STATUS_CONFIG[t.status].icon
              return <Icon className="h-4 w-4 mr-1" />
            })()}
            {t.label}
          </Button>
        ))}

        <div className="flex-1" />

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setIsEditing(!isEditing)
            if (!isEditing) {
              setEditTitle(article.title)
              setEditContent(article.content || '')
            }
          }}
          disabled={currentStatus === 'published'}
        >
          <FileEdit className="h-4 w-4 mr-1" />
          {isEditing ? 'Annulla Modifica' : 'Modifica'}
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowNotes(!showNotes)}
        >
          <MessageSquare className="h-4 w-4 mr-1" />
          Note ({notes.length})
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowHistory(!showHistory)}
        >
          <History className="h-4 w-4 mr-1" />
          Cronologia ({revisions.length})
        </Button>
      </div>

      {/* Note Input for Status Transition */}
      {showNoteInput && pendingTransition && (
        <div className="bg-white border rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <MessageSquare className="h-4 w-4 text-gray-500" />
            <span className="font-medium text-sm">
              Nota per transizione: {STATUS_CONFIG[currentStatus].label} → {STATUS_CONFIG[pendingTransition].label}
            </span>
          </div>
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Aggiungi una nota (opzionale)..."
            className="w-full border rounded-lg p-3 text-sm resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            rows={3}
          />
          <div className="flex gap-2 mt-3">
            <Button
              size="sm"
              onClick={() => handleStatusChange(pendingTransition)}
              disabled={loading}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
            >
              {loading ? 'Salvando...' : 'Conferma'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={cancelNoteInput}
              disabled={loading}
            >
              Annulla
            </Button>
          </div>
        </div>
      )}

      {/* Inline Editor */}
      {isEditing && (
        <div className="bg-white border rounded-xl p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Titolo</label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full border rounded-lg px-4 py-2 text-lg font-semibold focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Contenuto
              <span className="text-gray-400 font-normal ml-2">
                ({editContent.split(/\s+/).filter(Boolean).length} parole)
              </span>
            </label>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full border rounded-lg px-4 py-3 text-sm font-mono resize-y focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              rows={20}
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleSaveContent}
              disabled={savingContent || (editTitle === article.title && editContent === article.content)}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
            >
              <Save className="h-4 w-4 mr-1" />
              {savingContent ? 'Salvando...' : 'Salva Modifiche'}
            </Button>
            <Button
              variant="outline"
              onClick={() => setIsEditing(false)}
              disabled={savingContent}
            >
              <X className="h-4 w-4 mr-1" />
              Annulla
            </Button>
          </div>
        </div>
      )}

      {/* Notes Panel */}
      {showNotes && (
        <div className="bg-white border rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Note di Revisione
            </h3>
            <Button variant="ghost" size="sm" onClick={() => setShowNotes(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          {notes.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">Nessuna nota ancora</p>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {[...notes].reverse().map((note) => (
                <div key={note.id} className="border-l-2 border-purple-300 pl-3 py-1">
                  <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                    <Badge variant="outline" className="text-xs py-0">
                      {STATUS_CONFIG[note.status_from as ReviewStatus]?.label || note.status_from}
                      {' → '}
                      {STATUS_CONFIG[note.status_to as ReviewStatus]?.label || note.status_to}
                    </Badge>
                    <span>{formatDate(note.created_at)}</span>
                  </div>
                  <p className="text-sm text-gray-700">{note.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Revision History Panel */}
      {showHistory && (
        <div className="bg-white border rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold flex items-center gap-2">
              <History className="h-4 w-4" />
              Cronologia Revisioni
            </h3>
            <Button variant="ghost" size="sm" onClick={() => { setShowHistory(false); setSelectedRevision(null) }}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          {revisions.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">Nessuna revisione precedente</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {[...revisions].reverse().map((rev) => (
                <div
                  key={rev.revision}
                  className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                    selectedRevision?.revision === rev.revision
                      ? 'border-purple-300 bg-purple-50'
                      : 'hover:bg-gray-50'
                  }`}
                  onClick={() => setSelectedRevision(
                    selectedRevision?.revision === rev.revision ? null : rev
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        Rev. {rev.revision}
                      </Badge>
                      <span className="text-sm font-medium truncate max-w-[200px]">
                        {rev.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        {rev.word_count} parole
                      </span>
                      {selectedRevision?.revision === rev.revision ? (
                        <ChevronUp className="h-4 w-4 text-gray-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-gray-400" />
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-gray-500">{formatDate(rev.saved_at)}</span>

                  {selectedRevision?.revision === rev.revision && (
                    <div className="mt-3 space-y-2">
                      <div className="bg-gray-50 rounded-lg p-3 max-h-40 overflow-y-auto">
                        <pre className="text-xs text-gray-700 whitespace-pre-wrap">{rev.content?.substring(0, 500)}...</pre>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleRestoreRevision(rev)
                        }}
                        disabled={savingContent}
                      >
                        <RotateCcw className="h-3 w-3 mr-1" />
                        Ripristina questa versione
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
