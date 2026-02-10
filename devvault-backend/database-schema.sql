-- DevVault Database Schema Setup
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Vouchers table
CREATE TABLE IF NOT EXISTS vouchers (
  code TEXT PRIMARY KEY,
  status TEXT DEFAULT 'unused' CHECK (status IN ('unused', 'used', 'expired')),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  used_at TIMESTAMP
);

-- Cookies table
CREATE TABLE IF NOT EXISTS cookies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  app_id TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, app_id)
);

-- Quick Apps table
CREATE TABLE IF NOT EXISTS quick_apps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  icon_url TEXT
);

-- Insert sample Quick Apps
INSERT INTO quick_apps (id, name, url, icon_url) 
VALUES 
  ('canva', 'Canva', 'https://www.canva.com', 'https://www.canva.com/favicon.ico'),
  ('notion', 'Notion', 'https://www.notion.so', 'https://www.notion.so/favicon.ico'),
  ('figma', 'Figma', 'https://www.figma.com', 'https://www.figma.com/favicon.ico')
ON CONFLICT (id) DO NOTHING;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cookies_user_id ON cookies(user_id);
CREATE INDEX IF NOT EXISTS idx_cookies_app_id ON cookies(app_id);
CREATE INDEX IF NOT EXISTS idx_vouchers_code ON vouchers(code);
CREATE INDEX IF NOT EXISTS idx_vouchers_user_id ON vouchers(user_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for cookies table
DROP TRIGGER IF EXISTS update_cookies_updated_at ON cookies;
CREATE TRIGGER update_cookies_updated_at 
BEFORE UPDATE ON cookies 
FOR EACH ROW 
EXECUTE FUNCTION update_updated_at_column();

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ DevVault database schema created successfully!';
    RAISE NOTICE '✅ Tables: users, vouchers, cookies, quick_apps';
    RAISE NOTICE '✅ Indexes created for optimal performance';
    RAISE NOTICE '✅ Sample Quick Apps inserted: Canva, Notion, Figma';
END $$;
