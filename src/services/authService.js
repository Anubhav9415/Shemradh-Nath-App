import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../config/firebase';

export function formatAuthError(err) {
  const code = err?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters long.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This domain is not authorized in Firebase Authentication settings.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in method is not enabled in Firebase Authentication Console yet.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

export function subscribeAuthState(onUser) {
  if (!isFirebaseConfigured || !auth) {
    return () => {};
  }
  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      onUser(null);
      return;
    }
    try {
      const ref = doc(db, 'users', fbUser.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        onUser({ uid: fbUser.uid, ...snap.data() });
      } else {
        onUser({
          uid: fbUser.uid,
          fullName: fbUser.displayName || 'Devotee',
          email: fbUser.email || '',
          phoneNumber: '',
          profileImage: fbUser.photoURL || '',
          preferredLanguage: 'en',
          role: 'devotee',
          isActive: true,
        });
      }
    } catch {
      onUser({
        uid: fbUser.uid,
        fullName: fbUser.displayName || 'Devotee',
        email: fbUser.email || '',
        role: 'devotee',
      });
    }
  });
}

export async function registerWithEmail({ fullName, email, password, preferredLanguage = 'en' }) {
  if (!isFirebaseConfigured || !auth) {
    return {
      uid: 'demo-user-' + Date.now(),
      fullName,
      email,
      phoneNumber: '',
      preferredLanguage,
      role: 'devotee',
      isActive: true,
    };
  }

  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const profile = {
    uid: cred.user.uid,
    fullName,
    email,
    phoneNumber: '',
    profileImage: '',
    preferredLanguage,
    role: 'devotee', // Enforced server-side by Firestore rules
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', cred.user.uid), profile);
  } catch (err) {
    console.warn('Could not persist user profile to Firestore:', err);
  }
  return profile;
}

export async function loginWithEmail(email, password) {
  if (!isFirebaseConfigured || !auth) {
    return {
      uid: 'demo-user-1',
      fullName: 'Devotee',
      email,
      phoneNumber: '',
      preferredLanguage: 'en',
      role: 'devotee',
      isActive: true,
    };
  }

  const cred = await signInWithEmailAndPassword(auth, email, password);
  try {
    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    if (snap.exists()) {
      return { uid: cred.user.uid, ...snap.data() };
    }
    const fallbackProfile = {
      uid: cred.user.uid,
      fullName: cred.user.displayName || 'Devotee',
      email: cred.user.email || email,
      phoneNumber: '',
      profileImage: cred.user.photoURL || '',
      preferredLanguage: 'en',
      role: 'devotee',
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), fallbackProfile);
    return fallbackProfile;
  } catch {
    return { uid: cred.user.uid, fullName: cred.user.displayName || 'Devotee', email, role: 'devotee' };
  }
}

export async function loginWithGoogle() {
  if (!isFirebaseConfigured || !auth) {
    return {
      uid: 'demo-google-user',
      fullName: 'Google Devotee',
      email: 'devotee@example.com',
      phoneNumber: '',
      preferredLanguage: 'en',
      role: 'devotee',
      isActive: true,
    };
  }

  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  const ref = doc(db, 'users', cred.user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const profile = {
        uid: cred.user.uid,
        fullName: cred.user.displayName || 'Devotee',
        email: cred.user.email || '',
        phoneNumber: '',
        profileImage: cred.user.photoURL || '',
        preferredLanguage: 'en',
        role: 'devotee',
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, profile);
      return profile;
    }
    return { uid: cred.user.uid, ...snap.data() };
  } catch {
    return {
      uid: cred.user.uid,
      fullName: cred.user.displayName || 'Devotee',
      email: cred.user.email || '',
      profileImage: cred.user.photoURL || '',
      role: 'devotee',
    };
  }
}

export async function updateUserProfile(uid, updates) {
  if (!isFirebaseConfigured || !db || !uid || String(uid).startsWith('demo-')) {
    return updates;
  }
  const safeUpdates = {
    fullName: updates.fullName ?? '',
    phoneNumber: updates.phoneNumber ?? '',
    preferredLanguage: updates.preferredLanguage ?? 'en',
    updatedAt: serverTimestamp(),
  };
  await updateDoc(doc(db, 'users', uid), safeUpdates);
  return safeUpdates;
}

export async function resetPassword(email) {
  if (!isFirebaseConfigured || !auth) return true;
  await sendPasswordResetEmail(auth, email);
  return true;
}

export async function logoutUser() {
  if (!isFirebaseConfigured || !auth) return;
  await signOut(auth);
}
