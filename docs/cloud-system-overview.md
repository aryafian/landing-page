# DevVault Cloud System - Overview

## 🎯 Vision

Transform DevVault from a local cookie storage system to a **secure cloud-based platform** where cookies are stored encrypted in the cloud, eliminating the security risk of storing sensitive cookies in extension files.

---

## 🔐 Problem Statement

**Current (Insecure)**:
- Cookies stored in `cookies/canva.json` inside extension
- Anyone can extract `.crx` file and steal cookies
- No user authentication
- No access control

**Solution (Secure)**:
- Cookies stored encrypted in Supabase database
- User authentication required
- Voucher-based access control
- Two-extension architecture (Client + Server)

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   User Flow                             │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│          Website (React + Node.js Backend)              │
│  • User Login/Register                                  │
│  • Voucher Verification                                 │
│  • Extension Download Page                              │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                  Supabase Database                      │
│  • Users (id, email, password_hash)                     │
│  • Vouchers (code, status, user_id)                     │
│  • Cookies (user_id, app_id, encrypted_data)            │
│  • Quick Apps (id, name, url, icon)                     │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────┬──────────────────────────────────┐
│  DevVault Client     │    DevVault Server               │
│  (UI Extension)      │    (Background Extension)        │
│  • Quick Apps Grid   │    • Supabase Client             │
│  • Cookie Manager    │    • Cookie Fetcher              │
│  • Tab Navigation    │    • Encryption/Decryption       │
│  • User Interface    │    • Inter-Extension Messaging   │
└──────────────────────┴──────────────────────────────────┘
```

---

## 📦 Components

### 1. **Website (Frontend + Backend)**
- **Frontend**: React (Simple, clean UI)
- **Backend**: Node.js + Express
- **Purpose**: User authentication, voucher validation, extension distribution

### 2. **Database (Supabase)**
- **Type**: PostgreSQL (via Supabase)
- **Purpose**: Store users, vouchers, encrypted cookies

### 3. **DevVault Client** (Current Extension - Modified)
- **Type**: Chrome Extension (UI)
- **Purpose**: User interface, Quick Apps, Cookie management UI
- **Changes**: Remove local cookie files, add messaging to Server

### 4. **DevVault Server** (New Extension)
- **Type**: Chrome Extension (Background only)
- **Purpose**: Fetch cookies from Supabase, serve to Client
- **Security**: Handle encryption/decryption, user session

---

## 🔄 Communication Flow

```
User Action → Client Extension → Server Extension → Supabase → Back
```

**Example: Launch Canva Quick App**
1. User clicks "Canva" button in Client
2. Client sends message to Server: `{ action: 'getCookies', app: 'canva' }`
3. Server fetches user's cookies from Supabase
4. Server decrypts cookies
5. Server sends cookies back to Client
6. Client injects cookies and opens tab

---

## 🔒 Security Model

### **Multi-Layer Security**:
1. **Website Level**: Email + Password authentication
2. **Voucher Level**: Valid voucher required to download extensions
3. **Database Level**: Cookies stored encrypted (AES-256)
4. **Extension Level**: Server validates user session before serving cookies
5. **Network Level**: HTTPS only, secure API tokens

### **Encryption**:
- Cookies encrypted before storing in database
- Only Server extension has decryption key
- User-specific encryption salt

---

## 📋 Implementation Stages

### **Stage 1: Backend + Database** ⭐ (Start Here)
- Setup Supabase project
- Create database tables
- Build Node.js backend API
- Implement authentication endpoints
- Implement voucher validation

### **Stage 2: Frontend Website**
- Create React app
- Login/Register pages
- Voucher input page
- Download page (after voucher verified)
- Admin panel (voucher generation)

### **Stage 3: DevVault Server Extension** (New)
- Create background extension
- Supabase integration
- Cookie fetching logic
- Encryption/decryption
- Message listener for Client

### **Stage 4: Update DevVault Client**
- Remove local cookie files
- Add messaging to Server
- Update Quick App launch logic
- Add user login UI (or token input)

### **Stage 5: Testing & Deployment**
- End-to-end testing
- Security audit
- Deploy website
- Publish extensions (or self-host)

---

## 💾 Database Schema (Simplified)

### **users**
```sql
id          UUID PRIMARY KEY
email       TEXT UNIQUE NOT NULL
password    TEXT NOT NULL (hashed)
created_at  TIMESTAMP DEFAULT NOW()
```

### **vouchers**
```sql
code        TEXT PRIMARY KEY
status      TEXT (unused/used/expired)
user_id     UUID FOREIGN KEY → users(id)
created_at  TIMESTAMP
used_at     TIMESTAMP
```

### **cookies**
```sql
id          UUID PRIMARY KEY
user_id     UUID FOREIGN KEY → users(id)
app_id      TEXT (e.g., 'canva', 'gmail')
data        TEXT (encrypted JSON)
created_at  TIMESTAMP
updated_at  TIMESTAMP
```

### **quick_apps**
```sql
id          TEXT PRIMARY KEY
name        TEXT
url         TEXT
icon_url    TEXT
```

---

## 🚀 Tech Stack Summary

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Frontend** | React | User interface for website |
| **Backend** | Node.js + Express | API server, authentication |
| **Database** | Supabase (PostgreSQL) | Data storage |
| **Auth** | JWT tokens | Secure authentication |
| **Encryption** | crypto-js (AES-256) | Cookie encryption |
| **Client Extension** | Chrome Extension API | User interface |
| **Server Extension** | Chrome Extension API | Background service |
| **Hosting** | Vercel/Netlify (Frontend) | Website hosting |
| **Backend Host** | Render/Railway | Backend hosting |

---

## 📝 Next Steps

1. ✅ **Read Stage 1 Plan** → `docs/stage-1-backend.md`
2. ✅ **Read Stage 2 Plan** → `docs/stage-2-frontend.md`
3. ⏳ **Start Implementation** → Begin with Stage 1 (Backend)

---

## 🎯 Success Criteria

- [x] Plan documented
- [ ] Backend API functional
- [ ] Frontend website live
- [ ] Supabase configured
- [ ] DevVault Server extension built
- [ ] DevVault Client updated
- [ ] End-to-end flow working
- [ ] Security audit passed

---

**Let's build a secure, professional cookie management system!** 🚀
