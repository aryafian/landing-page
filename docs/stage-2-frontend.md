# Stage 2: Frontend Website

## 🎯 Goal
Build a simple React website for user login, voucher verification, and extension downloads.

---

## 📦 Tech Stack
- **Framework**: React (Vite - faster than CRA)
- **Routing**: React Router
- **HTTP Client**: Axios
- **Styling**: Tailwind CSS (simple, clean)
- **State**: React Context (for auth state)
- **Hosting**: Vercel or Netlify (free tier)

---

## 🗂️ Project Structure

```
devvault-web/
├── public/
│   ├── extensions/
│   │   ├── devvault-client.crx
│   │   └── devvault-server.crx
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── Navbar.jsx
│   │   ├── ProtectedRoute.jsx
│   │   └── LoadingSpinner.jsx
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── Voucher.jsx
│   │   └── Download.jsx
│   ├── context/
│   │   └── AuthContext.jsx
│   ├── api/
│   │   └── apiClient.js
│   ├── App.jsx
│   └── main.jsx
├── .env
├── package.json
├── tailwind.config.js
└── vite.config.js
```

---

## 📋 Implementation Steps

### Step 1: Create React Project

```bash
npm create vite@latest devvault-web -- --template react
cd devvault-web
npm install
```

### Step 2: Install Dependencies

```bash
npm install react-router-dom axios
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Step 3: Configure Tailwind CSS

**tailwind.config.js**:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

**src/index.css**:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### Step 4: Create API Client

**src/api/apiClient.js**:
```javascript
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (email, password) => 
    apiClient.post('/auth/register', { email, password }),
  
  login: (email, password) => 
    apiClient.post('/auth/login', { email, password }),
};

export const voucherAPI = {
  verify: (code) => 
    apiClient.post('/vouchers/verify', { code }),
};

export default apiClient;
```

### Step 5: Create Auth Context

**src/context/AuthContext.jsx**:
```javascript
import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for token on mount
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (token && user) {
      setUser(JSON.parse(user));
    }
    setLoading(false);
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

### Step 6: Create Pages

#### **src/pages/Login.jsx**
```javascript
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../api/apiClient';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { data } = await authAPI.login(email, password);
      login(data.token, data.user);
      navigate('/voucher');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <h2 className="text-3xl font-bold text-center mb-6">DevVault Login</h2>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="mt-4 text-center text-sm">
          Don't have an account?{' '}
          <Link to="/register" className="text-blue-600 hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
```

#### **src/pages/Register.jsx**
```javascript
// Similar to Login.jsx, but calls authAPI.register()
```

#### **src/pages/Voucher.jsx**
```javascript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { voucherAPI } from '../api/apiClient';

export default function Voucher() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await voucherAPI.verify(code);
      navigate('/download');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid voucher');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
        <h2 className="text-3xl font-bold text-center mb-6">Enter Voucher Code</h2>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Voucher Code (Format: XXXX-XXXX-XXXX-XXXX)
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="ABCD-1234-EFGH-5678"
              required
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 disabled:bg-gray-400"
          >
            {loading ? 'Verifying...' : 'Verify Voucher'}
          </button>
        </form>
      </div>
    </div>
  );
}
```

#### **src/pages/Download.jsx**
```javascript
export default function Download() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="max-w-2xl w-full bg-white rounded-lg shadow-md p-8">
        <h2 className="text-3xl font-bold text-center mb-6">Download Extensions</h2>
        
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">
          ✅ Voucher verified! You can now download the extensions.
        </div>

        <div className="space-y-6">
          {/* Client Extension */}
          <div className="border rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-2">DevVault Client</h3>
            <p className="text-gray-600 mb-4">
              The main extension with Quick Apps and Cookie Manager interface.
            </p>
            <a
              href="/extensions/devvault-client.crx"
              download
              className="inline-block bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
            >
              Download Client (.crx)
            </a>
          </div>

          {/* Server Extension */}
          <div className="border rounded-lg p-6">
            <h3 className="text-xl font-semibold mb-2">DevVault Server</h3>
            <p className="text-gray-600 mb-4">
              Background service that fetches cookies from the cloud database.
            </p>
            <a
              href="/extensions/devvault-server.crx"
              download
              className="inline-block bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700"
            >
              Download Server (.crx)
            </a>
          </div>
        </div>

        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h4 className="font-semibold mb-2">Installation Instructions:</h4>
          <ol className="list-decimal list-inside space-y-1 text-sm">
            <li>Open Chrome and go to <code>chrome://extensions/</code></li>
            <li>Enable "Developer mode" (toggle in top-right)</li>
            <li>Drag and drop <strong>both</strong> .crx files onto the page</li>
            <li>Click "Add extension" for each</li>
            <li>Both extensions must be installed for the system to work!</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
```

### Step 7: Create App Router

**src/App.jsx**:
```javascript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Voucher from './pages/Voucher';
import Download from './pages/Download';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  
  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/voucher" element={
            <ProtectedRoute><Voucher /></ProtectedRoute>
          } />
          <Route path="/download" element={
            <ProtectedRoute><Download /></ProtectedRoute>
          } />
          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
```

### Step 8: Environment Variables

**Create `.env` file**:
```env
VITE_API_URL=http://localhost:3000/api
```

For production:
```env
VITE_API_URL=https://your-backend-url.com/api
```

---

## 🧪 Testing the Frontend

### 1. Start Development Server
```bash
npm run dev
```

### 2. Test User Flow
1. Navigate to `http://localhost:5173`
2. Should redirect to `/login`
3. Click "Register" → Create account
4. Should login automatically → Redirect to `/voucher`
5. Enter voucher code (from Stage 1 backend)
6. Should redirect to `/download`
7. See download links for both extensions

---

## 🚀 Deployment

### Deploy to Vercel

1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```

2. **Build and Deploy**:
   ```bash
   npm run build
   vercel
   ```

3. **Add Environment Variables** in Vercel dashboard:
   - `VITE_API_URL` = Your backend URL

### Deploy to Netlify

1. **Build**:
   ```bash
   npm run build
   ```

2. **Deploy**:
   ```bash
   npx netlify-cli deploy --prod --dir=dist
   ```

---

## ✅ Stage 2 Complete When:
- [ ] React app created
- [ ] Login page working
- [ ] Register page working  
- [ ] Voucher verification working
- [ ] Download page showing extensions
- [ ] Protected routes working
- [ ] Deployed to Vercel/Netlify
- [ ] Connected to backend API

---

**Next**: Stage 3 - DevVault Server Extension 🛠️

