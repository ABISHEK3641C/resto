# Magadh Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Safety Net**: Every path not explicitly matched is denied for all reads and writes.
2. **Role Integrity**: Guests cannot self-assign `owner` or `admin` privileges in `/users/{userId}` or write to `/admins/{adminId}`. Only verified owners (`akshatsharan60@gmail.com` with `email_verified == true` or existing `/admins/{uid}` documents) can manage `/admins`, `/dishes`, and `/restaurantSettings`.
3. **PII Isolation**: Email and contact details live only in `/users/{userId}/private/{docId}` and `/reservations/{reservationId}`, readable strictly by the owning UID or an admin.
4. **Reservation State Machine**: Guests can only create reservations with `userId == request.auth.uid`, `status == 'pending'`, and server `request.time` timestamps. Guests can only transition their own `pending` or `confirmed` reservation to `cancelled`. Terminal states (`seated`, `cancelled`) cannot be modified by guests.
5. **Catalog Integrity**: Menu dishes in `/dishes/{dishId}` require strict types, bounded arrays (`elements.size() <= 6`), positive numeric pricing, and valid `categoryId` / `motif` enums.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/reservations/{id}` -> `PERMISSION_DENIED`.
2. Unverified email (`email_verified: false`) attempting spoofed admin access -> `PERMISSION_DENIED`.
3. Non-owner user attempting to create `/admins/{uid}` -> `PERMISSION_DENIED`.
4. Guest user attempting `role: "owner"` on `/users/{uid}` -> `PERMISSION_DENIED`.
5. Guest user reading another user's `/users/{otherUid}/private/info` -> `PERMISSION_DENIED`.
6. Guest user listing `/reservations` without `where('userId', '==', uid)` -> `PERMISSION_DENIED`.
7. Guest creating a reservation with `status: "confirmed"` directly -> `PERMISSION_DENIED`.
8. Guest creating a reservation with `userId: "other-user"` -> `PERMISSION_DENIED`.
9. Guest updating a `seated` reservation back to `pending` -> `PERMISSION_DENIED`.
10. Guest adding shadow field `isVip: true` on reservation create/update -> `PERMISSION_DENIED`.
11. Client supplying forged `createdAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`.
12. Non-admin modifying `/dishes/{dishId}` price or availability -> `PERMISSION_DENIED`.
