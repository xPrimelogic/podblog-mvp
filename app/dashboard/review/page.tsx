import { createServerClient } from '@/lib/supabase/client'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { ReviewDashboard } from '@/components/review-dashboard'
import {
  ClipboardCheck,
  FileEdit,
  Send,
  CheckCircle2,
  Globe,
  XCircle,
} from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function ReviewPage() {
  const cookieStore = await cookies()
  const supabase = createServerClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: articles } = await supabase
    .from('articles')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'completed')
    .order('updated_at', { ascending: false })

  const allArticles = articles || []

  // Count by review status
  const counts = {
    draft: allArticles.filter(a => !a.review_status || a.review_status === 'draft').length,
    in_review: allArticles.filter(a => a.review_status === 'in_review').length,
    approved: allArticles.filter(a => a.review_status === 'approved').length,
    published: allArticles.filter(a => a.review_status === 'published').length,
    rejected: allArticles.filter(a => a.review_status === 'rejected').length,
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-purple-900 to-blue-900 bg-clip-text text-transparent">
            Pannello di Revisione
          </h1>
          <ClipboardCheck className="h-8 w-8 text-purple-500" />
        </div>
        <p className="text-gray-600">
          Gestisci il flusso editoriale: rivedi, approva e pubblica i tuoi articoli
        </p>
      </div>

      {/* Status Summary Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <FileEdit className="h-4 w-4 text-gray-500" />
            <span className="text-sm font-medium text-gray-600">Bozze</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{counts.draft}</p>
        </div>
        <div className="bg-white rounded-xl border border-blue-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Send className="h-4 w-4 text-blue-500" />
            <span className="text-sm font-medium text-blue-600">In Revisione</span>
          </div>
          <p className="text-2xl font-bold text-blue-900">{counts.in_review}</p>
        </div>
        <div className="bg-white rounded-xl border border-green-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span className="text-sm font-medium text-green-600">Approvati</span>
          </div>
          <p className="text-2xl font-bold text-green-900">{counts.approved}</p>
        </div>
        <div className="bg-white rounded-xl border border-purple-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="h-4 w-4 text-purple-500" />
            <span className="text-sm font-medium text-purple-600">Pubblicati</span>
          </div>
          <p className="text-2xl font-bold text-purple-900">{counts.published}</p>
        </div>
        <div className="bg-white rounded-xl border border-red-200 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <XCircle className="h-4 w-4 text-red-500" />
            <span className="text-sm font-medium text-red-600">Rifiutati</span>
          </div>
          <p className="text-2xl font-bold text-red-900">{counts.rejected}</p>
        </div>
      </div>

      {/* Review Dashboard Client Component */}
      <ReviewDashboard articles={allArticles} />
    </div>
  )
}
