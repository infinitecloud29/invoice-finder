# Security Specification — Invoice Finder

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: A user can only read, list, create, update, or delete their own `/users/{userId}` profile and `/users/{userId}/datasets/{datasetId}` subcollections. Cross-user reads and writes are forbidden.
2. **Verified Email Mandate**: All read/write access to user profiles and datasets requires `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Immutable Identity & Timestamps**: `uid`, `ownerId`, `datasetId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must match `request.time`.
4. **Master Gate & Atomicity**: Dataset chunks under `/users/{userId}/datasets/{datasetId}/chunks/{chunkId}` require the parent `/users/{userId}/datasets/{datasetId}` document to exist (via `exists()` or `existsAfter()` during atomic batch write) and share the same `ownerId`.
5. **Bounded Payloads**: All IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), strings are bounded, and `rows` arrays in chunks are strictly `1..100` map elements.

## 2. Dirty Dozen Attack Payloads
1. **Unauthenticated read of `/users/userA`** -> `PERMISSION_DENIED`
2. **Cross-user read of `/users/userA` while signed in as `userB`** -> `PERMISSION_DENIED`
3. **Unverified email write to `/users/userA` (`email_verified: false`)** -> `PERMISSION_DENIED`
4. **Shadow field injection (`isAdmin: true`) on `/users/userA` create** -> `PERMISSION_DENIED`
5. **Identity spoofing (`uid: "userB"`) when writing `/users/userA`** -> `PERMISSION_DENIED`
6. **Client-forged `createdAt` timestamp not equal to `request.time`** -> `PERMISSION_DENIED`
7. **Mutating `createdAt` or `uid` during `/users/userA` update** -> `PERMISSION_DENIED`
8. **Blanket `list` query on `/users` collection** -> `PERMISSION_DENIED`
9. **Oversized document ID (>128 chars or invalid chars) on `/datasets/{datasetId}`** -> `PERMISSION_DENIED`
10. **Orphaned chunk write to `/users/userA/datasets/missingId/chunks/c0` without parent dataset** -> `PERMISSION_DENIED`
11. **Chunk `rows` array exceeding 100 items or empty `[]`** -> `PERMISSION_DENIED`
12. **Cross-user dataset list query on `/users/userA/datasets` by `userB`** -> `PERMISSION_DENIED`
