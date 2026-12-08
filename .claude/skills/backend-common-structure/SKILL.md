---
name: backend-common-structure
description: >
  Use this skill whenever working on a NestJS backend project that follows the 
  backend-common-structure-master pattern. It provides the exact standards for
  rate limiting, filtering, pagination, validation, logging, webhooks, Swagger,
  permissions, date/time handling, queues, and code organisation. Reference this
  skill when creating new modules, features, or when you are dropped into a 
  mid-project context and need to understand how things are built.
---

# Backend Common Structure Skill

This skill describes the standards and conventions used across NestJS backend
projects derived from **backend-common-structure-master**.

---

## 1. Project Layout (macro)

```
src/
  main.ts           – Bootstrap: ValidationPipe(whitelist+transform), Helmet, Swagger, JSON limit
  app.module.ts     – Root: ConfigModule, ThrottlerModule, PrismaModule, ScheduleModule, APP_GUARD
  keys.ts           – All enums, constants, and settings (single source of truth)
  core/             – Data-access services only (no controllers)
  modules/          – Feature modules (admin, queue, seed)
  shared/           – Decorators, DTOs, Guards, Interceptors, Helpers, ROs, Modules
```

---

## 2. Rate Limiting

- **Library**: `@nestjs/throttler` v6
- **Global default**: `100 requests / 60 000 ms` registered in `ThrottlerModule.forRoot()`
- **Global guard**: `ThrottlerBehindProxyGuard` provided as `APP_GUARD`
  - Reads real IP from `X-Forwarded-For` header (proxy-aware)
- **Skip per route/controller**: `@SkipThrottle()` from `shared/decorators/skip-throttle.decorator.ts`

```typescript
// app.module.ts
ThrottlerModule.forRoot([{ name: 'default', ttl: 60000, limit: 100 }])

// usage in controller
@SkipThrottle()
@Get('health')
healthCheck() { ... }
```

---

## 3. Filtering / Search / Pagination

Extend `BaseQueryCoreDto` for every list endpoint:

| Field | Type | Constraint | Purpose |
|---|---|---|---|
| `skip` | number | optional | Offset |
| `take` | number | max 50 | Page size |
| `orderBy` | string[] | format `field\|asc` | Sort (supports dot-notation for nested) |
| `include` | string[] | dot-notation | Prisma relations |
| `search_column` | string[] | — | Columns to search |
| `search` | string | — | Search term (case-insensitive OR) |

Use `BaseQueryCoreService.generatePrismaQuery(dto)` to convert the DTO to a Prisma-ready object.

**Max page size** is enforced by `MAX_FIND_ALL_LIMIT = 50` in `keys.ts`.

**Standard list response** (`ListRO`):
```typescript
{ total: number; hasMany: boolean; count: number }
```

---

## 4. Global Validation

```typescript
// main.ts
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
```

- `whitelist: true` → unknown fields are stripped
- `transform: true` → auto-coercion from query strings

### Custom Validators (from `shared/decorators/custom-validations.decorator.ts`)

All accept optional `format` override and are based on **Luxon** dates (formats defined in `DATE_SETTINGS` inside `keys.ts`).

```
@ValidateDateTime()       – validates format
@ValidateTime()           – validates format
@ValidateMonth()          – validates format
@ValidateYear()           – validates format
@IsFutureDateTime()       – must be ≥ now UTC
@IsPastDateTime()         – must be ≤ now UTC
@IsFutureDate()           – must be ≥ today UTC
@IsPastDate()             – must be ≤ today UTC
@IsFutureMonth()          – must be ≥ current month
@IsFutureYear()           – must be ≥ current year
@IsGreaterThanDateTime({ field })  – cross-field comparison
@IsGreaterThanDate({ field })
@IsGreaterThanTime({ field })
@ValidatePhone()           – 10-digit numeric
@ValidateCountryCode()     – +1 to +9999
```

---

## 5. Interceptors

### ApiActivityInterceptor (`shared/interceptor/logger.interceptor.ts`)
- Logs every request + response into `api_activity` collection
- Toggled by `APPLY_LOGGER=true` env var
- Excluded routes: `ExcludeRouteLog` array in `keys.ts` (empty by default)
- Enable globally by uncommenting `APP_INTERCEPTOR` in `app.module.ts`

### RepostWebhookInterceptor (`shared/interceptor/webhook.interceptor.ts`)
- Mixin interceptor — applied per route
- Logs webhook calls into `webhook_activity` collection
- Toggled by `SHOULD_REPOST_WEBHOOKS=true` env var

```typescript
@UseInterceptors(RepostWebhookInterceptor('payment_webhook'))
@Post('webhook/payment')
handlePayment(@Body() body: any) { ... }
```

---

## 6. Swagger

- Always enabled at `/api`
- Bearer auth + `timezone` API key header configured globally
- Use `@CustomApiResponse(...)` from `shared/decorators/api-response.decorator.ts`:

```typescript
@CustomApiResponse({
  description: 'User list',
  type: UserListRO,
  isCreated: false,       // true → 201, false → 200
  isBadRequest: true,     // adds 400 docs
  isAuthorization: true,  // adds 401 docs
})
```

---

## 7. Date / Time Settings

All in `keys.ts → DATE_SETTINGS`:

```
DEFAULT_TZ:        'UTC'
DATE_FORMAT:       'yyyy-MM-dd'
TIME_FORMAT:       'HH:mm:ss'
DATE_TIME_FORMAT:  'yyyy-MM-dd HH:mm:ss'
MONTH_FORMAT:      'MM'
YEAR_FORMAT:       'yyyy'
CSV_DATE_FORMAT:   'dd-MMM-yyyy'
```

Always use **Luxon** for parsing/formatting: `DateTime.fromFormat(val, format)`.

---

## 8. Queue (Bull)

Import `DEFAULT_QUEUE_SETTINGS` from `keys.ts` when registering queues:

```typescript
BullModule.forRoot(DEFAULT_QUEUE_SETTINGS)
```

Redis connection is read from env vars: `REDIS_DB_HOST`, `REDIS_DB_PORT`, `REDIS_DB_USERNAME`, `REDIS_DB_PASSWORD`, `REDIS_DB_NAME`.

Queue prefix: `{charlie}`. Jobs auto-removed on complete.

---

## 9. Permissions / RBAC

Roles follow the naming convention `<ROLE_NAME>_PERMISSION_GROUP` (e.g. `SUPER_ADMIN_PERMISSION_GROUP`, `MANAGER_PERMISSION_GROUP`). Define all role constants in `keys.ts` and reference them via the shared `PERMISSION_DATA_TYPE` enum — never use raw strings in code.

Actions: `CREATE`, `UPDATE`, `DELETE`, `VIEW` (from `PERMISSION_DATA_TYPE` enum).

Permission data is seeded via `SeedModule` and stored in the database.

---

## 10. Security Defaults

| Concern | Setting |
|---|---|
| Helmet | Enabled (CSP disabled for Swagger) |
| CORS | Enabled globally |
| Body size | 1 000 MB JSON limit |
| Auth | JWT (passport-jwt) |
| Password | bcrypt |
| Rate limit | 100 req/min, proxy-aware |

---

## 11. OTP / Token Settings

```
OTP: 6 digits, 5-minute expiry
Invitation token: 64 chars, 48-hour expiry (2 880 min)
Reset password token: 64 chars, 5-minute expiry
```

Default dev OTP: `987654`. Controlled by `SEND_OTP` constant.

---

## 12. Adding a New Feature (checklist)

1. Create `src/core/<name>-core/` with `.module.ts` + `.service.ts` (data access only)
2. Create `src/modules/<domain>/<feature>/` with `.controller.ts`, `.service.ts`, `.module.ts`, `dto/`, 
3. Extend `BaseQueryCoreDto` for list endpoints
4. Respond with `ListRO`-compatible shape
5. Use `@CustomApiResponse(...)` on all endpoints
6. Register the module in the parent feature module, then in `app.module.ts`
7. Apply `@SkipThrottle()` only on truly public, non-sensitive routes

---

## 13. Environment Variables (required)

```
PORT, ENV, DB_URL
REDIS_DB_HOST, REDIS_DB_PORT, REDIS_DB_USERNAME, REDIS_DB_PASSWORD, REDIS_DB_NAME
AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, S3_BUCKET_NAME, S3_BUCKET_FOLDER
TWILIO_ACCOUNT_SID, TWILIO_API_KEY, TWILIO_API_SECRET, TWILIO_FROM_NO, TWILIO_MESSAGING_SERVICE_SID
SENDGRID_KEY, SENDGRID_FROM_EMAIL, SENDGRID_FROM_NAME
FIREBASE_PROJECT_ID, FIREBASE_PRIVATE_KEY, FIREBASE_CLIENT_EMAIL
BULL_USERNAME, BULL_PASSWORD
MAGIC_BELL_API_KEY, MAGIC_BELL_API_SECRET
STRIPE_KEY
APPLY_LOGGER          (true/false)
SHOULD_REPOST_WEBHOOKS (true/false)
```
