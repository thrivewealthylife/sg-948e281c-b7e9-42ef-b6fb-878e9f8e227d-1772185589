-- Vision Board System Tables

-- 1. Vision Boards (main board for each user)
CREATE TABLE IF NOT EXISTS vision_boards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'My Vision Board',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Vision Board Sections (categories like Travel, Health, etc.)
CREATE TABLE IF NOT EXISTS vision_board_sections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  vision_board_id UUID NOT NULL REFERENCES vision_boards(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT, -- predefined: Travel, Health, Family, Business, Wealth, Self Care
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Vision Board Images (images within sections)
CREATE TABLE IF NOT EXISTS vision_board_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  section_id UUID NOT NULL REFERENCES vision_board_sections(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  image_source TEXT, -- 'device', 'pexels', 'unsplash', 'camera'
  caption TEXT,
  description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE vision_boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE vision_board_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE vision_board_images ENABLE ROW LEVEL SECURITY;

-- RLS Policies for vision_boards
CREATE POLICY "Users can view their own vision boards" 
ON vision_boards FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own vision boards" 
ON vision_boards FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own vision boards" 
ON vision_boards FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own vision boards" 
ON vision_boards FOR DELETE 
USING (auth.uid() = user_id);

-- RLS Policies for vision_board_sections
CREATE POLICY "Users can view their own sections" 
ON vision_board_sections FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM vision_boards 
    WHERE vision_boards.id = vision_board_sections.vision_board_id 
    AND vision_boards.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert their own sections" 
ON vision_board_sections FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM vision_boards 
    WHERE vision_boards.id = vision_board_sections.vision_board_id 
    AND vision_boards.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their own sections" 
ON vision_board_sections FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM vision_boards 
    WHERE vision_boards.id = vision_board_sections.vision_board_id 
    AND vision_boards.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete their own sections" 
ON vision_board_sections FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM vision_boards 
    WHERE vision_boards.id = vision_board_sections.vision_board_id 
    AND vision_boards.user_id = auth.uid()
  )
);

-- RLS Policies for vision_board_images
CREATE POLICY "Users can view their own images" 
ON vision_board_images FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM vision_board_sections 
    JOIN vision_boards ON vision_boards.id = vision_board_sections.vision_board_id
    WHERE vision_board_sections.id = vision_board_images.section_id 
    AND vision_boards.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert their own images" 
ON vision_board_images FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM vision_board_sections 
    JOIN vision_boards ON vision_boards.id = vision_board_sections.vision_board_id
    WHERE vision_board_sections.id = vision_board_images.section_id 
    AND vision_boards.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their own images" 
ON vision_board_images FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM vision_board_sections 
    JOIN vision_boards ON vision_boards.id = vision_board_sections.vision_board_id
    WHERE vision_board_sections.id = vision_board_images.section_id 
    AND vision_boards.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete their own images" 
ON vision_board_images FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM vision_board_sections 
    JOIN vision_boards ON vision_boards.id = vision_board_sections.vision_board_id
    WHERE vision_board_sections.id = vision_board_images.section_id 
    AND vision_boards.user_id = auth.uid()
  )
);

-- Create indexes for better performance
CREATE INDEX idx_vision_boards_user_id ON vision_boards(user_id);
CREATE INDEX idx_vision_board_sections_board_id ON vision_board_sections(vision_board_id);
CREATE INDEX idx_vision_board_images_section_id ON vision_board_images(section_id);

-- Create storage bucket for vision board images (if it doesn't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES ('vision-boards', 'vision-boards', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for vision-boards bucket
CREATE POLICY "Users can upload their own vision board images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'vision-boards' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own vision board images"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'vision-boards' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own vision board images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'vision-boards' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);