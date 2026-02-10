# Stage 1: Backend + Database Setup

## 🎯 Goal
Build a simple Node.js backend with Supabase database for user authentication and voucher validation.

---

## 📦 Tech Stack
- **Backend**: Node.js + Express
- **Database**: Supabase (PostgreSQL)
- **Auth**: JWT (jsonwebtoken)
- **Encryption**: crypto-js
- **Environment**: dotenv

---

## 🗂️ Project Structure

```
devvault-backend/
├── src/
│   ├── config/
│   │   ├── supabase.js          # Supabase client setup
│   │   └── env.js               # Environment variables
│   ├── routes/
│   │   ├── auth.js              # /api/auth/* endpoints
│   │   ├── vouchers.js          # /api/vouchers/* endpoints
│   │   └── cookies.js           # /api/cookies/* endpoints (future)
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT verification
│   │   └── errorHandler.js      # Error handling
│   ├── utils/
│   │   ├── encryption.js        # Cookie encryption/decryption
│   │   └── voucherGenerator.js  # Generate voucher codes
│   └── server.js                # Main Express app
├── .env                         # Environment variables
├── package.json
└── README.md
```

---

## 📋 Implementation Steps

### Step 1: Setup Supabase Project

1. **Go to**: https://supabase.com
2. **Create new project**:
   - Name: `devvault-db`
   - Region: Choose closest to users
   - Strong database password
3. **Get credentials**:
   - Project URL
   - API Key (anon/public)
   - Service Role Key (secret)
4. **Save** in `.env` file

---

### Step 2: Create Database Tables

**Execute in Supabase SQL Editor**:

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Vouchers table
CREATE TABLE vouchers (
  code TEXT PRIMARY KEY,
  status TEXT DEFAULT 'unused' CHECK (status IN ('unused', 'used', 'expired')),
  user_id UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  used_at TIMESTAMP
);

-- Cookies table (for future use)
CREATE TABLE cookies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) NOT NULL,
  app_id TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Quick Apps table
CREATE TABLE quick_apps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  icon_url TEXT
);

-- Insert default Quick App (Canva)
INSERT INTO quick_apps (id, name, url, icon_url) 
VALUES ('canva', 'Canva', 'https://www.canva.com', 'https://your-cdn.com/icons/canva.svg');

-- Create indexes
CREATE INDEX idx_cookies_user_id ON cookies(user_id);
CREATE INDEX idx_vouchers_code ON vouchers(code);
CREATE INDEX idx_vouchers_user_id ON vouchers(user_id);
```

---

### Step 3: Initialize Node.js Backend

**Create project**:
```bash
mkdir devvault-backend
cd devvault-backend
npm init -y
```

**Install dependencies**:
```bash
npm install express @supabase/supabase-js jsonwebtoken bcryptjs crypto-js cors dotenv
npm install -D nodemon
```

**Update `package.json` scripts**:
```json
{
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js"
  }
}
```

---

### Step 4: Setup Environment Variables

**Create `.env` file**:
```env
# Server
PORT=3000
NODE_ENV=development

# Supabase
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_KEY=your_service_role_key_here

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this

# Encryption
ENCRYPTION_KEY=your_32_character_encryption_key_here
```

---

### Step 5: Create Core Files

#### **src/config/supabase.js**
```javascript
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY; // Use service key for backend

const supabase = createClient(supabaseUrl, supabaseKey);

module.exports = supabase;
```

#### **src/middleware/authMiddleware.js**
```javascript
const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  const token = authHeader.split(' ')[1];
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { userId, email }
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

module.exports = authMiddleware;
```

#### **src/utils/encryption.js**
```javascript
const CryptoJS = require('crypto-js');

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;

function encrypt(data) {
  const encrypted = CryptoJS.AES.encrypt(
    JSON.stringify(data),
    ENCRYPTION_KEY
  ).toString();
  return encrypted;
}

function decrypt(encryptedData) {
  const decrypted = CryptoJS.AES.decrypt(
    encryptedData,
    ENCRYPTION_KEY
  );
  const data = JSON.parse(decrypted.toString(CryptoJS.enc.Utf8));
  return data;
}

module.exports = { encrypt, decrypt };
```

#### **src/utils/voucherGenerator.js**
```javascript
const crypto = require('crypto');

function generateVoucherCode() {
  // Generate format: XXXX-XXXX-XXXX-XXXX
  const segments = [];
  for (let i = 0; i < 4; i++) {
    const segment = crypto.randomBytes(2).toString('hex').toUpperCase();
    segments.push(segment);
  }
  return segments.join('-');
}

module.exports = { generateVoucherCode };
```

---

### Step 6: Create API Routes

#### **src/routes/auth.js**
```javascript
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Insert user
    const { data, error } = await supabase
      .from('users')
      .insert([{ email, password_hash: passwordHash }])
      .select()
      .single();
    
    if (error) {
      if (error.code === '23505') { // Unique violation
        return res.status(400).json({ error: 'Email already exists' });
      }
      throw error;
    }
    
    // Generate JWT
    const token = jwt.sign(
      { userId: data.id, email: data.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({ token, user: { id: data.id, email: data.email } });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Get user
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
    
    if (error || !user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Verify password
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({ token, user: { id: user.id, email: user.email } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
```

#### **src/routes/vouchers.js**
```javascript
const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const authMiddleware = require('../middleware/authMiddleware');
const { generateVoucherCode } = require('../utils/voucherGenerator');

// POST /api/vouchers/verify
router.post('/verify', authMiddleware, async (req, res) => {
  try {
    const { code } = req.body;
    const userId = req.user.userId;
    
    // Check if voucher exists and is unused
    const { data: voucher, error } = await supabase
      .from('vouchers')
      .select('*')
      .eq('code', code)
      .single();
    
    if (error || !voucher) {
      return res.status(404).json({ error: 'Invalid voucher code' });
    }
    
    if (voucher.status !== 'unused') {
      return res.status(400).json({ error: 'Voucher already used' });
    }
    
    // Mark as used
    const { error: updateError } = await supabase
      .from('vouchers')
      .update({ 
        status: 'used', 
        user_id: userId,
        used_at: new Date().toISOString()
      })
      .eq('code', code);
    
    if (updateError) throw updateError;
    
    res.json({ 
      success: true, 
      message: 'Voucher verified! You can now download extensions.'
    });
  } catch (error) {
    console.error('Voucher verify error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
});

// POST /api/vouchers/generate (Admin only - add auth check)
router.post('/generate', async (req, res) => {
  try {
    const { count = 1 } = req.body;
    
    const vouchers = [];
    for (let i = 0; i < count; i++) {
      const code = generateVoucherCode();
      vouchers.push({ code });
    }
    
    const { data, error } = await supabase
      .from('vouchers')
      .insert(vouchers)
      .select();
    
    if (error) throw error;
    
    res.json({ vouchers: data });
  } catch (error) {
    console.error('Voucher generation error:', error);
    res.status(500).json({ error: 'Generation failed' });
  }
});

module.exports = router;
```

---

### Step 7: Main Server File

#### **src/server.js**
```javascript
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const voucherRoutes = require('./routes/vouchers');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/vouchers', voucherRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'DevVault Backend API is running!' });
});

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
```

---

## 🧪 Testing the Backend

### 1. Start Server
```bash
npm run dev
```

### 2. Test Endpoints with curl or Postman

**Register User**:
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

**Login**:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

**Generate Voucher**:
```bash
curl -X POST http://localhost:3000/api/vouchers/generate \
  -H "Content-Type: application/json" \
  -d '{"count":5}'
```

**Verify Voucher**:
```bash
curl -X POST http://localhost:3000/api/vouchers/verify \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"code":"XXXX-XXXX-XXXX-XXXX"}'
```

---

## ✅ Stage 1 Complete When:
- [ ] Supabase project created
- [ ] Database tables created
- [ ] Node.js backend running
- [ ] `/api/auth/register` working
- [ ] `/api/auth/login` working
- [ ] `/api/vouchers/generate` working
- [ ] `/api/vouchers/verify` working
- [ ] JWT authentication working

---

**Next**: Stage 2 - Frontend Website 🎨
