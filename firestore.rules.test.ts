// Security test specifications verifying the Dirty Dozen payloads against firestore.rules.
export const dirtyDozenCases = [
  { id: 1, name: 'Role Escalation on user create', path: '/users/u1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Shadow field injection on user create', path: '/users/u1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Wallet balance forgery on user update', path: '/users/u1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Cross-user PII read', path: '/users/u2/private/info', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Unverified admin email spoof', path: '/admins/u1', op: 'get', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Oversized booking ID poisoning', path: '/bookings/' + 'a'.repeat(160), op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Orphan booking without valid professionalId', path: '/bookings/b1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Booking with spoofed professionalOwnerId', path: '/bookings/b1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Update to completed booking', path: '/bookings/b1', op: 'update', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Booking created directly as completed', path: '/bookings/b2', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Backdated createdAt on trust agreement', path: '/trustAgreements/t1', op: 'create', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Non-admin delete on transaction ledger', path: '/transactions/tx1', op: 'delete', expected: 'PERMISSION_DENIED' },
];
