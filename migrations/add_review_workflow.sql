-- Review Workflow Migration
-- Adds review status tracking, revision history, and approval workflow to articles

-- Add review workflow columns to articles table
ALTER TABLE articles ADD COLUMN IF NOT EXISTS review_status TEXT DEFAULT 'draft' CHECK (review_status IN ('draft', 'in_review', 'approved', 'published', 'rejected'));
ALTER TABLE articles ADD COLUMN IF NOT EXISTS review_notes JSONB DEFAULT '[]'::jsonb;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS published_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS revision_history JSONB DEFAULT '[]'::jsonb;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS current_revision INTEGER DEFAULT 1;

-- Create index for review status queries
CREATE INDEX IF NOT EXISTS idx_articles_review_status ON articles(review_status);
CREATE INDEX IF NOT EXISTS idx_articles_user_review ON articles(user_id, review_status);

-- Update existing completed articles to 'draft' review status
UPDATE articles SET review_status = 'draft' WHERE status = 'completed' AND review_status IS NULL;
