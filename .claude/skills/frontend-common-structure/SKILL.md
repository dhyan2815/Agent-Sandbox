---
name: frontend-common-structure
description: >
  Reference skill for building or extending any Next.js 15 frontend project
  that follows the frontend-common-structure standard. Covers project layout,
  routing, API calls, auth handling, filtering/pagination, rate-limit feedback,
  error handling, TypeScript conventions, and Tailwind v4 styling — so an AI
  agent can scaffold or contribute to the project from scratch or mid-way.
---

# Frontend Common Structure — Complete Reference Skill

## 1. Technology Stack

| Layer | Choice | Version |
|-------|--------|---------|
| Framework | **Next.js** (App Router) | `15.3.x` |
| Language | **TypeScript** (strict) | `^5` |
| Styling | **Tailwind CSS v4** + PostCSS | `^4` |
| Runtime | **React 19** + React DOM 19 | `^19` |
| Fonts | **Geist Sans / Geist Mono** (next/font/google) | bundled |
| Linting | ESLint 9 flat-config (`next/core-web-vitals`, `next/typescript`) | `^9` |
| Build acceleration | Turbopack (dev only) | bundled |

---

## 2. Project Directory Layout

```
project-root/
├── app/                        # Next.js App Router root
│   ├── layout.tsx              # Root layout — fonts, metadata, global providers
│   ├── page.tsx                # Root page (default: "/" route)
│   ├── globals.css             # Global CSS: Tailwind import + CSS variables
│   ├── global-error.tsx        # Top-level error boundary (client component)
│   ├── not-found.tsx           # Custom 404 page
│   └── favicon.ico
│
├── libs/                       # Shared utilities (non-component code)
│   ├── constant.tsx            # App-wide constants (API base URL, keys, enums…)
│   └── helper.tsx              # Pure helper/utility functions
│
├── middleware.ts               # Next.js middleware (auth guard, redirects, headers)
│
├── next.config.ts              # Next.js configuration
├── tsconfig.json               # TypeScript configuration (strict, @/* alias)
├── eslint.config.mjs           # ESLint flat config
├── postcss.config.mjs          # PostCSS → Tailwind v4
├── package.json
└── .gitignore
```

### Conventions for growing the `app/` tree

```
app/
├── (auth)/                     # Route group — auth pages (login, register, forgot)
│   ├── login/page.tsx
│   └── register/page.tsx
├── (dashboard)/                # Route group — protected pages
│   ├── layout.tsx              # Auth-guard layout (checks session)
│   └── dashboard/page.tsx
├── api/                        # Route handlers (server-side API proxies)
│   └── [...slug]/route.ts      # Optional catch-all proxy to backend
└── _components/                # Shared UI components (underscore = not a route)
    ├── ui/                     # Atomic / headless components
    └── shared/                 # Domain-aware shared components
```

Path alias `@/*` maps to project root so:
- `@/libs/constant` → `libs/constant.tsx`
- `@/app/_components/ui/Button` → inside `app/`

---

## 3. Configuration Files

### `tsconfig.json` (key options)

```jsonc
{
  "compilerOptions": {
    "target": "ES2017",
    "strict": true,           // ← always on — no implicit any, no loose nulls
    "noEmit": true,
    "esModuleInterop": true,
    "moduleResolution": "bundler",
    "jsx": "preserve",
    "jsxImportSource": "react",
    "incremental": true,
    "paths": { "@/*": ["./*"] }
  }
}
```

### `next.config.ts`

```ts
import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  // Add project-specific options here:
  // images: { remotePatterns: [...] },
  // experimental: { serverActions: { allowedOrigins: [...] } }
};
export default nextConfig;
```

### `postcss.config.mjs`

```js
const config = { plugins: ["@tailwindcss/postcss"] };
export default config;
```

### `eslint.config.mjs`

```js
import { FlatCompat } from "@eslint/eslintrc";
const compat = new FlatCompat({ baseDirectory: __dirname });
export default [...compat.extends("next/core-web-vitals", "next/typescript")];
```

---

## 4. Global Styles (`app/globals.css`)

```css
@import "tailwindcss";      /* Tailwind v4 — single import, no directives */

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}
```

**Key rule:** CSS variables define theming tokens; Tailwind `@theme inline` block
maps them so `bg-background`, `text-foreground`, etc., are available as utilities.

---

## 5. Root Layout (`app/layout.tsx`)

```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "App Name",
  description: "App description",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {/* Global providers go here: QueryClientProvider, AuthProvider, Toaster… */}
        {children}
      </body>
    </html>
  );
}
```

---

## 6. Middleware (`middleware.ts`)

The middleware runs on every non-asset request (excludes `api/`, `_next/*`, static
files, `favicon.ico`, `sitemap.xml`, `robots.txt`).

### Baseline (passthrough)

```ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
```

### Auth guard pattern (extend baseline)

```ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_ROUTES = ["/login", "/register", "/forgot-password"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip public routes
  if (PUBLIC_ROUTES.some((r) => pathname.startsWith(r))) {
    return NextResponse.next();
  }

  // Read token from cookie or Authorization header
  const token =
    request.cookies.get("access_token")?.value ??
    request.headers.get("authorization")?.replace("Bearer ", "");

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Optionally forward token to API via header
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-access-token", token);

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
```

---

## 7. Constants (`libs/constant.tsx`)

All app-wide values live here. Never scatter magic strings through components.

```tsx
// ─── API ───────────────────────────────────────────────────────────────────
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api";

// ─── Auth ──────────────────────────────────────────────────────────────────
export const ACCESS_TOKEN_KEY  = "access_token";  // cookie name
export const REFRESH_TOKEN_KEY = "refresh_token"; // cookie name
export const TOKEN_EXPIRY_BUFFER_MS = 5 * 60 * 1000; // 5 min before expiry

// ─── Pagination ────────────────────────────────────────────────────────────
export const DEFAULT_PAGE      = 1;
export const DEFAULT_PAGE_SIZE = 20;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

// ─── Rate Limiting (client-side feedback) ─────────────────────────────────
export const RATE_LIMIT_STATUS   = 429;
export const RATE_LIMIT_MESSAGE  = "Too many requests. Please slow down.";
export const RETRY_AFTER_DEFAULT = 60; // seconds, used when header missing

// ─── HTTP Status ──────────────────────────────────────────────────────────
export const HTTP_STATUS = {
  OK:            200,
  CREATED:       201,
  NO_CONTENT:    204,
  BAD_REQUEST:   400,
  UNAUTHORIZED:  401,
  FORBIDDEN:     403,
  NOT_FOUND:     404,
  CONFLICT:      409,
  UNPROCESSABLE: 422,
  TOO_MANY:      429,
  SERVER_ERROR:  500,
} as const;

// ─── Routes ────────────────────────────────────────────────────────────────
export const ROUTES = {
  HOME:       "/",
  LOGIN:      "/login",
  REGISTER:   "/register",
  DASHBOARD:  "/dashboard",
  PROFILE:    "/profile",
} as const;

// ─── Permission Groups (generalized) ──────────────────────────────────────
// Replace values with your project's actual permission group identifiers
export const PERMISSION_GROUPS = {
  SUPER_ADMIN: "SUPER_ADMIN_PERMISSION_GROUP",
  ADMIN:       "ADMIN_PERMISSION_GROUP",
  MANAGER:     "MANAGER_PERMISSION_GROUP",
  VIEWER:      "VIEWER_PERMISSION_GROUP",
} as const;
export type PermissionGroup = typeof PERMISSION_GROUPS[keyof typeof PERMISSION_GROUPS];
```

---

## 8. Helper Utilities (`libs/helper.tsx`)

Pure, side-effect-free utility functions. Compose these inside components or
services — never depend on Next.js internals or browser APIs without guards.

```tsx
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  RETRY_AFTER_DEFAULT,
} from "@/libs/constant";

// ─── Token helpers ─────────────────────────────────────────────────────────
export const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${ACCESS_TOKEN_KEY}=`))
    ?.split("=")[1] ?? null;
};

export const removeTokens = (): void => {
  if (typeof window === "undefined") return;
  document.cookie = `${ACCESS_TOKEN_KEY}=; Max-Age=0; path=/`;
  document.cookie = `${REFRESH_TOKEN_KEY}=; Max-Age=0; path=/`;
};

// ─── Pagination helpers ────────────────────────────────────────────────────
export interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  [key: string]: string | number | boolean | undefined;
}

export const buildQueryString = (params: PaginationParams): string => {
  const resolved: Record<string, string> = {
    page:      String(params.page     ?? DEFAULT_PAGE),
    page_size: String(params.pageSize ?? DEFAULT_PAGE_SIZE),
  };
  if (params.search) resolved.search = params.search;

  // Pass through any extra filters
  Object.entries(params).forEach(([k, v]) => {
    if (!["page", "pageSize", "search"].includes(k) && v !== undefined) {
      resolved[k] = String(v);
    }
  });

  return new URLSearchParams(resolved).toString();
};

// ─── Rate-limit helper ─────────────────────────────────────────────────────
export const getRetryAfterSeconds = (headers: Headers): number => {
  const raw = headers.get("Retry-After");
  if (!raw) return RETRY_AFTER_DEFAULT;
  const parsed = parseInt(raw, 10);
  return isNaN(parsed) ? RETRY_AFTER_DEFAULT : parsed;
};

// ─── Error helpers ─────────────────────────────────────────────────────────
export const extractErrorMessage = (error: unknown): string => {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof (error as { message: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  return "An unexpected error occurred.";
};

// ─── String / formatting ───────────────────────────────────────────────────
export const capitalize = (str: string): string =>
  str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();

export const truncate = (str: string, max = 100): string =>
  str.length > max ? `${str.slice(0, max)}…` : str;

export const formatDate = (
  dateStr: string | Date,
  locale = "en-IN",
  options: Intl.DateTimeFormatOptions = { year: "numeric", month: "short", day: "2-digit" }
): string => new Intl.DateTimeFormat(locale, options).format(new Date(dateStr));
```

---

## 9. API Call Standard

All API interactions go through a **single `apiFetch` wrapper**. Create this at
`libs/api.ts` (or `libs/api/index.ts`).

### Core Fetch Wrapper

```ts
// libs/api.ts
import {
  API_BASE_URL,
  HTTP_STATUS,
  RATE_LIMIT_MESSAGE,
} from "@/libs/constant";
import { getAccessToken, getRetryAfterSeconds } from "@/libs/helper";

// ─── Types ─────────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  data: T | null;
  error: string | null;
  status: number;
  rateLimitRetryAfter?: number; // seconds — populated on 429
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
  skipAuth?: boolean;
}

// ─── Builder ───────────────────────────────────────────────────────────────
function buildUrl(path: string, params?: RequestOptions["params"]): string {
  const url = new URL(
    path.startsWith("http") ? path : `${API_BASE_URL}${path}`
  );
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined) url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

// ─── Core wrapper ──────────────────────────────────────────────────────────
export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const { params, skipAuth = false, headers: extraHeaders, ...init } = options;

  const headers = new Headers({
    "Content-Type": "application/json",
    ...(extraHeaders as Record<string, string>),
  });

  if (!skipAuth) {
    const token = getAccessToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    const response = await fetch(buildUrl(path, params), {
      ...init,
      headers,
    });

    // ── Rate limit ──────────────────────────────────────────────────────
    if (response.status === HTTP_STATUS.TOO_MANY) {
      const retryAfter = getRetryAfterSeconds(response.headers);
      return {
        data: null,
        error: RATE_LIMIT_MESSAGE,
        status: response.status,
        rateLimitRetryAfter: retryAfter,
      };
    }

    // ── Unauthorized → trigger logout ───────────────────────────────────
    if (response.status === HTTP_STATUS.UNAUTHORIZED) {
      // optional: dispatch logout event or redirect
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth:unauthorized"));
      }
      return { data: null, error: "Session expired. Please log in.", status: 401 };
    }

    // ── No content ──────────────────────────────────────────────────────
    if (response.status === HTTP_STATUS.NO_CONTENT) {
      return { data: null, error: null, status: 204 };
    }

    // ── Parse JSON ──────────────────────────────────────────────────────
    const json = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg =
        json?.message ?? json?.detail ?? json?.error ?? `HTTP ${response.status}`;
      return { data: null, error: errorMsg, status: response.status };
    }

    return { data: json as T, error: null, status: response.status };
  } catch (err) {
    // Network / CORS / fetch failure
    const message = err instanceof Error ? err.message : "Network error.";
    return { data: null, error: message, status: 0 };
  }
}

// ─── Convenience methods ───────────────────────────────────────────────────
export const apiGet = <T>(path: string, options?: RequestOptions) =>
  apiFetch<T>(path, { method: "GET", ...options });

export const apiPost = <T>(path: string, body: unknown, options?: RequestOptions) =>
  apiFetch<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
    ...options,
  });

export const apiPut = <T>(path: string, body: unknown, options?: RequestOptions) =>
  apiFetch<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
    ...options,
  });

export const apiPatch = <T>(path: string, body: unknown, options?: RequestOptions) =>
  apiFetch<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
    ...options,
  });

export const apiDelete = <T>(path: string, options?: RequestOptions) =>
  apiFetch<T>(path, { method: "DELETE", ...options });
```

---

## 10. Auth Handling

### Token Management

| Concern | Strategy |
|---------|----------|
| Storage | **HttpOnly Cookie** (set by server) for security; fallback `localStorage` only for non-sensitive tokens |
| Access token delivery | `Authorization: Bearer <token>` header set in `apiFetch` |
| Refresh flow | Catch `401` → call `/auth/refresh` → retry original request once |
| Logout | Clear cookies via `removeTokens()`, dispatch `auth:unauthorized` event |
| Route protection | `middleware.ts` reads cookie, redirects unauthenticated users to `/login` |

### Token Refresh Pattern

```ts
// libs/auth.ts
import { apiPost, apiFetch, RequestOptions } from "@/libs/api";
import type { ApiResponse } from "@/libs/api";
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@/libs/constant";

let isRefreshing = false;
let pendingQueue: Array<(token: string) => void> = [];

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken =
    typeof window !== "undefined"
      ? document.cookie
          .split("; ")
          .find((r) => r.startsWith(`${REFRESH_TOKEN_KEY}=`))
          ?.split("=")[1]
      : null;

  if (!refreshToken) return null;

  const res = await apiPost<{ access: string }>(
    "/auth/token/refresh/",
    { refresh: refreshToken },
    { skipAuth: true }
  );

  return res.data?.access ?? null;
}

export async function apiFetchWithRefresh<T>(
  path: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  let result = await apiFetch<T>(path, options);

  if (result.status === 401 && !isRefreshing) {
    isRefreshing = true;
    const newToken = await refreshAccessToken();
    isRefreshing = false;

    if (newToken) {
      // Update cookie (server should set it; this is a client fallback)
      document.cookie = `${ACCESS_TOKEN_KEY}=${newToken}; path=/; SameSite=Lax`;
      pendingQueue.forEach((cb) => cb(newToken));
      pendingQueue = [];
      result = await apiFetch<T>(path, options); // retry once
    } else {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    }
  }

  return result;
}
```

### Auth Context (Provider)

```tsx
// app/_components/providers/AuthProvider.tsx
"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { apiGet } from "@/libs/api";
import { removeTokens } from "@/libs/helper";
import { ROUTES } from "@/libs/constant";
import { useRouter } from "next/navigation";

interface User { id: string; email: string; permissions: string[] }
interface AuthCtx { user: User | null; loading: boolean; logout: () => void }

const AuthContext = createContext<AuthCtx>({ user: null, loading: true, logout: () => {} });
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    apiGet<User>("/auth/me/").then((res) => {
      setUser(res.data);
      setLoading(false);
    });

    const handleUnauth = () => logout();
    window.addEventListener("auth:unauthorized", handleUnauth);
    return () => window.removeEventListener("auth:unauthorized", handleUnauth);
  }, []);

  const logout = () => {
    removeTokens();
    setUser(null);
    router.replace(ROUTES.LOGIN);
  };

  return (
    <AuthContext.Provider value={{ user, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

---

## 11. Rate Limit Handling (Client-Side)

**Backend signals:** `HTTP 429` + `Retry-After: <seconds>` header.

**Client responsibilities:**
1. Detect `429` in `apiFetch` (handled centrally — see §9).
2. Surface `rateLimitRetryAfter` to the calling component.
3. Show countdown feedback to the user.

### Countdown Hook

```tsx
// app/_hooks/useRetryCountdown.ts
import { useState, useEffect } from "react";

export function useRetryCountdown(seconds: number | undefined) {
  const [remaining, setRemaining] = useState(seconds ?? 0);

  useEffect(() => {
    if (!seconds) return;
    setRemaining(seconds);
    const id = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) { clearInterval(id); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [seconds]);

  return remaining; // 0 = can retry
}
```

### Component Usage

```tsx
const [retryAfter, setRetryAfter] = useState<number>();
const countdown = useRetryCountdown(retryAfter);

const handleSubmit = async () => {
  const res = await apiPost("/some/endpoint", payload);
  if (res.status === 429) {
    setRetryAfter(res.rateLimitRetryAfter);
    toast.error(res.error ?? "Too many requests.");
    return;
  }
  // ... success handling
};

// In JSX:
{countdown > 0 && (
  <p className="text-amber-500 text-sm">
    Please wait {countdown}s before retrying.
  </p>
)}
<button disabled={countdown > 0} onClick={handleSubmit}>Submit</button>
```

---

## 12. Filtering & Pagination

### Query Param Convention (sent to backend)

| Param | Type | Description |
|-------|------|-------------|
| `page` | `number` | 1-indexed page number |
| `page_size` | `number` | Records per page |
| `search` | `string` | Full-text / keyword search |
| `ordering` | `string` | e.g. `-created_at`, `name` |
| `<field>` | `string` | Exact filter, e.g. `status=active` |
| `<field>__gte` | `string` | Range filters (Django-style suffix) |

### Paginated List Hook

```tsx
// app/_hooks/usePaginatedList.ts
import { useCallback, useEffect, useState } from "react";
import { apiGet } from "@/libs/api";
import { buildQueryString, PaginationParams } from "@/libs/helper";
import { DEFAULT_PAGE, DEFAULT_PAGE_SIZE } from "@/libs/constant";

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export function usePaginatedList<T>(
  endpoint: string,
  initialFilters: PaginationParams = {}
) {
  const [data, setData]       = useState<T[]>([]);
  const [total, setTotal]     = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [filters, setFilters] = useState<PaginationParams>({
    page:     DEFAULT_PAGE,
    pageSize: DEFAULT_PAGE_SIZE,
    ...initialFilters,
  });

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    const qs  = buildQueryString(filters);
    const res = await apiGet<PaginatedResponse<T>>(`${endpoint}?${qs}`);
    if (res.error) {
      setError(res.error);
    } else {
      setData(res.data?.results ?? []);
      setTotal(res.data?.count ?? 0);
    }
    setLoading(false);
  }, [endpoint, filters]);

  useEffect(() => { fetch(); }, [fetch]);

  const updateFilters = (patch: Partial<PaginationParams>) =>
    setFilters((prev) => ({ ...prev, page: DEFAULT_PAGE, ...patch }));

  const goToPage = (page: number) =>
    setFilters((prev) => ({ ...prev, page }));

  return { data, total, loading, error, filters, updateFilters, goToPage, refetch: fetch };
}
```

---

## 13. Error Handling

### Layer Hierarchy

| Layer | How errors are handled |
|-------|------------------------|
| Network / fetch | Caught in `apiFetch` → returns `{ error, status: 0 }` |
| 4xx / 5xx | Parsed from `json.message / json.detail` → returned as `error` string |
| Rate limit (429) | Returned with `rateLimitRetryAfter` |
| Unauthorized (401) | Dispatches `auth:unauthorized` custom event |
| React render | `global-error.tsx` catches top-level crashes |
| Route segment | Add `error.tsx` files per segment for scoped errors |

### Segment Error Boundary

```tsx
// app/(dashboard)/error.tsx
"use client";
import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Dashboard Error]", error);
    // optionally report to monitoring (Sentry, etc.)
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-screen gap-4">
      <h2 className="text-2xl font-semibold text-red-600">Something went wrong</h2>
      <p className="text-gray-500 text-sm">{error.message}</p>
      <button
        onClick={reset}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
      >
        Try Again
      </button>
    </div>
  );
}
```

---

## 14. Not-Found Page (`app/not-found.tsx`)

```tsx
import Link from "next/link";
import { ROUTES } from "@/libs/constant";

const NotFound = () => (
  <div className="h-screen w-full flex flex-col justify-center items-center gap-4">
    <h1 className="text-3xl font-bold text-gray-800">404 — Page Not Found</h1>
    <p className="text-gray-500">The page you're looking for doesn't exist.</p>
    <Link
      href={ROUTES.HOME}
      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
    >
      Return Home
    </Link>
  </div>
);

export default NotFound;
```

---

## 15. VS Code Workspace Settings

```json
{
  "editor.quickSuggestions": { "strings": true },
  "files.associations": { "*.css": "tailwindcss" },
  "tailwindCSS.hovers": true,
  "tailwindCSS.emmetCompletions": true
}
```

---

## 16. `.gitignore` Rules

```
node_modules/   .next/   out/   build/
*.pem           .DS_Store
.env*            # ALL env files — never commit secrets
*.tsbuildinfo   next-env.d.ts
.vercel
coverage/
```

---

## 17. Naming & Code Conventions

| Item | Convention | Example |
|------|-----------|---------|
| Files (component) | PascalCase.tsx | `UserCard.tsx` |
| Files (utility) | camelCase.ts | `helper.ts`, `api.ts` |
| Route folders | kebab-case | `app/user-profile/` |
| Types / Interfaces | PascalCase, `I` prefix optional | `User`, `ApiResponse<T>` |
| Constants | UPPER_SNAKE_CASE | `DEFAULT_PAGE_SIZE` |
| Hooks | `use` prefix, camelCase | `usePaginatedList` |
| Event names | `domain:action` | `auth:unauthorized` |
| Server components | default (no `"use client"`) | `page.tsx`, `layout.tsx` |
| Client components | `"use client"` directive at top | interactive components |

---

## 18. Environment Variables

```bash
# .env.local  (never commit)
NEXT_PUBLIC_API_BASE_URL=https://api.yourapp.com/api
NEXT_PUBLIC_APP_NAME=YourApp

# Server-only (no NEXT_PUBLIC_ prefix)
JWT_SECRET=your-secret
DATABASE_URL=...
```

**Rule:** Only prefix with `NEXT_PUBLIC_` what is intentionally public. All
secrets stay without the prefix (server-only).

---

## 19. Scripts (package.json)

```json
{
  "scripts": {
    "dev":   "next dev --turbopack",
    "build": "next build",
    "start": "next start",
    "lint":  "next lint"
  }
}
```

---

## 20. Adding a New Feature — Standard Checklist

When scaffolding a new feature (e.g., "Orders"):

```
✅ 1. Define types          → types/order.ts
✅ 2. Add constants         → libs/constant.tsx  (ROUTES, status enums)
✅ 3. API service           → services/orderService.ts (uses apiFetch)
✅ 4. List hook             → _hooks/useOrderList.ts (uses usePaginatedList)
✅ 5. Route folder          → app/(dashboard)/orders/
✅ 6. Page component        → app/(dashboard)/orders/page.tsx (Server Component)
✅ 7. Client components     → app/(dashboard)/orders/_components/
✅ 8. Error boundary        → app/(dashboard)/orders/error.tsx
✅ 9. Loading state         → app/(dashboard)/orders/loading.tsx
✅ 10. Permissions check    → Guard using PERMISSION_GROUPS from constants
```

---

## 21. UI Component Selection Priority

When you need a UI component, always follow this three-step lookup order before writing anything from scratch:

### Step 1 — Check `/components/shadcn-custom-wrappers/`

This directory contains project-specific wrappers around shadcn/ui primitives, all prefixed `Custom*`. These carry shared style decisions and must be preferred over raw primitives.

```
components/shadcn-custom-wrappers/
├── CustomButton.tsx
├── CustomDialog.tsx
├── CustomTable.tsx
├── CustomInput.tsx
└── ...
```

**Rule:** If a `Custom*` wrapper exists for the component you need, use it — do not import from shadcn directly.

```tsx
// ✅ Correct
import { CustomButton } from "@/components/shadcn-custom-wrappers/CustomButton";

// ❌ Avoid — bypasses project style decisions
import { Button } from "@/components/ui/button";
```

### Step 2 — Check `/components/`

If no `Custom*` wrapper exists, look in the broader `/components/` tree (e.g. `components/common/`, `components/layouts/`, `components/ui/`). A general shared component may already exist there.

```tsx
// ✅ Use an existing shared component
import { InfiniteScrollWrapper } from "@/components/common/infinite-scroll-wrapper";
```

### Step 3 — Install from shadcn (if nothing exists)

Only if the component is absent from both locations, install it via the shadcn CLI and place it in `components/ui/`:

```bash
npx shadcn@latest add <component-name>
# e.g.
npx shadcn@latest add dialog
npx shadcn@latest add table
npx shadcn@latest add badge
```

After installing, consider wrapping it in `components/shadcn-custom-wrappers/` as a `Custom*` component if the project will use it in multiple places with shared styling.

### Decision Flowchart

```
Need a UI component?
        │
        ▼
Does Custom* wrapper exist in /components/shadcn-custom-wrappers/?
        │
   Yes ─┤─ No
        │       │
Use it  │       ▼
        │  Does a shared component exist in /components/?
        │       │
        │  Yes ─┤─ No
        │       │       │
        │  Use it│       ▼
        │       │  Install via: npx shadcn@latest add <name>
        │       │  Then wrap in Custom* if reused with shared styles
```

---

## 22. Summary — Standards at a Glance

| Standard | Implementation |
|----------|---------------|
| **Framework** | Next.js 15 App Router |
| **Language** | TypeScript strict mode |
| **Styling** | Tailwind v4 with CSS variable tokens |
| **Path alias** | `@/*` → project root |
| **API calls** | Single `apiFetch` wrapper in `libs/api.ts` |
| **Auth** | JWT via HttpOnly cookie + Bearer header; middleware guards |
| **Token refresh** | Silent single-retry on 401 |
| **Rate limiting** | Detect 429 → expose `Retry-After` → UI countdown |
| **Pagination** | `page` + `page_size` params; `buildQueryString` helper |
| **Filtering** | Extra params passed through `buildQueryString` |
| **Error UI** | `global-error.tsx` (root) + per-segment `error.tsx` |
| **Constants** | Centralized in `libs/constant.tsx` |
| **Helpers** | Pure functions in `libs/helper.tsx` |
| **Middleware** | Auth guard + header forwarding in `middleware.ts` |
| **Environment** | `.env.local` (not committed); `NEXT_PUBLIC_` for client vars |
| **Lint** | ESLint 9 flat config; `next/core-web-vitals` + TypeScript rules |
