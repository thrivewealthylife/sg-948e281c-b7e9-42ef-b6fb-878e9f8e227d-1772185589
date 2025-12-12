-- Add animation_url column for lightweight animations (Lottie JSON, WebP, GIF)
ALTER TABLE meditation_library ADD COLUMN IF NOT EXISTS animation_url TEXT;
ALTER TABLE gratitude_library ADD COLUMN IF NOT EXISTS animation_url TEXT;
ALTER TABLE visualization_library ADD COLUMN IF NOT EXISTS animation_url TEXT;
ALTER TABLE affirmation_library ADD COLUMN IF NOT EXISTS animation_url TEXT;

-- Add animation_type to track what kind of animation is used
ALTER TABLE meditation_library ADD COLUMN IF NOT EXISTS animation_type TEXT CHECK (animation_type IN ('lottie', 'webp', 'gif', 'css', 'video', null));
ALTER TABLE gratitude_library ADD COLUMN IF NOT EXISTS animation_type TEXT CHECK (animation_type IN ('lottie', 'webp', 'gif', 'css', 'video', null));
ALTER TABLE visualization_library ADD COLUMN IF NOT EXISTS animation_type TEXT CHECK (animation_type IN ('lottie', 'webp', 'gif', 'css', 'video', null));
ALTER TABLE affirmation_library ADD COLUMN IF NOT EXISTS animation_type TEXT CHECK (animation_type IN ('lottie', 'webp', 'gif', 'css', 'video', null));