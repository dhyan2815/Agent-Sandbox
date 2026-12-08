# API Spec to Prisma Schema — Mapping Reference

This reference defines how to transform entity definitions from a `prd-to-api-spec`
output into Prisma schema models for the NestJS backend.

---

## 1. Primitive Type Mapping

| API Spec Type | Prisma Type | Decorator / Attribute | Notes |
|---------------|------------|----------------------|-------|
| `string` | `String` | — | Default string type |
| `string` (format: UUID) | `String` | `@id @default(uuid())` | Primary key |
| `string` (format: ISO 8601) | `DateTime` | `@default(now())` for created_at | Timestamps |
| `string` (format: email) | `String` | `@unique` | Unique constraint |
| `string` (format: URL) | `String` | — | URLs stored as strings |
| `string` (format: phone) | `String` | — | Phone numbers as strings |
| `integer` | `Int` | — | Whole numbers |
| `number` | `Float` | — | Floating point |
| `boolean` | `Boolean` | `@default(false)` | Defaults to false unless spec says otherwise |
| `enum:[val1,val2]` | `Enum` | — | Define as Prisma enum |
| `object` | `Json` or relation | — | Use Json for unstructured, relation for structured |
| `array` of objects | Relation `[]` | — | One-to-many or many-to-many |
| `array` of primitives | `Json` | — | Prisma doesn't support primitive arrays in all DBs |
| `file` | `String` | — | URL stored as string |
| `null` | — | `?` suffix | Optional field in Prisma |

---

## 2. System Fields Template

Every model MUST include these system-generated fields:

```prisma
model [ModelName] {
  id         String   @id @default(uuid())
  created_at DateTime @default(now())
  updated_at DateTime @updatedAt
  deleted_at DateTime?                      // Soft delete — omit only if spec says hard delete

  // ... entity-specific fields below
}
```

### Field rules:

- `id` — Always UUID, always `@id @default(uuid())`
- `created_at` — Always `DateTime @default(now())`
- `updated_at` — Always `DateTime @updatedAt`
- `deleted_at` — `DateTime?` (nullable) for soft delete; omit only if the API spec explicitly states hard delete for this entity
- **Never** include system fields in Create or Update DTOs — they are managed by Prisma

---

## 3. Model Generation Template

For each entity in the API spec, generate:

```prisma
// ─── [EntityName] ──────────────────────────────────────────────────────────

model [ModelName] {
  // System fields
  id         String   @id @default(uuid())
  created_at DateTime @default(now())
  updated_at DateTime @updatedAt
  deleted_at DateTime?

  // Required fields (from spec: Required = yes, Editable = yes/no)
  [field_name]  [PrismaType]                   // [description from spec]

  // Optional fields (from spec: Required = no)
  [field_name]  [PrismaType]?                  // [description from spec]

  // Enum fields (from spec: enum or state machine)
  [status]      [EnumName]   @default([INITIAL_STATE])  // [state machine description]

  // Unique fields (from spec: constraints mention uniqueness)
  [field_name]  [PrismaType] @unique           // [description]

  // Relations
  [relation]    [RelatedModel]   @relation(fields: [[fk_field]], references: [id])
  [fk_field]    String

  [relation]    [RelatedModel][]               // One-to-many (this model is the "one")

  // Indexes
  @@index([[field_name]])                      // Add for frequently filtered/sorted fields
  @@map("[table_name]")                        // Snake_case table name if different from model
}
```

---

## 4. Enum Generation Template

For each entity state machine or enum field in the API spec:

```prisma
enum [EnumName] {
  [STATE_1]    // [description — e.g., "Initial state when created"]
  [STATE_2]    // [description — e.g., "After admin approval"]
  [STATE_3]    // [description — e.g., "Terminal state — cannot transition further"]
}
```

### Naming conventions:

- Enum name: PascalCase matching entity + field (e.g., `OrderStatus`, `UserRole`)
- Values: UPPER_SNAKE_CASE (e.g., `PENDING`, `ACTIVE`, `CANCELLED`)
- Add a comment for each value describing when it applies

### Example:

```prisma
enum OrderStatus {
  DRAFT        // Order created but not submitted
  PENDING      // Submitted, awaiting payment
  PAID         // Payment confirmed
  PROCESSING   // Being prepared
  SHIPPED      // Dispatched to customer
  DELIVERED    // Received by customer
  CANCELLED    // Cancelled by user or admin
  REFUNDED     // Payment refunded
}
```

---

## 5. Relation Patterns

### 5.1 One-to-One

API spec says: "[Entity A] has one [Entity B]" or "[Entity B] belongs to [Entity A]"

```prisma
model User {
  id      String   @id @default(uuid())
  profile Profile?
}

model Profile {
  id      String @id @default(uuid())
  user    User   @relation(fields: [user_id], references: [id])
  user_id String @unique                    // @unique makes it 1:1
}
```

### 5.2 One-to-Many

API spec says: "[Entity A] has many [Entity B]s" or "[Entity B] belongs to [Entity A]"

```prisma
model User {
  id     String  @id @default(uuid())
  orders Order[]
}

model Order {
  id      String @id @default(uuid())
  user    User   @relation(fields: [user_id], references: [id])
  user_id String
}
```

### 5.3 Many-to-Many (Implicit)

API spec says: "[Entity A] has many [Entity B]s" AND "[Entity B] has many [Entity A]s"

```prisma
model Post {
  id   String @id @default(uuid())
  tags Tag[]
}

model Tag {
  id    String @id @default(uuid())
  posts Post[]
}
```

### 5.4 Many-to-Many (Explicit — with extra fields)

When the join needs additional data (e.g., quantity, role):

```prisma
model Order {
  id    String      @id @default(uuid())
  items OrderItem[]
}

model Product {
  id         String      @id @default(uuid())
  orderItems OrderItem[]
}

model OrderItem {
  id         String  @id @default(uuid())
  order      Order   @relation(fields: [order_id], references: [id])
  order_id   String
  product    Product @relation(fields: [product_id], references: [id])
  product_id String
  quantity   Int
  price      Float

  @@unique([order_id, product_id])
}
```

---

## 6. Constraint Mapping

| API Spec Constraint | Prisma Attribute | Notes |
|--------------------|--------------------|-------|
| Unique | `@unique` | On the field |
| Required | No `?` suffix | Field is NOT optional |
| Optional | `?` suffix | Field IS optional |
| Default value | `@default([value])` | Static default |
| Auto-generated | `@default(uuid())`, `@default(now())`, `@default(autoincrement())` | System-generated |
| Min / Max length | — | Enforced in NestJS DTO validation, not in Prisma |
| Min / Max value | — | Enforced in NestJS DTO validation, not in Prisma |
| Regex pattern | — | Enforced in NestJS DTO validation, not in Prisma |
| Cascade delete | `@relation(... onDelete: Cascade)` | When parent deletes, children delete |
| Set null on delete | `@relation(... onDelete: SetNull)` | When parent deletes, FK becomes null |
| Restrict delete | `@relation(... onDelete: Restrict)` | Prevent parent deletion if children exist |

---

## 7. Index Strategy

Add indexes for fields that are:
- Frequently used in `WHERE` clauses (filters)
- Frequently used in `ORDER BY` clauses (sorting)
- Used as foreign keys (Prisma auto-indexes these in most cases)

```prisma
model Order {
  // ... fields

  @@index([user_id])           // FK — frequently joined
  @@index([status])            // Frequently filtered
  @@index([created_at])        // Frequently sorted
  @@index([user_id, status])   // Compound — common query pattern
}
```

---

## 8. Full Schema Template

```prisma
// ─── Prisma Schema ─────────────────────────────────────────────────────────
// Generated from API specification by backend-generator skill

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"         // or "postgresql" — match project requirements
  url      = env("DB_URL")
}

// ─── Enums ─────────────────────────────────────────────────────────────────

// [Generate all enums from API spec state machines and enum fields]

// ─── Models ────────────────────────────────────────────────────────────────

// [Generate all models from API spec entity definitions]
// [Add relations based on spec relationship definitions]
// [Add indexes based on filter/sort fields from endpoint definitions]
```

---

## 9. Prisma-to-DTO Field Mapping

When generating NestJS DTOs from the Prisma schema:

| Prisma Type | DTO Validator | Import |
|-------------|--------------|--------|
| `String` | `@IsString()` | `class-validator` |
| `String @unique` (email) | `@IsEmail()` | `class-validator` |
| `String` (UUID ref) | `@IsUUID()` | `class-validator` |
| `Int` | `@IsInt()` | `class-validator` |
| `Float` | `@IsNumber()` | `class-validator` |
| `Boolean` | `@IsBoolean()` | `class-validator` |
| `DateTime` | `@ValidateDateTime()` | `shared/decorators/custom-validations` |
| `Enum` | `@IsEnum([EnumName])` | `class-validator` |
| `Json` | `@IsObject()` | `class-validator` |
| Optional (`?`) | `@IsOptional()` | `class-validator` |
| Required (no `?`) | `@IsNotEmpty()` | `class-validator` |
| Array | `@IsArray()` + `@ValidateNested({ each: true })` | `class-validator`, `class-transformer` |

---

## 10. Generation Checklist

For each entity in the API spec:

```
□ Read entity definition (fields, types, constraints, relationships)
□ Map all fields to Prisma types using this reference
□ Determine relation types (1:1, 1:N, N:M)
□ Generate enum types for state machines / enum fields
□ Add system fields (id, created_at, updated_at, deleted_at)
□ Add unique constraints per spec
□ Add default values per spec
□ Add relation cascades per spec (onDelete behavior)
□ Add indexes for filtered/sorted fields per list endpoint definitions
□ Add @@map if table name differs from model name
□ Verify all FK fields are present and typed correctly
□ Cross-reference with all endpoint request/response schemas
```
