# Screen-to-Endpoint Mapping Template

Use this template during **Phase 0, Step 0.3** to map every Figma screen
to its corresponding API endpoints. Present this table to the user for
confirmation before proceeding with code generation.

---

## How to Fill This Template

1. **Screen Name** — The name of the Figma screen / frame (from the user's URLs)
2. **Figma URL** — The full Figma URL provided by the user
3. **Route Path** — The Next.js route path (e.g., `/dashboard`, `/users/[id]`)
4. **Route Group** — Which route group: `(auth)` for public, `(dashboard)` for protected
5. **API Endpoints Used** — Every endpoint this screen will call (method + path)
6. **Auth Required** — Whether the route requires authentication
7. **Roles** — Which roles can access this screen (from the API spec permission matrix)
8. **Page Type** — One of: `list`, `detail`, `form`, `dashboard`, `auth`, `static`

---

## Mapping Table

Present this to the user and ask them to confirm or adjust:

```
| # | Screen Name   | Figma URL  | Route Path    | Route Group   | API Endpoints Used                    | Auth | Roles     | Page Type |
|---|---------------|------------|---------------|---------------|---------------------------------------|------|-----------|-----------|
| 1 | Login         | [url]      | /login        | (auth)        | POST /auth/login                      | No   | Public    | auth      |
| 2 | Register      | [url]      | /register     | (auth)        | POST /auth/register                   | No   | Public    | auth      |
| 3 | Dashboard     | [url]      | /dashboard    | (dashboard)   | GET /stats, GET /recent-items         | Yes  | All       | dashboard |
| 4 | [Screen]      | [url]      | /[route]      | (dashboard)   | GET /[entity], POST /[entity]         | Yes  | [roles]   | list      |
| 5 | [Screen]      | [url]      | /[route]/[id] | (dashboard)   | GET /[entity]/{id}, PATCH /[entity]/{id} | Yes | [roles] | detail    |
```

---

## Questions to Ask the User

After presenting the initial mapping, ask:

1. **Are all screens accounted for?**
   "I've mapped [N] screens from your Figma URLs. Are there any screens
   I'm missing, or any that should be removed?"

2. **Are the API endpoint assignments correct?**
   "I've connected each screen to the API endpoints it will use.
   Does this look right? Should any screen use additional endpoints?"

3. **Are the route paths correct?**
   "I've proposed these URL paths for the routes. Would you like to
   change any of them?"

4. **Are there any screens without Figma designs?**
   "Some standard pages (404, error pages, settings) may not have Figma
   designs. Should I generate default versions for those?"

5. **Are there API endpoints not mapped to any screen?**
   "These endpoints from your API spec aren't used by any screen:
   [list]. Is this intentional, or should we add screens for them?"

---

## Route Group Assignment Rules

| Condition | Route Group | Example |
|-----------|-------------|---------|
| No auth required (login, register, forgot-password) | `(auth)` | `app/(auth)/login/page.tsx` |
| Auth required, visible to all authenticated users | `(dashboard)` | `app/(dashboard)/dashboard/page.tsx` |
| Auth required, admin-only | `(dashboard)` | `app/(dashboard)/users/page.tsx` (with permission check in component) |
| Static pages (landing, about, terms) | Root `app/` | `app/about/page.tsx` |

---

## Page Type Definitions

| Page Type | Characteristics | Common Hooks |
|-----------|-----------------|-------------|
| `auth` | Form-based, no auth required, redirects on success | `useState`, `authService` |
| `dashboard` | Multiple data widgets, overview stats | Multiple `apiGet` calls |
| `list` | Data table, pagination, filters, search, sort | `usePaginatedList`, `use<Entity>Mutations` |
| `detail` | Single entity view, edit/delete actions | `apiGet`, `use<Entity>Mutations` |
| `form` | Create/edit form, validation, submit | `useState`, `use<Entity>Mutations` |
| `static` | No API calls, informational content | None |

---

## Derived Outputs

Once the mapping is confirmed, derive these outputs for subsequent phases:

### 1. Route List (for Phase 1 scaffolding)

```
Routes to create:
  (auth)/login
  (auth)/register
  (dashboard)/dashboard
  (dashboard)/[entity-plural]
  (dashboard)/[entity-plural]/[id]
  ...
```

### 2. Entity List (for Phase 2 type generation)

```
Entities requiring types + services:
  - User (list, detail, create, update, delete)
  - Order (list, detail, create, state transitions)
  - Product (list, detail)
  ...
```

### 3. Component Candidates (for Phase 3 extraction)

```
Shared components likely needed:
  - Sidebar (appears on all dashboard screens)
  - Header (appears on all dashboard screens)
  - DataTable (appears on all list screens)
  - Form inputs (appears on all form/auth screens)
  ...
```

### 4. Permission Map (for Phase 5 integration)

```
Permission requirements:
  /dashboard    → any authenticated user
  /users        → ADMIN, SUPER_ADMIN
  /users/[id]   → ADMIN, SUPER_ADMIN (view), SUPER_ADMIN (delete)
  /orders       → ADMIN, MANAGER
  ...
```
