-- E-commerce Database Schema
-- Products, Coupons, Orders, Cart, and Inventory Management

-- 1. Products Table (Beyond Pricing Plans)
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL DEFAULT 'digital', -- digital, physical, service
  base_price DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  stripe_product_id TEXT,
  is_active BOOLEAN DEFAULT true,
  inventory_count INTEGER, -- NULL = unlimited
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Product Variations (sizes, colors, etc.)
CREATE TABLE IF NOT EXISTS product_variations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- e.g., "Size: Large", "Color: Blue"
  sku TEXT UNIQUE,
  price_modifier DECIMAL(10,2) DEFAULT 0.00, -- +/- from base price
  inventory_count INTEGER,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Coupons Table (check if exists first)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'coupons') THEN
    CREATE TABLE coupons (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      code TEXT UNIQUE NOT NULL,
      type TEXT NOT NULL, -- percentage, fixed_amount
      value DECIMAL(10,2) NOT NULL,
      min_purchase_amount DECIMAL(10,2),
      max_discount_amount DECIMAL(10,2),
      usage_limit INTEGER, -- NULL = unlimited
      usage_count INTEGER DEFAULT 0,
      valid_from TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      valid_until TIMESTAMP WITH TIME ZONE,
      applicable_to JSONB DEFAULT '[]', -- product IDs or plan types
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  END IF;
END $$;

-- 4. Shopping Cart
CREATE TABLE IF NOT EXISTS shopping_carts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- 5. Cart Items
CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  cart_id UUID REFERENCES shopping_carts(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  variation_id UUID REFERENCES product_variations(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  price_at_add DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Orders
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  order_number TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'pending', -- pending, processing, completed, cancelled, refunded
  subtotal DECIMAL(10,2) NOT NULL,
  discount_amount DECIMAL(10,2) DEFAULT 0.00,
  tax_amount DECIMAL(10,2) DEFAULT 0.00,
  total_amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  coupon_code TEXT,
  stripe_payment_intent_id TEXT,
  stripe_session_id TEXT,
  shipping_address JSONB,
  billing_address JSONB,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Order Items
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  variation_id UUID REFERENCES product_variations(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  variation_name TEXT,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Digital Product Deliveries
CREATE TABLE IF NOT EXISTS digital_deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id UUID REFERENCES order_items(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  download_url TEXT,
  access_granted BOOLEAN DEFAULT false,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variations ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE digital_deliveries ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Products: Public read, admin write
CREATE POLICY "Anyone can view active products" ON products FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage products" ON products FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'owner', 'superadmin'))
);

-- Variations: Public read, admin write
CREATE POLICY "Anyone can view active variations" ON product_variations FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage variations" ON product_variations FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'owner', 'superadmin'))
);

-- Coupons: Users can view active, admin can manage
CREATE POLICY "Users can view active coupons" ON coupons FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage coupons" ON coupons FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'owner', 'superadmin'))
);

-- Shopping Cart: Users can view/manage their own
CREATE POLICY "Users can view their cart" ON shopping_carts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their cart" ON shopping_carts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their cart" ON shopping_carts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their cart" ON shopping_carts FOR DELETE USING (auth.uid() = user_id);

-- Cart Items: Users can manage items in their cart
CREATE POLICY "Users can view their cart items" ON cart_items FOR SELECT USING (
  cart_id IN (SELECT id FROM shopping_carts WHERE user_id = auth.uid())
);
CREATE POLICY "Users can add cart items" ON cart_items FOR INSERT WITH CHECK (
  cart_id IN (SELECT id FROM shopping_carts WHERE user_id = auth.uid())
);
CREATE POLICY "Users can update cart items" ON cart_items FOR UPDATE USING (
  cart_id IN (SELECT id FROM shopping_carts WHERE user_id = auth.uid())
);
CREATE POLICY "Users can delete cart items" ON cart_items FOR DELETE USING (
  cart_id IN (SELECT id FROM shopping_carts WHERE user_id = auth.uid())
);

-- Orders: Users view their own, admins view all
CREATE POLICY "Users can view their orders" ON orders FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all orders" ON orders FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'owner', 'superadmin'))
);
CREATE POLICY "Users can create orders" ON orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can update orders" ON orders FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'owner', 'superadmin'))
);

-- Order Items: Users view their own, admins view all
CREATE POLICY "Users can view their order items" ON order_items FOR SELECT USING (
  order_id IN (SELECT id FROM orders WHERE user_id = auth.uid())
);
CREATE POLICY "Admins can view all order items" ON order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'owner', 'superadmin'))
);

-- Digital Deliveries: Users access their own
CREATE POLICY "Users can view their deliveries" ON digital_deliveries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage deliveries" ON digital_deliveries FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin', 'owner', 'superadmin'))
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_product_variations_product ON product_variations(product_id);
CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_shopping_carts_user ON shopping_carts(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_digital_deliveries_user ON digital_deliveries(user_id);