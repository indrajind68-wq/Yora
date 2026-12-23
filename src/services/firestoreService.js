import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

const MAX_ITEMS = 50;

const sanitizeText = (value, maxLen) => (value || '').toString().trim().slice(0, maxLen);

const makeDocId = (prefix) => {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${random}`;
};

export async function listAvailableProfessionals() {
  const path = 'professionals';
  try {
    const q = query(
      collection(db, path),
      where('available', '==', true),
      limit(MAX_ITEMS),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ _id: d.id, id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listUserBookings(uid) {
  if (!uid || !auth.currentUser) return [];
  const path = 'bookings';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(MAX_ITEMS));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ _id: d.id, id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listProfessionalBookings(ownerUid) {
  if (!ownerUid || !auth.currentUser) return [];
  const path = 'bookings';
  try {
    const q = query(
      collection(db, path),
      where('professionalOwnerId', '==', ownerUid),
      limit(MAX_ITEMS),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ _id: d.id, id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listUserTrustAgreements(uid) {
  if (!uid || !auth.currentUser) return [];
  const path = 'trustAgreements';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(MAX_ITEMS));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ _id: d.id, id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTrustAgreement({ title, clientName, totalAmount, description }) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first');
  const id = makeDocId('agr');
  const path = `trustAgreements/${id}`;
  try {
    const payload = {
      ownerId: uid,
      title: sanitizeText(title, 160),
      clientName: sanitizeText(clientName, 120),
      totalAmount: Math.max(0, Math.min(Number(totalAmount) || 0, 100000000)),
      status: 'draft',
      ...(description ? { description: sanitizeText(description, 1500) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'trustAgreements', id), payload);
    return { _id: id, id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserRecoveryCases(uid) {
  if (!uid || !auth.currentUser) return [];
  const path = 'recoveryCases';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(MAX_ITEMS));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ _id: d.id, id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createRecoveryCase({ clientName, invoiceNumber, amount, dueDate, notes }) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Please sign in first');
  const id = makeDocId('rec');
  const path = `recoveryCases/${id}`;
  try {
    const payload = {
      ownerId: uid,
      clientName: sanitizeText(clientName, 120),
      invoiceNumber: sanitizeText(invoiceNumber, 64),
      amount: Math.max(0, Math.min(Number(amount) || 0, 100000000)),
      dueDate: sanitizeText(dueDate, 32),
      status: 'open',
      ...(notes ? { notes: sanitizeText(notes, 1000) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'recoveryCases', id), payload);
    return { _id: id, id, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTrustAgreement(agreementId, updates) {
  if (!auth.currentUser) throw new Error('Please sign in first');
  const path = `trustAgreements/${agreementId}`;
  try {
    const allowed = {};
    if (updates.title !== undefined) allowed.title = sanitizeText(updates.title, 160);
    if (updates.clientName !== undefined) allowed.clientName = sanitizeText(updates.clientName, 120);
    if (updates.totalAmount !== undefined) {
      allowed.totalAmount = Math.max(0, Math.min(Number(updates.totalAmount) || 0, 100000000));
    }
    if (updates.status !== undefined) allowed.status = updates.status;
    if (updates.description !== undefined) {
      allowed.description = sanitizeText(updates.description, 1500);
    }
    await updateDoc(doc(db, 'trustAgreements', agreementId), {
      ...allowed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTrustAgreement(agreementId) {
  if (!auth.currentUser) throw new Error('Please sign in first');
  const path = `trustAgreements/${agreementId}`;
  try {
    const { deleteDoc } = await import('firebase/firestore');
    await deleteDoc(doc(db, 'trustAgreements', agreementId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateRecoveryCaseStatus(caseId, status) {
  if (!auth.currentUser) throw new Error('Please sign in first');
  const path = `recoveryCases/${caseId}`;
  try {
    await updateDoc(doc(db, 'recoveryCases', caseId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listUserTransactions(uid) {
  if (!uid || !auth.currentUser) return [];
  const path = 'transactions';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(MAX_ITEMS));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ _id: d.id, id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateBookingStatusFirestore(bookingId, status) {
  if (!auth.currentUser) throw new Error('Please sign in first');
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
