-- Quiz System Tables
CREATE TABLE IF NOT EXISTS lesson_quizzes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lesson_id UUID NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  passing_score INTEGER NOT NULL DEFAULT 70,
  max_attempts INTEGER DEFAULT NULL,
  time_limit_minutes INTEGER DEFAULT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_required BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  quiz_id UUID NOT NULL REFERENCES lesson_quizzes(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'true_false', 'short_answer')),
  points INTEGER NOT NULL DEFAULT 1,
  order_index INTEGER NOT NULL DEFAULT 0,
  explanation TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quiz_answers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id UUID NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  answer_text TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL DEFAULT false,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_quiz_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quiz_id UUID NOT NULL REFERENCES lesson_quizzes(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  total_points INTEGER NOT NULL,
  passed BOOLEAN NOT NULL DEFAULT false,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  time_taken_seconds INTEGER,
  answers_json JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, quiz_id, attempt_number)
);

-- Certificate System Tables
CREATE TABLE IF NOT EXISTS course_certificates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  certificate_number TEXT NOT NULL UNIQUE,
  issued_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completion_percentage INTEGER NOT NULL DEFAULT 100,
  total_lessons INTEGER NOT NULL,
  total_hours NUMERIC(5,2),
  certificate_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, course_id)
);

-- Drip Content Tables
CREATE TABLE IF NOT EXISTS lesson_schedules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lesson_id UUID NOT NULL REFERENCES course_lessons(id) ON DELETE CASCADE,
  unlock_type TEXT NOT NULL CHECK (unlock_type IN ('immediate', 'date', 'days_after_enrollment', 'after_previous')),
  unlock_date TIMESTAMP WITH TIME ZONE,
  days_after_enrollment INTEGER,
  prerequisite_lesson_id UUID REFERENCES course_lessons(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(lesson_id)
);

CREATE TABLE IF NOT EXISTS user_course_enrollments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  last_accessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  progress_percentage INTEGER NOT NULL DEFAULT 0,
  UNIQUE(user_id, course_id)
);

-- Enable RLS
ALTER TABLE lesson_quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE course_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_course_enrollments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Quizzes (Users can view, Admins can manage)
CREATE POLICY "Users can view published quizzes" ON lesson_quizzes FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM course_lessons cl
    JOIN course_modules cm ON cl.module_id = cm.id
    JOIN courses c ON cm.course_id = c.id
    WHERE cl.id = lesson_quizzes.lesson_id AND c.is_published = true
  )
);

CREATE POLICY "Admins can manage quizzes" ON lesson_quizzes FOR ALL USING (
  auth.uid() IN (
    SELECT id FROM profiles WHERE role IN ('admin', 'owner')
  )
);

CREATE POLICY "Users can view quiz questions" ON quiz_questions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM lesson_quizzes lq
    JOIN course_lessons cl ON lq.lesson_id = cl.id
    JOIN course_modules cm ON cl.module_id = cm.id
    JOIN courses c ON cm.course_id = c.id
    WHERE lq.id = quiz_questions.quiz_id AND c.is_published = true
  )
);

CREATE POLICY "Admins can manage questions" ON quiz_questions FOR ALL USING (
  auth.uid() IN (
    SELECT id FROM profiles WHERE role IN ('admin', 'owner')
  )
);

CREATE POLICY "Users can view correct answers after attempt" ON quiz_answers FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM quiz_questions qq
    JOIN lesson_quizzes lq ON qq.quiz_id = lq.id
    WHERE qq.id = quiz_answers.question_id
  )
);

CREATE POLICY "Admins can manage answers" ON quiz_answers FOR ALL USING (
  auth.uid() IN (
    SELECT id FROM profiles WHERE role IN ('admin', 'owner')
  )
);

-- User Quiz Attempts Policies
CREATE POLICY "Users can view own attempts" ON user_quiz_attempts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own attempts" ON user_quiz_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Certificate Policies
CREATE POLICY "Users can view own certificates" ON course_certificates FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can create certificates" ON course_certificates FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all certificates" ON course_certificates FOR SELECT USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'owner'))
);

-- Schedule Policies
CREATE POLICY "Users can view schedules" ON lesson_schedules FOR SELECT USING (true);
CREATE POLICY "Admins can manage schedules" ON lesson_schedules FOR ALL USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'owner'))
);

-- Enrollment Policies
CREATE POLICY "Users can view own enrollments" ON user_course_enrollments FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can enroll themselves" ON user_course_enrollments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own enrollments" ON user_course_enrollments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all enrollments" ON user_course_enrollments FOR SELECT USING (
  auth.uid() IN (SELECT id FROM profiles WHERE role IN ('admin', 'owner'))
);

-- Create indexes for performance
CREATE INDEX idx_lesson_quizzes_lesson_id ON lesson_quizzes(lesson_id);
CREATE INDEX idx_quiz_questions_quiz_id ON quiz_questions(quiz_id);
CREATE INDEX idx_quiz_answers_question_id ON quiz_answers(question_id);
CREATE INDEX idx_user_quiz_attempts_user_quiz ON user_quiz_attempts(user_id, quiz_id);
CREATE INDEX idx_course_certificates_user_course ON course_certificates(user_id, course_id);
CREATE INDEX idx_lesson_schedules_lesson_id ON lesson_schedules(lesson_id);
CREATE INDEX idx_user_course_enrollments_user_course ON user_course_enrollments(user_id, course_id);