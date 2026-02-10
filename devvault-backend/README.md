# DevVault Backend API

Backend API untuk DevVault - sistem manajemen cookie berbasis cloud dengan autentikasi user dan validasi voucher.

## 🎯 Fitur

- ✅ **User Authentication** - Register, login, JWT tokens
- ✅ **Voucher System** - Generate, verify, dan manage voucher codes
- ✅ **Cookie Management** - Save, retrieve, dan delete encrypted cookies
- ✅ **Quick Apps** - Manage aplikasi yang tersedia
- ✅ **Encryption** - Semua cookies dienkripsi menggunakan AES-256
- ✅ **Supabase Integration** - PostgreSQL database via Supabase

## 📦 Tech Stack

- **Backend**: Node.js + Express
- **Database**: Supabase (PostgreSQL)
- **Authentication**: JWT (jsonwebtoken)
- **Encryption**: crypto-js (AES-256)
- **Password Hashing**: bcryptjs

## 🗂️ Struktur Project

```
devvault-backend/
├── src/
│   ├── config/
│   │   ├── supabase.js          # Supabase client setup
│   │   └── env.js               # Environment variables validation
│   ├── routes/
│   │   ├── auth.js              # Authentication endpoints
│   │   ├── vouchers.js          # Voucher management endpoints
│   │   ├── cookies.js           # Cookie management endpoints
│   │   └── quickApps.js         # Quick Apps endpoints
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT verification
│   │   └── errorHandler.js      # Global error handling
│   ├── utils/
│   │   ├── encryption.js        # Cookie encryption/decryption
│   │   └── voucherGenerator.js  # Generate voucher codes
│   └── server.js                # Main Express app
├── .env.example                 # Environment variables template
├── .gitignore
├── package.json
└── README.md
```

## 🚀 Setup Instructions

### 1. Setup Supabase Project

1. Buat account di [https://supabase.com](https://supabase.com)
2. Create new project:
   - **Name**: `devvault-db`
   - **Region**: Pilih yang terdekat dengan users
   - **Password**: Gunakan password yang kuat

3. Get credentials (akan digunakan di `.env`):
   - **Project URL**: Settings → API → Project URL
   - **Anon Key**: Settings → API → Project API keys → anon/public
   - **Service Role Key**: Settings → API → Project API keys → service_role (keep secret!)

### 2. Create Database Tables

Buka **SQL Editor** di Supabase dashboard dan jalankan:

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

-- Cookies table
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

-- Insert sample Quick App (Canva)
INSERT INTO quick_apps (id, name, url, icon_url) 
VALUES ('canva', 'Canva', 'https://www.canva.com', 'https://www.canva.com/favicon.ico');

-- Create indexes for performance
CREATE INDEX idx_cookies_user_id ON cookies(user_id);
CREATE INDEX idx_cookies_app_id ON cookies(app_id);
CREATE INDEX idx_vouchers_code ON vouchers(code);
CREATE INDEX idx_vouchers_user_id ON vouchers(user_id);
CREATE INDEX idx_users_email ON users(email);
```

### 3. Install Dependencies

```bash
cd devvault-backend
npm install
```

### 4. Setup Environment Variables

Copy `.env.example` ke `.env` dan isi dengan credentials Anda:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_KEY=your_service_role_key_here

# JWT Configuration (generate random string)
JWT_SECRET=your_super_secret_jwt_key_change_this

# Encryption Configuration (must be 32 characters)
ENCRYPTION_KEY=your32characterencryptionkey123
```

**Tips untuk generate keys:**

```bash
# Generate random JWT secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Generate encryption key (32 characters)
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

### 5. Start Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

Server akan berjalan di `http://localhost:3000`

## 📡 API Endpoints

### Authentication

#### Register User
```bash
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Login
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Get Current User
```bash
GET /api/auth/me
Authorization: Bearer <token>
```

### Vouchers

#### Generate Vouchers (Admin)
```bash
POST /api/vouchers/generate
Content-Type: application/json

{
  "count": 5
}
```

#### Verify Voucher
```bash
POST /api/vouchers/verify
Authorization: Bearer <token>
Content-Type: application/json

{
  "code": "XXXX-XXXX-XXXX-XXXX"
}
```

#### Check Voucher Status
```bash
GET /api/vouchers/check/:code
```

#### Get My Vouchers
```bash
GET /api/vouchers/my
Authorization: Bearer <token>
```

### Cookies

#### Save Cookies
```bash
POST /api/cookies/:appId
Authorization: Bearer <token>
Content-Type: application/json

{
  "cookies": [
    {
      "name": "session_token",
      "value": "abc123",
      "domain": ".example.com",
      "path": "/",
      "secure": true,
      "httpOnly": true
    }
  ]
}
```

#### Get Cookies
```bash
GET /api/cookies/:appId
Authorization: Bearer <token>
```

#### Delete Cookies
```bash
DELETE /api/cookies/:appId
Authorization: Bearer <token>
```

#### List All Apps with Cookies
```bash
GET /api/cookies
Authorization: Bearer <token>
```

### Quick Apps

#### Get All Quick Apps
```bash
GET /api/quick-apps
```

#### Get Specific Quick App
```bash
GET /api/quick-apps/:id
```

#### Create Quick App (Admin)
```bash
POST /api/quick-apps
Content-Type: application/json

{
  "id": "notion",
  "name": "Notion",
  "url": "https://www.notion.so",
  "icon_url": "https://www.notion.so/favicon.ico"
}
```

## 🧪 Testing

### Test dengan cURL

**1. Register user:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

**2. Login:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

**3. Generate voucher:**
```bash
curl -X POST http://localhost:3000/api/vouchers/generate \
  -H "Content-Type: application/json" \
  -d '{"count":1}'
```

**4. Verify voucher:**
```bash
curl -X POST http://localhost:3000/api/vouchers/verify \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"code":"XXXX-XXXX-XXXX-XXXX"}'
```

### Test dengan Postman

1. Import collection dari dokumentasi
2. Set environment variable `baseUrl` = `http://localhost:3000`
3. Set environment variable `token` setelah login
4. Test semua endpoints

## 🔒 Security

- Passwords di-hash menggunakan bcryptjs (10 rounds)
- JWT tokens untuk authentication (expire 7 hari)
- Cookies dienkripsi menggunakan AES-256
- Service role key hanya digunakan di backend
- Environment variables tidak di-commit ke git
- CORS dikonfigurasi untuk production

## 📝 Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | Server port | No | 3000 |
| `NODE_ENV` | Environment (development/production) | No | development |
| `SUPABASE_URL` | Supabase project URL | Yes | - |
| `SUPABASE_ANON_KEY` | Supabase anon key | Yes | - |
| `SUPABASE_SERVICE_KEY` | Supabase service role key | Yes | - |
| `JWT_SECRET` | Secret untuk JWT signing | Yes | - |
| `ENCRYPTION_KEY` | Key untuk cookie encryption | Yes | - |
| `CORS_ORIGIN` | Allowed CORS origins | No | * |

## 🐛 Troubleshooting

### Error: Missing Supabase credentials
- Pastikan `.env` file ada dan berisi credentials yang benar
- Cek bahwa `SUPABASE_URL` dan `SUPABASE_SERVICE_KEY` sudah diisi

### Error: Database connection failed
- Cek koneksi internet
- Pastikan Supabase project masih active
- Verifikasi credentials di Supabase dashboard

### Error: JWT verification failed
- Token mungkin expired (default 7 hari)
- Login ulang untuk mendapatkan token baru
- Pastikan `JWT_SECRET` sama dengan saat token dibuat

### Error: Decryption failed
- Pastikan `ENCRYPTION_KEY` sama dengan saat data dienkripsi
- Jangan ubah `ENCRYPTION_KEY` setelah ada data tersimpan

## 📚 Next Steps

Setelah backend berjalan:

1. ✅ **Frontend Website** - Build React app untuk user interface
2. ✅ **Server Extension** - Build Chrome extension bridge
3. ✅ **Client Extension** - Update extension untuk menggunakan cloud system
4. ✅ **Deployment** - Deploy ke production (Railway, Render, dll)

## 📄 License

ISC

## 👨‍💻 Author

DevVault Team

---

**Need help?** Open an issue atau hubungi team.
