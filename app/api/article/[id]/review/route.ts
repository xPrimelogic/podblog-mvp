import { createServerClient } from '@/lib/supabase/client'
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

const VALID_STATUSES = ['draft', 'in_review', 'approved', 'published', 'rejected'] as const
type ReviewStatus = typeof VALID_STATUSES[number]

const VALID_TRANSITIONS: Record<ReviewStatus, ReviewStatus[]> = {
  draft: ['in_review'],
  in_review: ['approved', 'rejected', 'draft'],
  approved: ['published', 'in_review'],
  rejected: ['draft', 'in_review'],
  published: ['draft'],
}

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
  const { review_status, note } = body

  if (!review_status || !VALID_STATUSES.includes(review_status)) {
    return NextResponse.json({ error: 'Stato non valido' }, { status: 400 })
  }

  // Fetch current article
  const { data: article, error: fetchError } = await supabase
    .from('articles')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !article) {
    return NextResponse.json({ error: 'Articolo non trovato' }, { status: 404 })
  }

  // Validate status transition
  const currentStatus = (article.review_status || 'draft') as ReviewStatus
  const allowedTransitions = VALID_TRANSITIONS[currentStatus] || []
  if (!allowedTransitions.includes(review_status as ReviewStatus)) {
    return NextResponse.json({
      error: `Transizione non valida: ${currentStatus} → ${review_status}`,
      allowed: allowedTransitions,
    }, { status: 400 })
  }

  // Build update
  const now = new Date().toISOString()
  const existingNotes = Array.isArray(article.review_notes) ? article.review_notes : []
  const update: Record<string, unknown> = {
    review_status,
    updated_at: now,
  }

  if (review_status === 'in_review') {
    update.reviewed_at = now
  } else if (review_status === 'approved') {
    update.approved_at = now
  } else if (review_status === 'published') {
    update.published_at = now
  }

  // Add note to history
  if (note) {
    update.review_notes = [
      ...existingNotes,
      {
        id: crypto.randomUUID(),
        text: note,
        status_from: currentStatus,
        status_to: review_status,
        created_at: now,
        user_email: user.email,
      },
    ]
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

// GET review history/notes for an article
export async function GET(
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

  const { data: article, error } = await supabase
    .from('articles')
    .select('id, review_status, review_notes, revision_history, current_revision, reviewed_at, approved_at, published_at')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error || !article) {
    return NextResponse.json({ error: 'Articolo non trovato' }, { status: 404 })
  }

  return NextResponse.json(article)
}
