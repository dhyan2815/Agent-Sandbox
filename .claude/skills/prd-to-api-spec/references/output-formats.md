\# Output Format Templates



Use the appropriate template based on the user's requested output format.

If no format was specified, default to Structured Markdown.



\---



\## Format 1 Structured Markdown (Default)



Use the full spec structure defined in SKILL.md Phase 2.

This is the recommended default — it is human-readable, framework-agnostic,

and easy for any developer to follow regardless of tooling.



No additional template needed — follow the SKILL.md spec sections directly.



\---



\## Format 2 OpenAPI 3.x YAML



Wrap the spec as a valid OpenAPI 3.1.0 document. Use this skeleton



```yaml

openapi 3.1.0

info

&#x20; title \[Product Name] API

&#x20; version 0.1.0

&#x20; description \[One-line description from PRD]



servers

&#x20; - url httpsapi.example.comv1

&#x20;   description Production



security

&#x20; - BearerAuth \[]



components

&#x20; securitySchemes

&#x20;   BearerAuth

&#x20;     type http

&#x20;     scheme bearer

&#x20;     bearerFormat JWT



&#x20; schemas

&#x20;   Error

&#x20;     type object

&#x20;     properties

&#x20;       error

&#x20;         type object

&#x20;         properties

&#x20;           code

&#x20;             type string

&#x20;           message

&#x20;             type string

&#x20;           field

&#x20;             type string

&#x20;             nullable true

&#x20;           details

&#x20;             type object



&#x20;   \[EntityName]

&#x20;     type object

&#x20;     required \[list required fields]

&#x20;     properties

&#x20;       id

&#x20;         type string

&#x20;         format uuid

&#x20;         readOnly true

&#x20;       \[field]

&#x20;         type \[type]

&#x20;         description \[description]

&#x20;         \[constraints as applicable minLength, maxLength, enum, minimum, maximum]



paths

&#x20; \[resources]

&#x20;   get

&#x20;     summary List \[resources]

&#x20;     operationId list\[Resources]

&#x20;     tags \[EntityName]

&#x20;     security

&#x20;       - BearerAuth \[]

&#x20;     parameters

&#x20;       - name cursor

&#x20;         in query

&#x20;         schema

&#x20;           type string

&#x20;       - name limit

&#x20;         in query

&#x20;         schema

&#x20;           type integer

&#x20;           default 20

&#x20;           maximum 100

&#x20;     responses

&#x20;       '200'

&#x20;         description Paginated list of \[resources]

&#x20;         content

&#x20;           applicationjson

&#x20;             schema

&#x20;               type object

&#x20;               properties

&#x20;                 data

&#x20;                   type array

&#x20;                   items

&#x20;                     $ref '#componentsschemas\[EntityName]'

&#x20;                 pagination

&#x20;                   type object

&#x20;                   properties

&#x20;                     next\_cursor

&#x20;                       type string

&#x20;                       nullable true

&#x20;                     has\_more

&#x20;                       type boolean

&#x20;       '401'

&#x20;         $ref '#componentsresponsesUnauthorized'



&#x20;   post

&#x20;     summary Create \[resource]

&#x20;     operationId create\[Resource]

&#x20;     tags \[EntityName]

&#x20;     requestBody

&#x20;       required true

&#x20;       content

&#x20;         applicationjson

&#x20;           schema

&#x20;             $ref '#componentsschemasCreate\[EntityName]Request'

&#x20;     responses

&#x20;       '201'

&#x20;         description Created

&#x20;         content

&#x20;           applicationjson

&#x20;             schema

&#x20;               $ref '#componentsschemas\[EntityName]'

&#x20;       '400'

&#x20;         $ref '#componentsresponsesBadRequest'

&#x20;       '422'

&#x20;         $ref '#componentsresponsesUnprocessableEntity'



&#x20; \[resources]{id}

&#x20;   parameters

&#x20;     - name id

&#x20;       in path

&#x20;       required true

&#x20;       schema

&#x20;         type string

&#x20;         format uuid

&#x20;   get

&#x20;     summary Get \[resource] by ID

&#x20;     operationId get\[Resource]

&#x20;     tags \[EntityName]

&#x20;     responses

&#x20;       '200'

&#x20;         description \[Resource] found

&#x20;         content

&#x20;           applicationjson

&#x20;             schema

&#x20;               $ref '#componentsschemas\[EntityName]'

&#x20;       '404'

&#x20;         $ref '#componentsresponsesNotFound'

&#x20;   patch

&#x20;     summary Update \[resource]

&#x20;     operationId update\[Resource]

&#x20;     tags \[EntityName]

&#x20;     requestBody

&#x20;       required true

&#x20;       content

&#x20;         applicationjson

&#x20;           schema

&#x20;             $ref '#componentsschemasUpdate\[EntityName]Request'

&#x20;     responses

&#x20;       '200'

&#x20;         description Updated

&#x20;         content

&#x20;           applicationjson

&#x20;             schema

&#x20;               $ref '#componentsschemas\[EntityName]'

&#x20;       '404'

&#x20;         $ref '#componentsresponsesNotFound'

&#x20;   delete

&#x20;     summary Delete \[resource]

&#x20;     operationId delete\[Resource]

&#x20;     tags \[EntityName]

&#x20;     responses

&#x20;       '200'

&#x20;         description Deleted

&#x20;         content

&#x20;           applicationjson

&#x20;             schema

&#x20;               type object

&#x20;               properties

&#x20;                 deleted

&#x20;                   type boolean

&#x20;       '404'

&#x20;         $ref '#componentsresponsesNotFound'



\# Repeat paths block for each entity



\# Add reusable responses under components

components

&#x20; responses

&#x20;   Unauthorized

&#x20;     description Missing or invalid auth token

&#x20;     content

&#x20;       applicationjson

&#x20;         schema

&#x20;           $ref '#componentsschemasError'

&#x20;   Forbidden

&#x20;     description Authenticated but insufficient permissions

&#x20;     content

&#x20;       applicationjson

&#x20;         schema

&#x20;           $ref '#componentsschemasError'

&#x20;   NotFound

&#x20;     description Resource not found

&#x20;     content

&#x20;       applicationjson

&#x20;         schema

&#x20;           $ref '#componentsschemasError'

&#x20;   BadRequest

&#x20;     description Invalid request body or parameters

&#x20;     content

&#x20;       applicationjson

&#x20;         schema

&#x20;           $ref '#componentsschemasError'

&#x20;   UnprocessableEntity

&#x20;     description Valid format but business rule violation

&#x20;     content

&#x20;       applicationjson

&#x20;         schema

&#x20;           $ref '#componentsschemasError'

&#x20;   Conflict

&#x20;     description State conflict or duplicate resource

&#x20;     content

&#x20;       applicationjson

&#x20;         schema

&#x20;           $ref '#componentsschemasError'

```



Notes for OpenAPI output

\- Every schema must use `$ref` to avoid duplication

\- All request schemas (Create, Update) must be separate from response schemas

\- Never inline schemas in path definitions — always reference components

\- Include `readOnly true` on system-generated fields (id, created\_at, updated\_at)

\- Include `writeOnly true` on fields like passwords



\---



\## Format 3 GraphQL SDL



Use when the user has requested GraphQL. Structure



```graphql

\# Scalars

scalar DateTime

scalar UUID



\# Enums — one per entity state machine

enum \[EntityName]Status {

&#x20; \[STATE\_1]

&#x20; \[STATE\_2]

}



\# Types — one per entity

type \[EntityName] {

&#x20; id UUID!

&#x20; \[field] \[Type]!         # Required field

&#x20; \[field] \[Type]          # Optional field

&#x20; \[relation] \[OtherType]! # Eager-loaded relation

&#x20; \[relation] \[\[OtherType!]!]! # One-to-many relation

&#x20; createdAt DateTime!

&#x20; updatedAt DateTime!

}



\# Input types — separate for create and update

input Create\[EntityName]Input {

&#x20; \[field] \[Type]!

&#x20; \[field] \[Type]

}



input Update\[EntityName]Input {

&#x20; \[field] \[Type]

}



\# Pagination wrapper — use for all list queries

type \[EntityName]Connection {

&#x20; nodes \[\[EntityName!]!]!

&#x20; pageInfo PageInfo!

&#x20; totalCount Int!

}



type PageInfo {

&#x20; hasNextPage Boolean!

&#x20; hasPreviousPage Boolean!

&#x20; startCursor String

&#x20; endCursor String

}



\# Filter input — one per entity with list query

input \[EntityName]Filter {

&#x20; \[field] \[Type]           # Exact match

&#x20; \[field]\_contains String  # Full-text

&#x20; \[field]\_gte \[Type]       # Greater than or equal

&#x20; \[field]\_lte \[Type]       # Less than or equal

}



\# Root types

type Query {

&#x20; \[entityName](id UUID!) \[EntityName]

&#x20; \[entityNames](

&#x20;   first Int

&#x20;   after String

&#x20;   filter \[EntityName]Filter

&#x20;   orderBy \[EntityName]OrderBy

&#x20; ) \[EntityName]Connection!

}



type Mutation {

&#x20; create\[EntityName](input Create\[EntityName]Input!) \[EntityName]!

&#x20; update\[EntityName](id UUID!, input Update\[EntityName]Input!) \[EntityName]!

&#x20; delete\[EntityName](id UUID!) Boolean!

&#x20; # State transitions

&#x20; \[transitionName](id UUID!) \[EntityName]!

}



type Subscription {

&#x20; # Only include if PRD requires real-time updates

&#x20; \[entityName]Updated(id UUID!) \[EntityName]!

}



\# Directive for auth

directive @auth(roles \[\[Role!]!]) on FIELD\_DEFINITION



\# Apply auth directives inline on QueryMutation fields

```



Notes for GraphQL SDL output

\- Always use `!` (non-null) on fields that are guaranteed to have a value

\- Never use generic `JSON` scalar — define explicit types for all fields

\- Separate Create and Update input types — Update fields are always optional

\- Document role requirements as a comment above each resolver if directives aren't supported

\- List all permissions in a separate `# Auth Rules` section at the bottom of the SDL



\---



\## Format 4 Postman Collection JSON



Use when the user requests a Postman-compatible output.

Generate a valid Postman Collection v2.1 JSON structure



```json

{

&#x20; info {

&#x20;   name \[Product Name] API,

&#x20;   schema httpsschema.getpostman.comjsoncollectionv2.1.0collection.json,

&#x20;   description \[PRD description]

&#x20; },

&#x20; auth {

&#x20;   type bearer,

&#x20;   bearer \[

&#x20;     { key token, value {{auth\_token}}, type string }

&#x20;   ]

&#x20; },

&#x20; variable \[

&#x20;   { key base\_url, value httpsapi.example.comv1 },

&#x20;   { key auth\_token, value  }

&#x20; ],

&#x20; item \[

&#x20;   {

&#x20;     name \[EntityName],

&#x20;     item \[

&#x20;       {

&#x20;         name List \[EntityName]s,

&#x20;         request {

&#x20;           method GET,

&#x20;           url {

&#x20;             raw {{base\_url}}\[resources]limit=20,

&#x20;             host \[{{base\_url}}],

&#x20;             path \[\[resources]],

&#x20;             query \[

&#x20;               { key limit, value 20 },

&#x20;               { key cursor, value , disabled true }

&#x20;             ]

&#x20;           },

&#x20;           description \[description]

&#x20;         }

&#x20;       },

&#x20;       {

&#x20;         name Create \[EntityName],

&#x20;         request {

&#x20;           method POST,

&#x20;           header \[

&#x20;             { key Content-Type, value applicationjson }

&#x20;           ],

&#x20;           url {{base\_url}}\[resources],

&#x20;           body {

&#x20;             mode raw,

&#x20;             raw {n  \[field] \[example\_value]n},

&#x20;             options { raw { language json } }

&#x20;           },

&#x20;           description \[description]

&#x20;         }

&#x20;       }

&#x20;     ]

&#x20;   }

&#x20; ]

}

```



Notes for Postman output

\- Always use environment variables (`{{base\_url}}`, `{{auth\_token}}`) — never hardcode values

\- Group requests by entity in folders (`item` arrays)

\- Include example request bodies for every POSTPATCH endpoint

\- Add a `description` on every request explaining business rules and expected errors

\- Include a Auth folder at the top with Login  Refresh Token  Logout requests

