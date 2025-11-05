-- Add indexes to improve query performance for journal entries
CREATE INDEX IF NOT EXISTS idx_journal_entries_user_date 
ON journal_entries(user_id, date DESC);

CREATE INDEX IF NOT EXISTS idx_journal_entries_created_at 
ON journal_entries(created_at DESC);

-- Add indexes for quick_fix_library table to speed up queries
CREATE INDEX IF NOT EXISTS idx_quick_fix_library_active 
ON quick_fix_library(is_active) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_quick_fix_library_display 
ON quick_fix_library(is_active, display_order);

-- ANALYZE to update query planner statistics for better query optimization
ANALYZE journal_entries;
ANALYZE quick_fix_library;