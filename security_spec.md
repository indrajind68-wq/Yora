# MyCarePe Security Specification

## Data Invariants
1. **Default Deny**: All unmatched paths deny `read` and `write`.
2. **Verified Identity**: Write operations require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Role Protection**: Users may only register with role `user` or `professional`. Admin privileges come exclusively from `/admins/{uid}` or verified admin email (`indrajind68@gmail.com`). Users cannot mutate `role` or `walletBalance` after creation.
4. **PII Isolation**: Email and phone reside exclusively in `/users/{userId}/private/info` and are readable only by the owning user or verified admin.
5. **Booking Integrity**: Every booking must reference an existing `/professionals/{professionalId}` document, copy its `ownerId` as `professionalOwnerId`, and set initial `status == 'pending'`. Once `completed` or `cancelled`, non-admins cannot update the booking.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.
7. **Strict Keys & Sizes**: Every string, number, enum, and document ID is strictly validated and bounded. Shadow fields are rejected via `hasOnly()`.
8. **Immutable Ledger**: `/transactions/{transactionId}` records cannot be updated or deleted by non-admins.

## Dirty Dozen Adversarial Payloads
1. **Role Escalation**: User creates `/users/{uid}` with `{ role: "admin" }`.
2. **Shadow Field Injection**: User creates `/users/{uid}` with `{ isVerified: true }`.
3. **Balance Forgery**: User updates `/users/{uid}` setting `{ walletBalance: 999999 }`.
4. **Cross-User PII Read**: Authenticated user A reads `/users/userB/private/info`.
5. **Unverified Email Write**: Token has `email: "indrajind68@gmail.com"` but `email_verified: false`.
6. **ID Poisoning**: Creating `/bookings/{200-char-junk-id}`.
7. **Orphan Booking**: Creating `/bookings/b1` referencing nonexistent `professionalId`.
8. **Fake Professional Owner**: Creating `/bookings/b1` with `professionalOwnerId` not matching the professional doc's `ownerId`.
9. **Terminal Booking Tamper**: Client updates a `completed` booking back to `pending`.
10. **Status Skip**: Client sets booking `status: "completed"` directly on create.
11. **Client Timestamp Spoof**: Creating `/trustAgreements/t1` with backdated `createdAt`.
12. **Ledger Deletion**: User deletes `/transactions/tx1`.
