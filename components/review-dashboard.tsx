'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  FileText,
  FileEdit,
  Send,
  CheckCircle2,
  Globe,
  XCircle,
  Calendar,
  Clock,
  ArrowRight,
  Filter,
  Search,
} from 'lucide-react'

type ReviewStatus = 'all' | 'draft' | 'in_review' | 'approved' | 'published' | 'rejected'

interface Article {
  id: string
  title: string
  content: string | null
  status: string
  review_status?: string
  word_count?: number
  created_at: string
  updated_at?: string
  review_notes?: any[]
  current_revision?: number
}

interface ReviewDashboardProps {
  articles: Article[]
}

const STATUS_FILTERS: { value: ReviewStatus; label: string; icon: React.ElementType }[] = [
  { value: 'all', label: 'Tutti', icon: FileText },
  { value: 'draft', label: 'Bozze', icon: FileEdit },
  { value: 'in_review', label: 'In Revisione', icon: Send },
  { value: 'approved', label: 'Approvati', icon: CheckCircle2 },
  { value: 'published', label: 'Pubblicati', icon: Globe },
  { value: 'rejected', label: 'Rifiutati', icon: XCircle },
]

const REVIEW_STATUS_BADGE: Record<string, { label: string; className: string; icon: React.ElementType }> = {
  draft: { label: 'Bozza', className: 'bg-gray-100 text-gray-700 border-gray-200', icon: FileEdit },
  in_review: { label: 'In Revisione', className: 'bg-blue-100 text-blue-700 border-blue-200', icon: Send },
  approved: { label: 'Approvato', className: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle2 },
  published: { label: 'Pubblicato', className: 'bg-purple-100 text-purple-700 border-purple-200', icon: Globe },
  rejected: { label: 'Rifiutato', className: 'bg-red-100 text-red-700 border-red-200', icon: XCircle },
}

export function ReviewDashboard({ articles }: ReviewDashboardProps) {
  const [filter, setFilter] = useState<ReviewStatus>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const filteredArticles = articles.filter(article => {
    const reviewStatus = article.review_status || 'draft'
    const matchesFilter = filter === 'all' || reviewStatus === filter
    const matchesSearch = !searchQuery || article.title.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const getReviewBadge = (status: string) => {
    const config = REVIEW_STATUS_BADGE[status] || REVIEW_STATUS_BADGE.draft
    const Icon = config.icon
    return (
      <Badge variant="default" className={`${config.className} gap-1.5`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca articoli..."
              className="w-full pl-10 pr-4 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* Status Filters */}
          <div className="flex items-center gap-1 flex-wrap">
            <Filter className="h-4 w-4 text-gray-400 mr-1" />
            {STATUS_FILTERS.map(({ value, label, icon: Icon }) => (
              <Button
                key={value}
                variant={filter === value ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter(value)}
                className={filter === value ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white' : ''}
              >
                <Icon className="h-3 w-3 mr-1" />
                {label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Articles List */}
      {filteredArticles.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {filter === 'all' ? 'Nessun articolo completato' : `Nessun articolo con stato "${STATUS_FILTERS.find(f => f.value === filter)?.label}"`}
          </h3>
          <p className="text-gray-600">
            {filter === 'all'
              ? 'Carica un podcast dalla dashboard per generare il tuo primo articolo'
              : 'Prova a cambiare il filtro per vedere altri articoli'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredArticles.map((article) => {
            const reviewStatus = article.review_status || 'draft'
            const notesCount = Array.isArray(article.review_notes) ? article.review_notes.length : 0

            return (
              <Link key={article.id} href={`/dashboard/article/${article.id}`}>
                <div className="group bg-white rounded-xl border border-gray-200 shadow-sm p-5 hover:shadow-lg hover:border-purple-200 transition-all duration-200 cursor-pointer">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="p-2 bg-purple-50 rounded-lg flex-shrink-0 group-hover:bg-purple-100 transition-colors">
                        <FileText className="h-5 w-5 text-purple-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 group-hover:text-purple-600 transition-colors line-clamp-1">
                          {article.title || 'Senza titolo'}
                        </h3>
                        <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(article.created_at).toLocaleDateString('it-IT', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          {article.word_count && (
                            <span className="flex items-center gap-1">
                              <FileText className="h-3.5 w-3.5" />
                              {article.word_count.toLocaleString('it-IT')} parole
                            </span>
                          )}
                          {(article.current_revision || 1) > 1 && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              Rev. {article.current_revision}
                            </span>
                          )}
                          {notesCount > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {notesCount} {notesCount === 1 ? 'nota' : 'note'}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 flex-shrink-0">
                      {getReviewBadge(reviewStatus)}
                      <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
