# Security Specification — Ruang Fokus Cloud Sync

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document in `/users/{userId}`, `/users/{userId}/todos/{todoId}`, `/users/{userId}/journal/{entryId}`, and `/users/{userId}/notes/{noteId}` belongs strictly to a verified Firebase Auth user (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate**: Subcollection records (`todos`, `journal`, `notes`) cannot be created or mutated unless the parent `/users/{userId}` workspace document exists and its `ownerId` matches `request.auth.uid`.
3. **Immutable Identity & Creation Timestamp**: `ownerId` and `createdAt` can never be altered after document creation.
4. **Server Temporal Integrity**: `createdAt` must equal `request.time` on `create`, and `updatedAt` must equal `request.time` on both `create` and `update`.
5. **Bounded Payload & Strict Keys**: Every string has explicit `.size()` caps synchronized verbatim with `firebase-blueprint.json`, numeric ranges are bounded, enums are allowlisted, and ghost/shadow fields are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Request with `request.auth == null` attempting to read or create `/users/u1/todos/t1`. -> `PERMISSION_DENIED`
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creating a todo. -> `PERMISSION_DENIED`
3. **Cross-User Identity Spoofing**: Authenticated user `u2` writing to `/users/u1/todos/t1` with `ownerId: "u1"`. -> `PERMISSION_DENIED`
4. **Owner Field Tampering**: Authenticated user `u1` creating `/users/u1/todos/t1` with `ownerId: "u2"`. -> `PERMISSION_DENIED`
5. **Shadow / Ghost Field Injection**: Creating a `TodoItem` with extra field `isAdmin: true`. -> `PERMISSION_DENIED`
6. **Orphaned Subcollection Write**: Creating `/users/u1/notes/n1` before `/users/u1` workspace document exists. -> `PERMISSION_DENIED`
7. **ID Poisoning**: Creating `/users/u1/todos/` with invalid/oversized doc ID (`"../evil$"` or >128 chars). -> `PERMISSION_DENIED`
8. **String Overflow (Denial of Wallet)**: Creating a `TodoItem` with `text` > 120 chars or `JournalEntry` with `text` > 280 chars or `StickyNote` with `text` > 500 chars. -> `PERMISSION_DENIED`
9. **Client Timestamp Forgery**: Creating a document with a backdated client timestamp (`createdAt != request.time`). -> `PERMISSION_DENIED`
10. **Immortal Field Mutation**: Updating a `TodoItem` while attempting to change `ownerId` or `createdAt`. -> `PERMISSION_DENIED`
11. **Value Poisoning on Update**: Updating a `StickyNote` with invalid `color: "neon_rainbow"` or out-of-bounds `x: -99999`. -> `PERMISSION_DENIED`
12. **Blanket List Scraping**: User `u2` issuing a list query on `/users/u1/journal` or querying without `ownerId == request.auth.uid`. -> `PERMISSION_DENIED`
