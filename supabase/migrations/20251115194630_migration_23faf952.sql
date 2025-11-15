-- Quiz System Tables
CREATE TABLE IF NOT EXISTS lesson_quizzes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    lesson_id UUID NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    passing_score NUMERIC(5, 2) DEFAULT 70.00, -- e.g., 70%
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    quiz_id UUID NOT NULL REFERENCES lesson_quizzes(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type TEXT NOT NULL DEFAULT 'multiple_choice', -- 'multiple_choice', 'true_false', 'short_answer'
    options JSONB, -- For multiple choice: [{"label": "A", "text": "Option 1"}, {"label": "B", "text": "Option 2"}]
    correct_answer TEXT NOT NULL,
    explanation TEXT,
    points INTEGER DEFAULT 1,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_attempts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    quiz_id UUID NOT NULL REFERENCES lesson_quizzes(id) ON DELETE CASCADE,
    score NUMERIC(5, 2) NOT NULL,
    total_points INTEGER NOT NULL,
    passed BOOLEAN NOT NULL,
    answers JSONB, -- Store user's answers: {"question_id": "user_answer"}
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    time_taken_seconds INTEGER
);

-- Certificate System Table
CREATE TABLE IF NOT EXISTS course_certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    issued_at TIMESTAMP WITH TIME ZONE NOT NULL,
    completion_percentage NUMERIC(5, 2) NOT NULL,
    total_lessons INT NOT NULL,
    certificate_number TEXT NOT NULL UNIQUE,
    pdf_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, course_id)
);

-- Drip Content / Scheduling
-- Add a column to course_lessons table
DO $$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_attribute WHERE attrelid = 'course_lessons'::regclass AND attname = 'release_days_after_enrollment') THEN
      ALTER TABLE course_lessons ADD COLUMN release_days_after_enrollment INTEGER;
   END IF;
END
$$;

-- RLS policies for the new tables
-- lesson_quizzes
ALTER TABLE lesson_quizzes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view published quizzes" ON lesson_quizzes;
CREATE POLICY "Users can view published quizzes" ON lesson_quizzes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can manage quizzes" ON lesson_quizzes;
CREATE POLICY "Admins can manage quizzes" ON lesson_quizzes FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

-- quiz_questions
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view published questions" ON quiz_questions;
CREATE POLICY "Users can view published questions" ON quiz_questions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admins can manage questions" ON quiz_questions;
CREATE POLICY "Admins can manage questions" ON quiz_questions FOR ALL USING ((SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin');

-- quiz_attempts
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own attempts" ON quiz_attempts;
CREATE POLICY "Users can view their own attempts" ON quiz_attempts FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert their own attempts" ON quiz_attempts;
CREATE POLICY "Users can insert their own attempts" ON quiz_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);

-- course_certificates
ALTER TABLE course_certificates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own certificates" ON course_certificates;
CREATE POLICY "Users can view their own certificates" ON course_certificates FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can be issued certificates" ON course_certificates;
CREATE POLICY "Users can be issued certificates" ON course_certificates FOR INSERT WITH CHECK (true); -- service role will insert