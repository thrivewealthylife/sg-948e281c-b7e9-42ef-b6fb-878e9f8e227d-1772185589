-- Step 1: Drop the old shopping_carts and cart_items tables to simplify logic.
DROP TABLE IF EXISTS "public"."shopping_carts" CASCADE;
DROP TABLE IF EXISTS "public"."cart_items" CASCADE;

-- Step 2: Recreate cart_items table with a direct user_id reference and primary key.
CREATE TABLE IF NOT EXISTS "public"."cart_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "product_id" "uuid",
    "variation_id" "uuid",
    "quantity" "int4" DEFAULT 1 NOT NULL,
    "price_at_add" "numeric"(10,2) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "cart_items_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE,
    CONSTRAINT "cart_items_product_id_fkey" FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT "cart_items_variation_id_fkey" FOREIGN KEY (variation_id) REFERENCES product_variations(id) ON DELETE SET NULL
);

-- Step 3: Add Row Level Security for the new cart_items table.
ALTER TABLE "public"."cart_items" ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage their own cart items" ON "public"."cart_items" FOR ALL TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));

-- Step 4: Add missing columns to the coupons table.
ALTER TABLE "public"."coupons"
ADD COLUMN IF NOT EXISTS "min_purchase_amount" "numeric"(10,2),
ADD COLUMN IF NOT EXISTS "max_discount_amount" "numeric"(10,2),
ADD COLUMN IF NOT EXISTS "applicable_to" "jsonb" DEFAULT '[]'::jsonb;

-- Step 5: Create the missing 'increment_coupon_usage' function.
CREATE OR REPLACE FUNCTION increment_coupon_usage(coupon_id_arg uuid)
RETURNS void AS $$
BEGIN
  UPDATE coupons
  SET used_count = used_count + 1
  WHERE id = coupon_id_arg;
END;
$$ LANGUAGE plpgsql;