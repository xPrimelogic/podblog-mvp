import { createServerClient } from '@/lib/supabase/client'
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

// Save edited article content with revision tracking
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const cookieStore = await cookies()
  const supabase = createServerClient(cookieStore)
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
  }

  const body = await request.json()
  const { title, content } = body

  if (!title && !content) {
    return NextResponse.json({ error: 'Nessuna modifica fornita' }, { status: 400 })
  }

  // Fetch current article to save revision
  const { data: article, error: fetchError } = await supabase
    .from('articles')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !article) {
    return NextResponse.json({ error: 'Articolo non trovato' }, { status: 404 })
  }

  const now = new Date().toISOString()
  const currentRevision = article.current_revision || 1
  const existingHistory = Array.isArray(article.revision_history) ? article.revision_history : []

  // Save current version to revision history before overwriting
  const revisionEntry = {
    revision: currentRevision,
    title: article.title,
    content: article.content,
    word_count: article.word_count,
    saved_at: now,
    user_email: user.email,
  }

  const newContent = content || article.content
  const newWordCount = newContent ? newContent.split(/\s+/).filter(Boolean).length : article.word_count

  const update: Record<string, unknown> = {
    title: title || article.title,
    content: newContent,
    word_count: newWordCount,
    current_revision: currentRevision + 1,
    revision_history: [...existingHistory, revisionEntry],
    updated_at: now,
  }

  // If article was approved/published, editing resets to draft
  if (article.review_status === 'approved' || article.review_status === 'published') {
    update.review_status = 'draft'
  }

  const { data: updated, error: updateError } = await supabase
    .from('articles')
    .update(update)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, article: updated })
}
