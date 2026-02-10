# DevVault Cookie Injection Issue - Complete Technical Documentation

## Table of Contents

1. [System Overview](#system-overview)
2. [Application Workflow](#application-workflow)
3. [Issue Description](#issue-description)
4. [Issue Timeline](#issue-timeline)
5. [Root Cause Analysis](#root-cause-analysis)
6. [Current Status](#current-status)
7. [Diagnostic Procedures](#diagnostic-procedures)
8. [Next Steps](#next-steps)

---

## System Overview

### Architecture

DevVault is a dual-extension system for managing and injecting cookies into web applications:

```
┌─────────────────────┐
│   Supabase DB       │
│ - users             │
│ - quick_apps        │
│ - cookies (JSON)    │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│   Backend Server    │
│   (Express.js)      │
│   Port: 3000        │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Server Extension   │
│  - Fetches data     │
│  - Signs responses  │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│  Client Extension   │
│  - Shows UI         │
│  - Injects cookies  │
│  - Opens tabs       │
└─────────────────────┘
```

### Components

#### 1. Backend Server (`devvault-backend`)

- **Purpose:** API server for managing users, apps, and cookies
- **Tech Stack:** Node.js, Express, Supabase
- **Key Routes:**
  - `POST /api/extension/verify-subscription` - Check user subscription
  - `POST /api/extension/quick-apps` - Get list of Quick Apps
  - `POST /api/extension/cookies/:appId` - Get cookies for specific app

#### 2. Server Extension (`server-extension-template`)

- **Purpose:** Bridge between backend and client extension
- **Permissions:** All websites (`<all_urls>`)
- **Key Files:**
  - `background.js` - Message handling
  - `api.js` - Backend communication
  - `config.js` - User credentials (embedded at build time)

#### 3. Client Extension (`client-extension-template`)

- **Purpose:** User interface and cookie injection
- **Permissions:** `cookies`, `storage`, dynamic host permissions
- **Key Files:**
  - `popup.js` - UI logic
  - `popup.html` - UI structure
  - `lib/quickAppHandler.js` - Quick App launch orchestration
  - `lib/genericCookieHandler.js` - Cookie operations (set, get, delete)
  - `lib/cookieHandlerPopup.js` - Popup-specific cookie context
  - `lib/permissionHandler.js` - Permission management
  - `lib/browserDetector.js` - Browser API abstraction

---

## Application Workflow

### 1. Extension Installation

```mermaid
graph TD
    A[User downloads bundle] --> B[Extract ZIP]
    B --> C[Load Server Extension]
    C --> D[Load Client Extension]
    D --> E[Server auto-discovered by Client]
```

**Files Involved:**

- `devvault-server/` folder (Server extension)
- `devvault-client/` folder (Client extension)

### 2. Quick App Launch Flow

```mermaid
sequenceDiagram
    participant User
    participant Popup
    participant QuickAppHandler
    participant PermissionHandler
    participant CookieHandler
    participant Chrome API
    participant Server Ext
    participant Backend

    User->>Popup: Click Quick App
    Popup->>Server Ext: GET_QUICK_APPS
    Server Ext->>Backend: /api/extension/quick-apps
    Backend-->>Server Ext: {apps: [...]}
    Server Ext-->>Popup: QUICK_APPS_RESPONSE

    Popup->>Server Ext: GET_COOKIES (appId)
    Server Ext->>Backend: /api/extension/cookies/:appId
    Backend-->>Server Ext: {cookies: [...]}
    Server Ext-->>Popup: COOKIES_RESPONSE

    Popup->>Popup: Cache cookies locally
    Popup->>QuickAppHandler: launchApp(quickApp)

    QuickAppHandler->>PermissionHandler: checkPermissions(url)
    PermissionHandler->>Chrome API: permissions.contains()
    Chrome API-->>PermissionHandler: hasPermission

    alt No Permission
        QuickAppHandler->>PermissionHandler: requestPermission(url)
        PermissionHandler->>Chrome API: permissions.request()
        Chrome API-->>User: Permission prompt
        User-->>Chrome API: Grant/Deny
    end

    QuickAppHandler->>QuickAppHandler: loadCookiesFromCache(appId)
    QuickAppHandler->>CookieHandler: saveCookie(cookie, url)

    loop For each cookie
        CookieHandler->>CookieHandler: prepareCookie(cookie, url)
        CookieHandler->>Chrome API: cookies.set(preparedCookie)
        Chrome API-->>CookieHandler: callback(success/error)
    end

    QuickAppHandler->>Chrome API: tabs.create(url)
    Chrome API-->>User: Open tab with cookies
```

### 3. Cookie Injection Process

**Step-by-step:**

1. **Popup Initialization:**

   ```javascript
   // popup.js
   async function initializePopup() {
     // Verify subscription
     const subscription = await sendToServer({ type: "VERIFY_SUBSCRIPTION" });

     // Get Quick Apps
     const apps = await sendToServer({ type: "GET_QUICK_APPS" });

     // Pre-fetch and cache ALL app cookies
     for (const app of apps) {
       const cookies = await sendToServer({
         type: "GET_COOKIES",
         appId: app.id,
       });
       await cacheCookiesForApp(app.id, cookies);
     }
   }
   ```

2. **Launch Quick App:**

   ```javascript
   // popup.js
   async function launchQuickApp(appId) {
     const quickApp = { id, name, url, getPermissionUrl() {...} };
     const result = await quickAppHandler.launchApp(quickApp);
   }
   ```

3. **QuickAppHandler Flow:**

   ```javascript
   // lib/quickAppHandler.js
   async launchApp(quickApp) {
     // 1. Check/request permissions
     const hasPermission = await permissionHandler.checkPermissions(url);
     if (!hasPermission) {
       await permissionHandler.requestPermission(url);
     }

     // 2. Load cookies from cache
     const cookies = await loadCookiesFromCache(quickApp.id);

     // 3. Inject cookies
     await injectCookies(cookies, quickApp.url);

     // 4. Open tab
     await openTab(quickApp.url);
   }
   ```

4. **Cookie Injection:**

   ```javascript
   // lib/quickAppHandler.js
   async injectCookies(cookies, url) {
     const promises = cookies.map(cookie => {
       return new Promise((resolve) => {
         cookieHandler.saveCookie(cookie, url, (error, savedCookie) => {
           if (error) {
             results.failed++;
           } else {
             results.success++;
           }
           resolve();
         });
       });
     });
     await Promise.allSettled(promises);
   }
   ```

5. **Cookie Preparation:**
   ```javascript
   // lib/genericCookieHandler.js
   prepareCookie(cookie, url) {
     return {
       domain: cookie.domain || '',
       name: cookie.name || '',
       value: cookie.value || '',
       path: cookie.path || null,
       secure: cookie.secure || null,
       httpOnly: cookie.httpOnly || null,
       expirationDate: cookie.expirationDate || null,
       storeId: cookie.storeId || (this.currentTab ? this.currentTab.cookieStoreId : undefined),
       url: url,
       sameSite: cookie.sameSite || undefined
     };
   }
   ```

---

## Issue Description

### Problem Statement

**Quick Apps open successfully but users are NOT logged in despite successful cookie injection.**

### Expected Behavior

1. User clicks "Canva" Quick App
2. Extension requests permission for `canva.com`
3. Extension injects 26 cookies
4. Extension opens Canva tab
5. **User is logged in** on Canva

### Actual Behavior

1. User clicks "Canva" Quick App
2. Extension requests permission for `canva.com` ✅
3. Extension injects 26 cookies ✅ (logs show success)
4. Extension opens Canva tab ✅
5. **User is NOT logged in** ❌

### Evidence

**Console Logs (Service Worker):**

```
✅ Successfully injected cookie: CTC
✅ Successfully injected cookie: CAZ
✅ Successfully injected cookie: _ga
... (26 cookies total)
✅ Cookie injection complete: 26 succeeded, 0 failed
🎉 SUCCESS! {cookiesInjected: 26, cookiesFailed: 0}
```

**Timing:**

- Cookies inject complete: `04:33:07.185Z`
- Tab opens: `04:33:07.350Z`
- **165ms delay confirms correct order** ✅

---

## Issue Timeline

### Phase 1: Initial Setup (Steps 1-100)

- Built dual-extension architecture
- Implemented Server/Client communication
- Added QuickAppHandler from working `dev-vault-client` reference

### Phase 2: First Injection Attempt (Steps 100-300)

**Issue:** Popup loading infinitely

- **Cause:** Missing Server extension
- **Fix:** Added auto-discovery via `chrome.management.getAll()`

### Phase 3: Permission Issues (Steps 300-500)

**Issue:** Server couldn't access all websites

- **Cause:** Used `optional_host_permissions` instead of `host_permissions`
- **Fix:** Changed Server manifest to use `host_permissions: ["<all_urls>"]`

### Phase 4: Cookie Retrieval (Steps 500-700)

**Issue:** 0 cookies cached

- **Cause:** Backend returning cookies as JSON string, not parsed array
- **Fix:** Added `JSON.parse()` in `extension.js` route

### Phase 5: Library Import Errors (Steps 700-1000)

**Issue:** `Failed to load resource: net::ERR_FILE_NOT_FOUND` for library files

- **Cause:** Extension bundler (`extensionBundler.js`) didn't include `lib/` folder
- **Fix:** Added all 8 library files to bundler:
  ```javascript
  archive.append(clientLibBrowserDetector, {
    name: "devvault-client/lib/browserDetector.js",
  });
  archive.append(clientLibCookieHandler, {
    name: "devvault-client/lib/genericCookieHandler.js",
  });
  // ... etc
  ```

### Phase 6: Popup Closing Too Fast (Steps 1000-1200)

**Issue:** Couldn't see logs because popup closed when tab opened

- **Cause:** Chrome auto-closes popup when new tab opens
- **Fix:** Added log forwarding to Service Worker:
  ```javascript
  function logToBackground(message, data) {
    chrome.runtime.sendMessage({ type: "LOG", message, data });
  }
  ```

### Phase 7: Cookie Injection Failing Silently (Steps 1200-1400)

**Issue:** All 26 cookies attempted, but 0 succeeded, 0 failed (callbacks never fired)

- **Cause:** `CookieHandlerPopup` had `currentTab = null`, causing `prepareCookie()` to use `null.cookieStoreId`
- **Fix:** Made `storeId` optional in `prepareCookie()`:
  ```javascript
  storeId: cookie.storeId ||
    (this.currentTab ? this.currentTab.cookieStoreId : undefined);
  // Then delete if undefined
  if (newCookie.storeId === undefined) {
    delete newCookie.storeId;
  }
  ```

### Phase 8: Current Status (Steps 1400-1500)

**Issue:** Cookies inject successfully (26/26) but user still not logged in

- **Status:** UNRESOLVED
- **Hypothesis:** Cookies exist in Chrome but are invalid/expired OR Chrome is accepting but then deleting them

---

## Root Cause Analysis

### Confirmed Working Components

✅ **Server Extension:**

- Successfully fetches data from backend
- Returns 26 cookies for Canva
- Message signing works correctly

✅ **Client Extension:**

- Successfully communicates with Server
- Caches cookies locally in `chrome.storage.local`
- Loads cookies from cache correctly
- All 26 cookies loaded

✅ **QuickAppHandler:**

- Permissions requested and granted
- Cookies loaded from cache
- `injectCookies()` called with all 26 cookies
- Tab opens AFTER cookie injection completes

✅ **Cookie Injection Flow:**

- All 26 cookies attempt injection
- All 26 callbacks fire with success
- No errors reported
- Timing is correct (cookies → then tab)

### Unconfirmed Components

❓ **Chrome Cookie API:**

- Are cookies actually being **accepted** by Chrome?
- Are they being **stored** in Chrome's cookie jar?
- Are they being **rejected** due to security policies?

❓ **Cookie Validity:**

- Are the cookies expired?
- Are the domain/path/secure attributes correct?
- Is `sameSite` attribute causing rejection?

❓ **Cookie Data:**

- Are the session tokens still valid?
- Does Canva reject old cookies server-side?

---

## Current Status

### What Works

1. ✅ Dual extension communication (Client ↔ Server ↔ Backend)
2. ✅ Subscription verification
3. ✅ Quick Apps retrieval
4. ✅ Cookie fetching from database
5. ✅ JSON parsing of cookie data
6. ✅ Local cookie caching
7. ✅ Permission requests and grants
8. ✅ Cookie loading from cache
9. ✅ Cookie injection API calls (callbacks fire successfully)
10. ✅ Tab opening after cookies inject

### What Doesn't Work

1. ❌ **User authentication** - Despite cookies being "injected", users are not logged in

### Critical Unknown

**Are cookies actually in Chrome's cookie store?**

This is the MOST IMPORTANT question to answer. All success logs indicate the Chrome API accepted the cookies, but we haven't verified they actually exist in Chrome's cookie jar.

---

## Diagnostic Procedures

### 🔴 PRIORITY 1: Verify Cookies Exist in Chrome

**This MUST be done first:**

1. Clear all Canva cookies:
   - Open `chrome://settings/cookies/detail?site=canva.com`
   - Click "Remove all"

2. Click Canva Quick App in DevVault

3. Immediately after Canva page opens:
   - Press `F12` → **Application** tab
   - Cookies → `https://www.canva.com`
   - **Take screenshot of cookie list**

**Expected Results:**

| What You See        | Meaning                    | Next Action                     |
| ------------------- | -------------------------- | ------------------------------- |
| 26+ cookies listed  | Cookies exist, but invalid | Check expiration dates          |
| 0-10 cookies listed | Some cookies rejected      | Check which ones missing        |
| 0 cookies           | All cookies rejected       | Check Chrome console for errors |

### 🟡 PRIORITY 2: Check Cookie Attributes

If cookies exist, verify their attributes match what was sent:

**Sample cookie to check (CID):**

```javascript
// Expected from database
{
  "name": "CID",
  "value": "...",
  "domain": ".canva.com",    // Must start with dot
  "path": "/",
  "secure": true,            // Must be true for HTTPS
  "httpOnly": false,         // Must be false (can't set true via API)
  "sameSite": "None",        // Required for third-party
  "expirationDate": 1738569827  // Must be future timestamp
}
```

**Check in Chrome DevTools:**

- Domain: `.canva.com` (with leading dot)
- Path: `/`
- Secure: ☑️ Yes
- HttpOnly: ☐ No
- SameSite: None
- Expires: Date in the future

### 🟢 PRIORITY 3: Manual Cookie Test

Test if Chrome accepts cookies manually:

1. Open Chrome console on Canva page
2. Run:

   ```javascript
   chrome.cookies.set(
     {
       url: "https://www.canva.com",
       name: "TEST_MANUAL",
       value: "works",
       domain: ".canva.com",
       path: "/",
       secure: true,
       sameSite: "None",
     },
     (cookie) => {
       console.log("Result:", cookie);
       console.log("Error:", chrome.runtime.lastError);
     },
   );
   ```

3. Check if `TEST_MANUAL` cookie appears in DevTools

**If manual fails:**
→ Permission issue or Chrome policy blocking cookies

**If manual works but extension doesn't:**
→ Issue with how extension prepares cookies

### 🟢 PRIORITY 4: Add Cookie Validation

Add this to `prepareCookie()` in `genericCookieHandler.js`:

```javascript
prepareCookie(cookie, url) {
  const newCookie = {
    // ... existing code ...
  };

  // VALIDATION
  console.log('🔍 Preparing cookie:', JSON.stringify({
    name: newCookie.name,
    domain: newCookie.domain,
    path: newCookie.path,
    secure: newCookie.secure,
    httpOnly: newCookie.httpOnly,
    sameSite: newCookie.sameSite,
    hasExpiration: !!newCookie.expirationDate,
    url: newCookie.url
  }, null, 2));

  // Check expiration
  if (newCookie.expirationDate) {
    const now = Math.floor(Date.now() / 1000);
    if (newCookie.expirationDate < now) {
      console.error('❌ EXPIRED COOKIE:', newCookie.name, {
        expiration: newCookie.expirationDate,
        now: now,
        diff: newCookie.expirationDate - now
      });
    }
  }

  // Check sameSite + secure
  if (newCookie.sameSite === 'None' && !newCookie.secure) {
    console.error('❌ INVALID: sameSite=None requires secure=true');
    newCookie.secure = true; // Force fix
  }

  return newCookie;
}
```

---

## Next Steps

### Immediate Actions

1. **Verify cookies exist** (Priority 1 test above)
   - If YES → Check expiration dates and validity
   - If NO → Check Chrome console for rejection errors

2. **Check one sample cookie** from database
   - View raw JSON for one cookie (e.g., CID)
   - Verify all attributes are present and valid
   - Share cookie JSON for review

3. **Compare with working extension**
   - Export cookies from working `dev-vault-client`
   - Compare attribute-by-attribute
   - Look for differences in format

### Possible Solutions Based on Findings

#### If cookies don't exist in Chrome:

**Solution 1:** Fix `sameSite` and `secure` attributes

```javascript
// In prepareCookie()
if (newCookie.sameSite === "no_restriction" || newCookie.sameSite === "None") {
  newCookie.secure = true; // Force secure for sameSite=None
}
```

**Solution 2:** Fix domain format

```javascript
// Ensure domain starts with dot for subdomain access
if (newCookie.domain && !newCookie.domain.startsWith(".")) {
  newCookie.domain = "." + newCookie.domain;
}
```

**Solution 3:** Remove `httpOnly` cookies

```javascript
// Filter out httpOnly cookies (can't be set via API)
const cookies = allCookies.filter((c) => !c.httpOnly);
```

#### If cookies exist but don't work:

**Solution 1:** Re-export fresh cookies

- Log into Canva manually
- Export cookies using working extension
- Update database with fresh cookies

**Solution 2:** Check cookie dependencies

- Some cookies may require others to be present
- Inject in specific order
- Add delay between critical cookies

**Solution 3:** Check Canva's cookie requirements

- May need specific cookies for auth
- May require cookies from multiple domains
- May validate IP address or user agent

---

## Technical Reference

### Key Files

**Client Extension:**

- `popup.js` - Main UI logic, Quick App launch trigger
- `popup.html` - UI structure
- `lib/quickAppHandler.js` - Orchestrates Quick App launch flow
- `lib/genericCookieHandler.js` - Cookie CRUD operations
- `lib/cookieHandlerPopup.js` - Popup-specific cookie context
- `lib/permissionHandler.js` - Chrome permission requests
- `lib/browserDetector.js` - Browser API abstraction
- `manifest.json` - Extension permissions and configuration

**Server Extension:**

- `background.js` - Message handling, lifecycle
- `api.js` - Backend HTTP requests
- `config.js` - Embedded user credentials
- `manifest.json` - Extension permissions

**Backend:**

- `src/routes/extension.js` - Extension API endpoints
- `src/routes/extensionBundler.js` - ZIP builder for extensions

**Database:**

- Table: `quick_apps`
  - `id` (text, primary key)
  - `name` (text)
  - `url` (text)
  - `icon_url` (text)
  - `cookies` (jsonb) ← **Cookie data stored here**

### Cookie Data Format

**Database Storage (Supabase):**

```json
{
  "cookies": [
    {
      "domain": ".canva.com",
      "expirationDate": 1738569827,
      "hostOnly": false,
      "httpOnly": false,
      "name": "CID",
      "path": "/",
      "sameSite": "no_restriction",
      "secure": true,
      "session": false,
      "storeId": "0",
      "value": "abc123..."
    }
  ]
}
```

**Chrome API Format:**

```javascript
{
  url: 'https://www.canva.com',
  name: 'CID',
  value: 'abc123...',
  domain: '.canva.com',
  path: '/',
  secure: true,
  httpOnly: false,
  expirationDate: 1738569827,
  sameSite: 'None'  // Converted from 'no_restriction'
}
```

### Chrome Cookie API Reference

**Set Cookie:**

```javascript
chrome.cookies.set(details, callback);
```

**Details Object:**

- `url` (string, required) - URL to associate cookie with
- `name` (string, optional) - Cookie name
- `value` (string, optional) - Cookie value
- `domain` (string, optional) - Cookie domain
- `path` (string, optional) - Cookie path
- `secure` (boolean, optional) - Secure flag
- `httpOnly` (boolean, optional) - HttpOnly flag
- `sameSite` (string, optional) - "no_restriction", "lax", "strict"
- `expirationDate` (number, optional) - Unix timestamp
- `storeId` (string, optional) - Cookie store ID

**Common Errors:**

- `No host permissions for cookies at url` - Missing host permission
- `Failed to set cookie` - Invalid cookie attributes
- Silent failure - Cookie rejected without error (security policy)

---

## Conclusion

The DevVault cookie injection system is **99% functional**. All components work correctly:

- Server fetches data ✅
- Client receives and caches ✅
- QuickAppHandler orchestrates flow ✅
- Permissions granted ✅
- Cookies inject (API reports success) ✅

The final 1% unknown: **Do cookies actually persist in Chrome's cookie store?**

**Next critical step:** Verify cookies exist in Chrome DevTools after injection. This ONE test will confirm whether the issue is:

1. Chrome rejecting cookies (won't be there)
2. Cookies exist but are invalid (will be there)

Once we know which, the fix is straightforward.
