-- Drop existing foreign key on affirmation_reviews
ALTER TABLE "public"."affirmation_reviews" DROP CONSTRAINT "affirmation_reviews_user_id_fkey";

-- Add new foreign key referencing the profiles table
ALTER TABLE "public"."affirmation_reviews" ADD CONSTRAINT "affirmation_reviews_user_id_fkey" FOREIGN KEY (user_id) REFERENCES "public"."profiles"(id) ON DELETE CASCADE;

-- Drop existing foreign key on affirmation_favorites
ALTER TABLE "public"."affirmation_favorites" DROP CONSTRAINT "affirmation_favorites_user_id_fkey";

-- Add new foreign key referencing the profiles table
ALTER TABLE "public"."affirmation_favorites" ADD CONSTRAINT "affirmation_favorites_user_id_fkey" FOREIGN KEY (user_id) REFERENCES "public"."profiles"(id) ON DELETE CASCADE;