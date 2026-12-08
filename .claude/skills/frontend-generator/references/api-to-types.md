# API Spec to TypeScript Types — Mapping Reference

This reference defines how to transform entity definitions and endpoint
schemas from a `prd-to-api-spec` output into TypeScript interfaces for
the frontend.

---

## 1. Primitive Type Mapping

| API Spec Type | TypeScript Type | Notes |
|---------------|----------------|-------|
| `string` | `string` | Default string type |
| `string` (format: UUID) | `string` | UUIDs are strings in TS |
| `string` (format: ISO 8601) | `string` | Date-time strings; parse with `new Date()` when needed |
| `string` (format: URL) | `string` | URLs stored as strings |
| `string` (format: email) | `string` | Validated on form level, typed as string |
| `integer` | `number` | JavaScript has no separate integer type |
| `number` | `number` | Floating point |
| `boolean` | `boolean` | |
| `array` | `T[]` | Always specify the item type |
| `object` | Named interface | Create a separate interface |
| `enum:[val1,val2,val3]` | `'val1' \| 'val2' \| 'val3'` | String union type |
| `file` (in request) | `File` | Browser `File` object for uploads |
| `file` (in response) | `string` | URL string for download/display |
| `null` | `null` | Use in union types: `string \| null` |

---

## 2. Entity → Interface Template

For each entity in the API spec, generate **three interfaces**:

### 2.1 Base Entity Interface (Response Shape)

Matches the shape returned by `GET /entities/{id}`:

```typescript
/**
 * [Entity description from API spec]
 * Source: GET /[entities]/{id}
 */
export interface [EntityName] {
  // System-generated fields (never sent in requests)
  id: string;
  created_at: string;
  updated_at: string;

  // Entity fields (from spec field table)
  [field]: [type];       // Required field — [description]
  [field]?: [type];      // Optional field — [description]
  [field]: [type] | null; // Nullable field — [description]

  // Enum fields (from state machines or enum constraints)
  status: [EntityName]Status;

  // Relation fields (if API returns nested objects)
  [relation]: [RelatedEntity];        // Single relation
  [relation]: [RelatedEntity][];      // Array relation
}
```

### 2.2 Create Request Interface

Matches the request body of `POST /entities`:

```typescript
/**
 * Request body for creating a [entity].
 * Source: POST /[entities]
 */
export interface Create[EntityName]Request {
  // Only user-provided fields
  // Omit: id, created_at, updated_at (system-generated)
  // Omit: fields marked "Editable: no" in spec
  [field]: [type];       // Required — [description + constraints]
  [field]?: [type];      // Optional — [description]
}
```

### 2.3 Update Request Interface

Matches the request body of `PATCH /entities/{id}`:

```typescript
/**
 * Request body for updating a [entity].
 * Source: PATCH /[entities]/{id}
 */
export interface Update[EntityName]Request {
  // All fields optional (PATCH = partial update)
  // Only include fields marked "Editable: yes" in spec
  [field]?: [type];      // [description + constraints]
}
```

---

## 3. Enum / Union Type Template

For entity state machines or enum fields:

```typescript
/**
 * Possible statuses for [EntityName].
 * Transitions: [list valid transitions from spec]
 */
export type [EntityName]Status = 
  | '[state_1]'   // [description — initial state]
  | '[state_2]'   // [description]
  | '[state_3]';  // [description — terminal state]
```

For non-status enums:

```typescript
/**
 * [Description of enum purpose]
 */
export type [FieldName]Type = 
  | '[value_1]'
  | '[value_2]'
  | '[value_3]';
```

---

## 4. Paginated Response Template

Match the pagination contract from the API spec:

### Offset-based (default for this stack)

```typescript
/**
 * Paginated response for [EntityName] list.
 * Source: GET /[entities]
 */
export interface [EntityName]ListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: [EntityName][];
}
```

### Cursor-based

```typescript
export interface [EntityName]ListResponse {
  data: [EntityName][];
  pagination: {
    next_cursor: string | null;
    has_more: boolean;
  };
}
```

---

## 5. Error Response Type

Standard error shape (defined once, reused globally):

```typescript
/**
 * Standard API error response.
 * Consistent across all endpoints.
 */
export interface ApiError {
  error: {
    code: string;           // SNAKE_CASE error code
    message: string;        // Human-readable, safe for UI display
    field: string | null;   // Which field caused the error (for form errors)
    details: Record<string, unknown>;  // Additional context
  };
}
```

---

## 6. Relationship Handling

### Nested object in response

If the API returns a related entity inline:

```typescript
export interface Order {
  id: string;
  user: User;              // Full nested object
  items: OrderItem[];      // Array of nested objects
}
```

### Reference ID in request

If the API expects a reference ID in create/update:

```typescript
export interface CreateOrderRequest {
  user_id: string;         // Reference by ID, not nested object
  items: CreateOrderItemRequest[];
}
```

### Rule of thumb

- **Responses** may contain nested objects (use the entity interface)
- **Requests** typically use reference IDs (use `string` for the ID field)
- Check the API spec's request/response schemas to determine which pattern each endpoint uses

---

## 7. File / Upload Types

If the API spec includes file handling:

```typescript
// For endpoints that accept file uploads (multipart/form-data)
export interface UploadFileRequest {
  file: File;              // Browser File object
  // ... other form fields
}

// For endpoints that return file metadata
export interface FileMetadata {
  url: string;             // Download/display URL
  key: string;             // Storage key
  size: number;            // File size in bytes
  content_type: string;    // MIME type
}
```

---

## 8. Generating Types Checklist

For each entity in the API spec:

```
□ Read entity definition (fields, types, constraints, relationships)
□ Read all endpoints for this entity (to understand request/response shapes)
□ Create base [EntityName] interface (from GET response)
□ Create Create[EntityName]Request interface (from POST request body)
□ Create Update[EntityName]Request interface (from PATCH request body)
□ Create [EntityName]Status type (from state machine, if any)
□ Create [EntityName]ListResponse type (from list endpoint response)
□ Create any sub-entity types (for nested objects)
□ Export all types from the file
□ Add JSDoc comments with API spec references
```
