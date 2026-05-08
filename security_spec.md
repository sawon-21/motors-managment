# Security Specification

## Data Invariants
1. Users: Only Admins can modify other users' roles or data. A user document can only be created with role 'customer' unless created by an admin.
2. Customers: Only admins can manage customers. Customers can read their own profile if linked.
3. Sales: Only admins can manage sales. Customers can read sales where they are the assigned customer.
4. Installments: Only admins can manage installments. Customers can read their own.
5. Payments: Only admins can register payments. Customers can read their own.
6. Notifications: Only admins can manage and read notifications.
7. Settings: Only admins can manage and read settings.

## Role Logic
- Admin: Has a document in `/users/$(request.auth.uid)` with `role: 'admin'`. Only the initial admin (based on email) is bootstrapped.
- Customer: Has a document in `/users/$(request.auth.uid)` with `role: 'customer'`.

We will bootstrap admin by specifically checking the environment or initial user, but typically the first user could be checked by `request.auth.token.email == 'admin@example.com'` (or similar), or we enforce that admins can only be created from the Firebase console, EXCEPT if the collection is empty.
Actually, standard convention: verify if `isAdmin()` is true. Admin is true if `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "admin"`.
To allow the first admin, we can allow creating an admin if there are NO existing users in the system? Better: we use a hardcoded email check or a specific array of admin emails? Usually Firebase UI setup doesn't give us a hardcoded email, we can't do that. So any user can be admin if we manage it from the console. However, this is an app builder.
Let's allow `isAdmin()` if `request.auth.token.email == "binancebuyandsell07@gmail.com"` as a fallback to bootstrap.

## The "Dirty Dozen" Payloads (Conceptual)
1. Shadow Field Update: User tries to add `role: admin` to their profile.
2. ID Poisoning: User tries to pass a 500kb string as Document ID to DOS.
3. Payment Spoofing: Customer trying to create a payment document.
4. Over-payment: Paying more than due amount.
5. Type modification: Setting amount to a string.
6. Orphan Sale: Sale with no customer.
7. Missing Keys: Creating Sale without `totalSellingPrice`.
8. State Loophole: Editing a completed installment's amount.
9. Email Spoof Attack: Providing another's email without verified token.
10. Blanket PII Read: Customer reading all customer records.
11. Unauthorized Settings Edit: Customer changing business name.
12. Implicit Type Fallback: Changing phone number to boolean.

## Test Runner
We will skip the Typescript execution here but generate robust rules covering all these.
