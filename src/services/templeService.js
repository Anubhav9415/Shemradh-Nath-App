import {
  doc,
  collection,
  onSnapshot,
  setDoc,
  addDoc,
  deleteDoc,
  updateDoc,
  getDocs,
  serverTimestamp,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, isFirebaseConfigured } from '../config/firebase';
import {
  DEFAULT_TIMINGS,
  DEFAULT_RITUALS,
  DEFAULT_EVENTS,
  SHIV_TEMPLE_PRESETS,
} from '../data/shivTempleSchedules';

const CACHE_KEYS = {
  status: 'shemradh_nath_status_cache',
  timings: 'shemradh_nath_timings_cache',
  rituals: 'shemradh_nath_rituals_cache',
  info: 'shemradh_nath_info_cache',
  darshan: 'shemradh_nath_darshan_cache',
  announcements: 'shemradh_nath_announcements_cache',
  events: 'shemradh_nath_events_cache',
  enquiries: 'shemradh_nath_enquiries_cache',
  logs: 'shemradh_nath_logs_cache',
};

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Daily'];

function readCache(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeCache(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

export function formatIST(dateInput) {
  if (!dateInput) return 'Not yet synced';
  try {
    const date = dateInput?.toDate ? dateInput.toDate() : new Date(dateInput);
    if (Number.isNaN(date.getTime())) return 'Not yet synced';
    return (
      new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date) + ' IST'
    );
  } catch {
    return 'Not yet synced';
  }
}

export function formatFirestoreError(err) {
  const code = err?.code || '';
  if (code === 'permission-denied') {
    return 'Permission denied by Firestore rules. Ensure your signed-in account has role "admin" in users/{uid} and your rules are deployed.';
  }
  if (code === 'unavailable') {
    return 'Firestore is currently unreachable. Check your internet connection or Firebase project status.';
  }
  return err?.message || 'Operation failed. Please check Firebase configuration.';
}

async function logAdminActivity(action, details, actorUid = 'admin') {
  if (!isFirebaseConfigured || !db) return;
  try {
    await addDoc(collection(db, 'admin_activity_logs'), {
      action,
      details,
      actorUid,
      timestamp: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Admin audit log skipped:', err?.message);
  }
}

// ---------- Subscriptions ----------

export function subscribeTempleStatus(onUpdate, onError) {
  const cached = readCache(CACHE_KEYS.status, null);
  if (cached) onUpdate(cached);

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  return onSnapshot(
    doc(db, 'temple_status', 'current'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        writeCache(CACHE_KEYS.status, {
          ...data,
          updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate().toISOString() : new Date().toISOString(),
        });
        onUpdate(data);
      }
    },
    (err) => {
      console.warn('temple_status listener error:', err?.message);
      onError?.(err);
    }
  );
}

export function subscribeTempleTimings(onUpdate, onError) {
  const cached = readCache(CACHE_KEYS.timings, []);
  onUpdate(cached.length ? cached : DEFAULT_TIMINGS);

  if (!isFirebaseConfigured || !db) return () => {};

  return onSnapshot(
    collection(db, 'temple_timings'),
    (snap) => {
      if (snap.empty) {
        onUpdate(DEFAULT_TIMINGS);
        return;
      }
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const ia = DAY_ORDER.indexOf(a.dayOfWeek);
          const ib = DAY_ORDER.indexOf(b.dayOfWeek);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
      writeCache(CACHE_KEYS.timings, rows);
      onUpdate(rows);
    },
    (err) => {
      console.warn('temple_timings listener error:', err?.message);
      onError?.(err);
    }
  );
}

export function subscribeRituals(onUpdate, onError) {
  const cached = readCache(CACHE_KEYS.rituals, []);
  onUpdate(cached.length ? cached : DEFAULT_RITUALS);

  if (!isFirebaseConfigured || !db) return () => {};

  const q = query(collection(db, 'rituals'), orderBy('startTime', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) {
        onUpdate(DEFAULT_RITUALS);
        return;
      }
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      writeCache(CACHE_KEYS.rituals, rows);
      onUpdate(rows);
    },
    (err) => {
      console.warn('rituals listener error:', err?.message);
      onError?.(err);
    }
  );
}

export function subscribeTempleInfo(onUpdate, onError) {
  const cached = readCache(CACHE_KEYS.info, null);
  if (cached) onUpdate(cached);

  if (!isFirebaseConfigured || !db) return () => {};

  return onSnapshot(
    doc(db, 'temple_info', 'main'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        writeCache(CACHE_KEYS.info, data);
        onUpdate(data);
      }
    },
    (err) => {
      console.warn('temple_info listener error:', err?.message);
      onError?.(err);
    }
  );
}

export const DEFAULT_DARSHAN_CONFIG = {
  liveStreamTitle: 'Live Temple Darshan',
  liveStreamUrl: '',
  mediaItems: [
    {
      id: 'default-semradhnath-shivling',
      title: 'Baba Semradhnath Shivling Shringar Darshan',
      url: '/darshan/semradhnath-shivling.jpg',
      type: 'image',
    },
    {
      id: 'default-semradhnath-gate',
      title: 'Shri Baba Semradhnath Mahadev Temple Gate',
      url: '/darshan/semradhnath-gate.jpg',
      type: 'image',
    },
  ],
};

export function subscribeDarshanConfig(onUpdate, onError) {
  const cached = readCache(CACHE_KEYS.darshan, null);
  onUpdate(cached?.mediaItems?.length || cached?.liveStreamUrl ? cached : DEFAULT_DARSHAN_CONFIG);

  if (!isFirebaseConfigured || !db) return () => {};

  return onSnapshot(
    doc(db, 'temple_info', 'darshan'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const merged = {
          ...DEFAULT_DARSHAN_CONFIG,
          ...data,
          mediaItems:
            Array.isArray(data.mediaItems) && data.mediaItems.length > 0
              ? data.mediaItems
              : DEFAULT_DARSHAN_CONFIG.mediaItems,
        };
        writeCache(CACHE_KEYS.darshan, merged);
        onUpdate(merged);
      } else {
        onUpdate(DEFAULT_DARSHAN_CONFIG);
      }
    },
    (err) => {
      console.warn('darshan listener error:', err?.message);
      onError?.(err);
    }
  );
}

export function subscribeAnnouncements(onUpdate, onError) {
  const cached = readCache(CACHE_KEYS.announcements, []);
  if (cached.length) onUpdate(cached);

  if (!isFirebaseConfigured || !db) return () => {};

  const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      writeCache(CACHE_KEYS.announcements, rows);
      onUpdate(rows);
    },
    (err) => {
      console.warn('announcements listener error:', err?.message);
      onError?.(err);
    }
  );
}

export function subscribeEvents(onUpdate, onError) {
  const cached = readCache(CACHE_KEYS.events, []);
  onUpdate(cached.length ? cached : DEFAULT_EVENTS);

  if (!isFirebaseConfigured || !db) return () => {};

  return onSnapshot(
    collection(db, 'events'),
    (snap) => {
      if (snap.empty) {
        onUpdate(DEFAULT_EVENTS);
        return;
      }
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
      writeCache(CACHE_KEYS.events, rows);
      onUpdate(rows);
    },
    (err) => {
      console.warn('events listener error:', err?.message);
      onError?.(err);
    }
  );
}

export function subscribePriestEnquiries(onUpdate, onError) {
  if (!isFirebaseConfigured || !db) {
    onUpdate(readCache(CACHE_KEYS.enquiries, []));
    return () => {};
  }

  const q = query(collection(db, 'priest_enquiries'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onUpdate(rows);
    },
    (err) => {
      console.warn('priest_enquiries listener error:', err?.message);
      onError?.(err);
    }
  );
}

export function subscribeAdminLogs(onUpdate, onError) {
  if (!isFirebaseConfigured || !db) {
    onUpdate(readCache(CACHE_KEYS.logs, []));
    return () => {};
  }

  const q = query(collection(db, 'admin_activity_logs'), orderBy('timestamp', 'desc'), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      onUpdate(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      console.warn('admin_activity_logs listener error:', err?.message);
      onError?.(err);
    }
  );
}

// ---------- Mutations (Cloud + Instant Local Cache) ----------

async function runCloudWrite(fn) {
  if (!isFirebaseConfigured || !db) {
    return { syncedToCloud: false, cloudError: null };
  }
  try {
    const cloudResult = await fn();
    return { syncedToCloud: true, cloudError: null, cloudResult };
  } catch (err) {
    console.warn('Cloud write fallback to local cache:', err?.message);
    return { syncedToCloud: false, cloudError: formatFirestoreError(err) };
  }
}

export async function publishTempleStatus(payload, adminUid = 'admin') {
  const localRecord = {
    ...payload,
    updatedBy: adminUid,
    updatedAt: new Date().toISOString(),
  };
  writeCache(CACHE_KEYS.status, localRecord);

  const cloud = await runCloudWrite(async () => {
    await setDoc(
      doc(db, 'temple_status', 'current'),
      { ...payload, updatedBy: adminUid, updatedAt: serverTimestamp() },
      { merge: true }
    );
    await logAdminActivity('UPDATE_TEMPLE_STATUS', `Status set to ${payload.status}`, adminUid);
  });

  return { ...localRecord, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function saveTempleTiming(payload, adminUid = 'admin') {
  const docId = payload.id || payload.dayOfWeek.toLowerCase().replace(/\s+/g, '_');
  const localRecord = {
    id: docId,
    dayOfWeek: payload.dayOfWeek,
    openingTime: payload.openingTime,
    closingTime: payload.closingTime,
    note: payload.note || '',
    updatedBy: adminUid,
    updatedAt: new Date().toISOString(),
  };
  const current = readCache(CACHE_KEYS.timings, DEFAULT_TIMINGS).filter((t) => t.id !== docId);
  const nextList = [...current, localRecord].sort((a, b) => {
    const ia = DAY_ORDER.indexOf(a.dayOfWeek);
    const ib = DAY_ORDER.indexOf(b.dayOfWeek);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  writeCache(CACHE_KEYS.timings, nextList);

  const cloud = await runCloudWrite(async () => {
    await setDoc(
      doc(db, 'temple_timings', docId),
      {
        dayOfWeek: payload.dayOfWeek,
        openingTime: payload.openingTime,
        closingTime: payload.closingTime,
        note: payload.note || '',
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await logAdminActivity('UPSERT_TIMING', `${payload.dayOfWeek}: ${payload.openingTime}-${payload.closingTime}`, adminUid);
  });

  return { ...localRecord, list: nextList, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function deleteTempleTiming(id, adminUid = 'admin') {
  const nextList = readCache(CACHE_KEYS.timings, DEFAULT_TIMINGS).filter((t) => t.id !== id);
  writeCache(CACHE_KEYS.timings, nextList);

  const cloud = await runCloudWrite(async () => {
    await deleteDoc(doc(db, 'temple_timings', id));
    await logAdminActivity('DELETE_TIMING', `Deleted timing ${id}`, adminUid);
  });

  return { list: nextList, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function addRitual(payload, adminUid = 'admin') {
  const localItem = {
    id: 'ritual-' + Date.now(),
    ritualName: payload.ritualName,
    startTime: payload.startTime,
    description: payload.description || '',
    dayOfWeek: payload.dayOfWeek || 'Daily',
    updatedBy: adminUid,
    updatedAt: new Date().toISOString(),
  };
  const nextList = [...readCache(CACHE_KEYS.rituals, DEFAULT_RITUALS), localItem];
  writeCache(CACHE_KEYS.rituals, nextList);

  const cloud = await runCloudWrite(async () => {
    const ref = await addDoc(collection(db, 'rituals'), {
      ritualName: payload.ritualName,
      startTime: payload.startTime,
      description: payload.description || '',
      dayOfWeek: payload.dayOfWeek || 'Daily',
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity('ADD_RITUAL', `Added ritual ${payload.ritualName} at ${payload.startTime}`, adminUid);
    return ref.id;
  });

  return { ...localItem, list: nextList, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function deleteRitual(id, adminUid = 'admin') {
  const nextList = readCache(CACHE_KEYS.rituals, DEFAULT_RITUALS).filter((r) => r.id !== id);
  writeCache(CACHE_KEYS.rituals, nextList);

  const cloud = await runCloudWrite(async () => {
    await deleteDoc(doc(db, 'rituals', id));
    await logAdminActivity('DELETE_RITUAL', `Deleted ritual ${id}`, adminUid);
  });

  return { list: nextList, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function applyShivTemplePreset(presetKey, adminUid = 'admin') {
  const preset = SHIV_TEMPLE_PRESETS[presetKey];
  if (!preset) throw new Error('Unknown temple schedule preset.');

  writeCache(CACHE_KEYS.timings, preset.timings);
  writeCache(CACHE_KEYS.rituals, preset.rituals);

  const cloud = await runCloudWrite(async () => {
    const existingTimings = await getDocs(collection(db, 'temple_timings'));
    await Promise.all(existingTimings.docs.map((d) => deleteDoc(d.ref)));

    const existingRituals = await getDocs(collection(db, 'rituals'));
    await Promise.all(existingRituals.docs.map((d) => deleteDoc(d.ref)));

    await Promise.all(
      preset.timings.map((t) =>
        setDoc(doc(db, 'temple_timings', t.id), {
          dayOfWeek: t.dayOfWeek,
          openingTime: t.openingTime,
          closingTime: t.closingTime,
          note: t.note || '',
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        })
      )
    );

    await Promise.all(
      preset.rituals.map((r) =>
        setDoc(doc(db, 'rituals', r.id), {
          ritualName: r.ritualName,
          startTime: r.startTime,
          dayOfWeek: r.dayOfWeek || 'Daily',
          description: r.description || '',
          updatedBy: adminUid,
          updatedAt: serverTimestamp(),
        })
      )
    );

    await logAdminActivity('APPLY_TEMPLE_PRESET', `Applied ${preset.name} schedule`, adminUid);
  });

  return { ...preset, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function saveTempleInfo(payload, adminUid = 'admin') {
  const localRecord = {
    templeName: payload.templeName || 'Shemradh Nath Temple',
    address: payload.address || '',
    mapsUrl: payload.mapsUrl || '',
    history: payload.history || '',
    guidelines: payload.guidelines || '',
    priestName: payload.priestName || '',
    priestPhone: payload.priestPhone || '',
    priestWhatsapp: payload.priestWhatsapp || '',
    updatedBy: adminUid,
    updatedAt: new Date().toISOString(),
  };
  writeCache(CACHE_KEYS.info, localRecord);

  const cloud = await runCloudWrite(async () => {
    await setDoc(
      doc(db, 'temple_info', 'main'),
      { ...localRecord, updatedAt: serverTimestamp() },
      { merge: true }
    );
    await logAdminActivity('UPDATE_TEMPLE_INFO', 'Updated official temple info & priest contact', adminUid);
  });

  return { ...localRecord, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function saveDarshanConfig(payload, adminUid = 'admin') {
  const localRecord = {
    liveStreamUrl: payload.liveStreamUrl || '',
    liveStreamTitle: payload.liveStreamTitle || 'Live Temple Darshan',
    mediaItems: Array.isArray(payload.mediaItems) ? payload.mediaItems : [],
    updatedBy: adminUid,
    updatedAt: new Date().toISOString(),
  };
  writeCache(CACHE_KEYS.darshan, localRecord);

  const cloud = await runCloudWrite(async () => {
    await setDoc(
      doc(db, 'temple_info', 'darshan'),
      { ...localRecord, updatedAt: serverTimestamp() },
      { merge: true }
    );
    await logAdminActivity('UPDATE_DARSHAN', `Updated darshan config (${localRecord.mediaItems.length} media items)`, adminUid);
  });

  return { ...localRecord, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function uploadDarshanMedia(file) {
  if (!isFirebaseConfigured || !storage) {
    throw new Error('Firebase Storage is not configured.');
  }
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const fileRef = storageRef(storage, `temple_media/${safeName}`);
  await uploadBytes(fileRef, file);
  return await getDownloadURL(fileRef);
}

export async function addAnnouncement(payload, adminUid = 'admin') {
  const localItem = {
    id: 'ann-' + Date.now(),
    title: payload.title,
    body: payload.body,
    priority: payload.priority || 'normal',
    createdBy: adminUid,
    createdAt: new Date().toISOString(),
  };
  const nextList = [localItem, ...readCache(CACHE_KEYS.announcements, [])];
  writeCache(CACHE_KEYS.announcements, nextList);

  const cloud = await runCloudWrite(async () => {
    await addDoc(collection(db, 'announcements'), {
      title: payload.title,
      body: payload.body,
      priority: payload.priority || 'normal',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    });
    await logAdminActivity('ADD_ANNOUNCEMENT', `Published: ${payload.title}`, adminUid);
  });

  return { ...localItem, list: nextList, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function deleteAnnouncement(id, adminUid = 'admin') {
  const nextList = readCache(CACHE_KEYS.announcements, []).filter((a) => a.id !== id);
  writeCache(CACHE_KEYS.announcements, nextList);

  const cloud = await runCloudWrite(async () => {
    await deleteDoc(doc(db, 'announcements', id));
    await logAdminActivity('DELETE_ANNOUNCEMENT', `Deleted announcement ${id}`, adminUid);
  });

  return { list: nextList, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function addEvent(payload, adminUid = 'admin') {
  const localItem = {
    id: 'evt-' + Date.now(),
    title: payload.title,
    category: payload.category || 'festival',
    date: payload.date || '',
    description: payload.description || '',
    sevaContribution: payload.sevaContribution || '',
    createdBy: adminUid,
    createdAt: new Date().toISOString(),
  };
  const nextList = [...readCache(CACHE_KEYS.events, DEFAULT_EVENTS), localItem];
  writeCache(CACHE_KEYS.events, nextList);

  const cloud = await runCloudWrite(async () => {
    await addDoc(collection(db, 'events'), {
      title: payload.title,
      category: payload.category || 'festival',
      date: payload.date || '',
      description: payload.description || '',
      sevaContribution: payload.sevaContribution || '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    });
    await logAdminActivity('ADD_EVENT', `Added ${localItem.category}: ${payload.title}`, adminUid);
  });

  return { ...localItem, list: nextList, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function deleteEvent(id, adminUid = 'admin') {
  const nextList = readCache(CACHE_KEYS.events, DEFAULT_EVENTS).filter((e) => e.id !== id);
  writeCache(CACHE_KEYS.events, nextList);

  const cloud = await runCloudWrite(async () => {
    await deleteDoc(doc(db, 'events', id));
    await logAdminActivity('DELETE_EVENT', `Deleted event ${id}`, adminUid);
  });

  return { list: nextList, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function applyDefaultEventsPreset(adminUid = 'admin') {
  writeCache(CACHE_KEYS.events, DEFAULT_EVENTS);

  const cloud = await runCloudWrite(async () => {
    await Promise.all(
      DEFAULT_EVENTS.map((ev) =>
        setDoc(doc(db, 'events', ev.id), {
          title: ev.title,
          category: ev.category,
          date: ev.date || '',
          description: ev.description || '',
          sevaContribution: ev.sevaContribution || '',
          createdBy: adminUid,
          createdAt: serverTimestamp(),
        })
      )
    );
    await logAdminActivity('APPLY_EVENTS_PRESET', 'Synced upcoming Shiva festivals & Puja/Seva', adminUid);
  });

  return { list: DEFAULT_EVENTS, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function submitPriestEnquiry(payload) {
  const localItem = {
    id: 'enq-' + Date.now(),
    uid: payload.uid || 'guest',
    name: payload.name,
    phone: payload.phone || '',
    topic: payload.topic || 'General Enquiry',
    message: payload.message,
    status: 'pending',
    reply: '',
    createdAt: new Date().toISOString(),
  };
  writeCache(CACHE_KEYS.enquiries, [localItem, ...readCache(CACHE_KEYS.enquiries, [])]);

  const cloud = await runCloudWrite(async () => {
    await addDoc(collection(db, 'priest_enquiries'), {
      uid: payload.uid || 'guest',
      name: payload.name,
      phone: payload.phone || '',
      topic: payload.topic || 'General Enquiry',
      message: payload.message,
      status: 'pending',
      reply: '',
      createdAt: serverTimestamp(),
    });
  });

  return { ...localItem, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}

export async function resolvePriestEnquiry(id, reply, status = 'resolved', adminUid = 'admin') {
  const list = readCache(CACHE_KEYS.enquiries, []).map((item) =>
    item.id === id ? { ...item, status, reply } : item
  );
  writeCache(CACHE_KEYS.enquiries, list);

  const cloud = await runCloudWrite(async () => {
    await updateDoc(doc(db, 'priest_enquiries', id), {
      status,
      reply,
      resolvedBy: adminUid,
      resolvedAt: serverTimestamp(),
    });
    await logAdminActivity('RESOLVE_ENQUIRY', `Marked enquiry ${id} as ${status}`, adminUid);
  });

  return { list, _syncedToCloud: cloud.syncedToCloud, _cloudError: cloud.cloudError };
}
