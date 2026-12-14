# KT Bites Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **Menu, Rewards & Settings**: Publicly readable so unauthenticated guests can browse immediately; writable ONLY by a verified admin (`email_verified == true` and admin email or `admins/{uid}` document).
2. **Order Creation & PII Isolation**: Guests can create orders with `status == 'Pending'`, `paid == false`, valid 10-digit mobile number, non-empty bounded `items` list (`<= 50`), and server-enforced timestamps (`request.time`). Orders contain customer PII (`customerName`, `customerPhone`, `address`), so `list` queries are strictly forbidden to non-admins. Single-document `get` is permitted only with an unguessable tracking ID (`orderId.size() >= 20`) or by an admin.
3. **Order Lifecycle & Updates**: Only verified admins can update order status (`Pending` -> `Ready` -> `Completed` / `Cancelled`), mark orders `paid`, or delete orders.
4. **Reviews**: Publicly readable; guests may create validated reviews (`rating` 1–5, bounded strings, server timestamp). Only admins may update or delete reviews.

## 2. Dirty Dozen Attack Payloads (Must All Return `PERMISSION_DENIED`)
1. **Shadow Field on Order Create**: `{ ..., isAdmin: true }` -> Blocked by `keys().hasOnly(...)`.
2. **Pre-Paid Spoof on Order Create**: `{ ..., status: 'Pending', paid: true }` -> Blocked by `data.paid == false`.
3. **Completed Status Spoof on Order Create**: `{ ..., status: 'Completed', paid: false }` -> Blocked by `data.status == 'Pending'`.
4. **Invalid Phone Format**: `{ ..., customerPhone: '12345' }` -> Blocked by `matches('^[0-9]{10}$')`.
5. **Client-Forged Timestamp on Order Create**: `{ ..., createdAt: '2020-01-01T00:00:00Z' }` -> Blocked by `createdAt == request.time`.
6. **Non-Admin List Scraping of Orders**: `getDocs(collection(db, 'orders'))` as guest or unverified user -> Blocked by `allow list: if isAdmin();`.
7. **Short ID Guessing on Order Get**: `getDoc(doc(db, 'orders', '1001'))` as guest -> Blocked by `orderId.size() >= 20`.
8. **Guest Order Status Escalation**: `updateDoc(doc(db, 'orders', token), { status: 'Completed' })` as guest -> Blocked by `allow update: if isAdmin() ...`.
9. **Menu Price Tampering by Guest**: `updateDoc(doc(db, 'menu_items', 'pizza_cheese'), { price: 1 })` as guest -> Blocked by `allow write: if isAdmin()`.
10. **Unverified Admin Email Spoof**: Signed-in user with `email_verified == false` claiming admin email -> Blocked by `request.auth.token.email_verified == true`.
11. **1MB String Denial-of-Wallet on Review**: `{ name: 'A'.repeat(5000), ... }` -> Blocked by `data.name.size() <= 80`.
12. **Out-of-Range Review Rating**: `{ ..., rating: 99 }` -> Blocked by `data.rating >= 1 && data.rating <= 5`.
