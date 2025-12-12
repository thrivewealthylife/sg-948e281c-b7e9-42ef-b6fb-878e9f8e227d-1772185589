-- Add video_url column to meditation_library for animated backgrounds
ALTER TABLE meditation_library 
ADD COLUMN IF NOT EXISTS background_video_url TEXT;

-- Add video_url column to gratitude_library
ALTER TABLE gratitude_library 
ADD COLUMN IF NOT EXISTS background_video_url TEXT;

-- Add video_url column to visualization_library
ALTER TABLE visualization_library 
ADD COLUMN IF NOT EXISTS background_video_url TEXT;

-- Add video_url column to affirmation_library
ALTER TABLE affirmation_library 
ADD COLUMN IF NOT EXISTS background_video_url TEXT;

COMMENT ON COLUMN meditation_library.background_video_url IS 'URL to video/animated background for immersive player';
COMMENT ON COLUMN gratitude_library.background_video_url IS 'URL to video/animated background for immersive player';
COMMENT ON COLUMN visualization_library.background_video_url IS 'URL to video/animated background for immersive player';
COMMENT ON COLUMN affirmation_library.background_video_url IS 'URL to video/animated background for immersive player';