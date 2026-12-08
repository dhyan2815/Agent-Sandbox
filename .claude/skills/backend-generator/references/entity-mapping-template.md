# Entity-to-Endpoint Mapping Template

Use this template during **Phase 0, Step 0.3** to map every API spec entity
to its backend implementation components. Present this table to the user for
confirmation before proceeding with code generation.

---

## How to Fill This Template

1. **Entity Name** — The entity name from the API specification
2. **Prisma Model** — The corresponding Prisma model name (PascalCase)
3. **Endpoints** — All endpoints for this entity from the API spec (method + path)
4. **Auth Required** — Whether the endpoint requires authentication
5. **Roles** — Which roles can access (from the API spec permission matrix)
6. **State Machine** — Whether this entity has state transitions
7. **Side Effects** — Any async operations triggered (emails, notifications, queue jobs)
8. **Module Path** — Where the NestJS module will live in `src/modules/`

---

## Mapping Table

Present this to the user and ask them to confirm or adjust:

```
| # | Entity     | Prisma Model | Endpoints                           | Auth | Roles        | State Machine | Side Effects           | Module Path              |
|---|------------|-------------|-------------------------------------|------|--------------|---------------|------------------------|--------------------------|
| 1 | User       | User        | CRUD + login/register/refresh/me    | Mixed| Admin, Self  | No            | Email on register      | modules/admin/user       |
| 2 | [Entity]   | [Model]     | GET, POST, PATCH, DELETE             | Yes  | [roles]      | Yes/No        | [effects]              | modules/[domain]/[feat]  |
| 3 | [Entity]   | [Model]     | CRUD + POST /{id}/[transition]       | Yes  | [roles]      | Yes           | [effects]              | modules/[domain]/[feat]  |
```

---

## Questions to Ask the User

After presenting the initial mapping, ask:

1. **Are all entities accounted for?**
   "I've mapped [N] entities from your API spec. Are there any entities
   I'm missing, or any that should be removed?"

2. **Are the endpoint assignments correct?**
   "I've listed the endpoints for each entity. Does this look right?
   Should any entity have additional endpoints?"

3. **Are the module paths correct?**
   "I've proposed this module organization. Would you like to
   restructure any modules differently?"

4. **Are there entities not in the API spec that need backend support?**
   "For example: audit logs, api_activity, webhook_activity, or
   system configuration tables?"

5. **What database provider should Prisma use?**
   "MongoDB (default from backend-common-structure) or PostgreSQL?"

6. **Soft delete or hard delete?**
   "Should deleted records be soft-deleted (kept with deleted_at timestamp)
   or hard-deleted (permanently removed) by default?"

7. **Are there any cross-cutting concerns?**
   "For example: all entities need created_by tracking, multi-tenancy,
   or audit logging?"

---

## Entity Classification

Classify each entity by its role in the system:

| Classification | Description | Example |
|---------------|-------------|---------|
| **Core** | Primary business entity, full CRUD | Order, Product, User |
| **Sub-resource** | Belongs to a core entity, accessed via parent | OrderItem, Comment |
| **Lookup** | Reference data, rarely changes | Category, Tag, Role |
| **System** | Infrastructure, not directly user-facing | ApiActivity, WebhookActivity |
| **Auth** | Authentication & authorization | User (auth part), Token, Permission |
| **Join** | Many-to-many bridge with extra fields | OrderItem, ProjectMember |

---

## Endpoint Pattern Detection

For each entity, detect which endpoint patterns apply:

### Standard CRUD
```
GET    /[resources]           → List with pagination, filter, sort
GET    /[resources]/{id}      → Fetch single
POST   /[resources]           → Create
PATCH  /[resources]/{id}      → Partial update
DELETE /[resources]/{id}      → Delete (soft/hard)
```

### State Transitions
```
POST   /[resources]/{id}/[transition-name]  → State change (approve, cancel, etc.)
```

### Sub-resources
```
GET    /[parents]/{parentId}/[children]           → List children
POST   /[parents]/{parentId}/[children]           → Create child
PATCH  /[parents]/{parentId}/[children]/{childId} → Update child
DELETE /[parents]/{parentId}/[children]/{childId} → Delete child
```

### Auth Endpoints
```
POST   /auth/login           → Login
POST   /auth/register        → Register
POST   /auth/token/refresh   → Refresh token
POST   /auth/logout          → Logout
GET    /auth/me              → Current user profile
POST   /auth/forgot-password → Request password reset
POST   /auth/reset-password  → Reset password with token
```

### File Upload
```
POST   /uploads              → Upload file (multipart/form-data)
GET    /uploads/{id}         → Get file metadata
DELETE /uploads/{id}         → Delete file
```

---

## Derived Outputs

Once the mapping is confirmed, derive these outputs for subsequent phases:

### 1. Prisma Model List (for Phase 2)

```
Models to generate:
  - User (fields: email, name, role, password_hash, ...)
  - Order (fields: total, status, user_id, ...)
  - Product (fields: name, price, description, ...)
  ...

Enums to generate:
  - OrderStatus (DRAFT, PENDING, PAID, ...)
  - UserRole (ADMIN, MANAGER, VIEWER, ...)
  ...

Relations:
  - User 1:N Order
  - Order N:M Product (via OrderItem)
  ...
```

### 2. Core Service List (for Phase 3)

```
Core services to generate:
  - UserCoreService (findAll, findOne, create, update, delete)
  - OrderCoreService (findAll, findOne, create, update, delete, transition methods)
  ...
```

### 3. Module List (for Phase 4)

```
Feature modules to generate:
  modules/
  ├── admin/
  │   ├── user/         (UserController, UserService, DTOs, ROs)
  │   └── settings/     (SettingsController, SettingsService)
  ├── order/
  │   ├── order/        (OrderController, OrderService, DTOs, ROs)
  │   └── order-item/   (OrderItemController, OrderItemService)
  ├── auth/             (AuthController, AuthService, JWT strategy, guards)
  ├── seed/             (SeedModule, SeedService)
  └── queue/            (QueueModule, processors)
```

### 4. Permission Map (for Phase 5)

```
Permission constants to generate in keys.ts:
  SUPER_ADMIN_PERMISSION_GROUP → full access
  ADMIN_PERMISSION_GROUP → manage users, view orders
  MANAGER_PERMISSION_GROUP → manage orders, view products
  VIEWER_PERMISSION_GROUP → read-only access

Per-endpoint permissions:
  POST   /users          → [SUPER_ADMIN, ADMIN]
  GET    /users          → [SUPER_ADMIN, ADMIN]
  PATCH  /users/{id}     → [SUPER_ADMIN, ADMIN, Self]
  DELETE /users/{id}     → [SUPER_ADMIN]
  POST   /orders         → [ADMIN, MANAGER]
  ...
```

### 5. Side Effects List (for Phase 4 service methods)

```
Side effects to implement:
  - User created → Send welcome email
  - Order status → PAID → Send confirmation email
  - Order status → SHIPPED → Send tracking notification
  - Password reset requested → Send reset email
  ...
```

### 6. Queue Job List (for Phase 6 integration)

```
Queue jobs to generate:
  - email-queue → Send emails (welcome, confirmation, reset)
  - notification-queue → Push notifications
  - report-queue → Generate reports (if applicable)
  ...
```
