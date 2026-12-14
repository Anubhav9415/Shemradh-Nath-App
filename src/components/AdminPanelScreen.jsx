import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Radio,
  Clock,
  Info,
  Bell,
  Eye,
  Database,
  Trash2,
  Plus,
  Upload,
  CheckCircle2,
  AlertCircle,
  Lock,
  Copy,
  ExternalLink,
} from 'lucide-react';
import {
  publishTempleStatus,
  saveTempleTiming,
  deleteTempleTiming,
  addRitual,
  deleteRitual,
  saveTempleInfo,
  saveDarshanConfig,
  uploadDarshanMedia,
  addAnnouncement,
  deleteAnnouncement,
  addEvent,
  deleteEvent,
  resolvePriestEnquiry,
  applyShivTemplePreset,
  applyDefaultEventsPreset,
  subscribeAdminLogs,
  subscribePriestEnquiries,
  formatIST,
} from '../services/templeService';
import { isFirebaseConfigured } from '../config/firebase';
import {
  IMAGEKIT_URL_ENDPOINT,
  isImageKitUploadConfigured,
  resolveImageKitUrl,
  uploadToImageKit,
} from '../config/imagekit';

const TABS = [
  { id: 'status', label: 'Live Status', icon: Radio },
  { id: 'timings', label: 'Timings', icon: Clock },
  { id: 'info', label: 'Temple Info', icon: Info },
  { id: 'updates', label: 'Updates', icon: Bell },
  { id: 'darshan', label: 'Darshan', icon: Eye },
  { id: 'firebase', label: 'Firebase & Logs', icon: Database },
];

const DAYS = ['Daily', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const STATUS_OPTIONS = [
  { value: 'open', label: 'OPEN', activeClass: 'bg-green-600 text-white border-green-600' },
  { value: 'closed', label: 'CLOSED', activeClass: 'bg-red-600 text-white border-red-600' },
  { value: 'temporarily_closed', label: 'TEMP CLOSED', activeClass: 'bg-amber-600 text-white border-amber-600' },
  { value: 'special_timings', label: 'SPECIAL TIMINGS', activeClass: 'bg-purple-600 text-white border-purple-600' },
];

const QUICK_MESSAGES = [
  'Temple is OPEN for Darshan (04:00 AM – 11:00 PM)',
  'Evening Sandhya Aarti at 07:00 PM IST',
  'Closed for Afternoon Shringar & Bhog',
  'Special Shravan / Somvar Darshan Timings Active',
];

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() { return request.auth != null; }
    function getUserRole() {
      return isSignedIn()
        ? get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role
        : null;
    }
    function isAdmin() { return getUserRole() in ['admin', 'super_admin']; }
    function isPriestOrAdmin() { return getUserRole() in ['priest', 'admin', 'super_admin']; }

    match /users/{userId} {
      allow read: if isSignedIn() && (request.auth.uid == userId || isAdmin());
      allow create: if isSignedIn() && request.auth.uid == userId && request.resource.data.role == 'devotee';
      allow update: if isSignedIn() && request.auth.uid == userId && request.resource.data.role == resource.data.role;
      allow update, delete: if isAdmin();
    }
    match /temple_info/{docId} { allow read: if true; allow write: if isAdmin(); }
    match /temple_status/{docId} { allow read: if true; allow write: if isAdmin(); }
    match /temple_timings/{docId} { allow read: if true; allow write: if isAdmin(); }
    match /rituals/{docId} { allow read: if true; allow write: if isPriestOrAdmin(); }
    match /announcements/{docId} { allow read: if true; allow write: if isAdmin(); }
    match /events/{docId} { allow read: if true; allow write: if isAdmin(); }
    match /priest_enquiries/{enquiryId} {
      allow read: if isPriestOrAdmin() || (isSignedIn() && resource.data.uid == request.auth.uid);
      allow create: if request.resource.data.name is string && request.resource.data.message is string;
      allow update, delete: if isPriestOrAdmin();
    }
    match /admin_activity_logs/{logId} {
      allow read, create: if isAdmin();
      allow update, delete: if false;
    }
  }
}`;

export default function AdminPanelScreen({
  initialTab = 'status',
  user,
  templeStatus,
  timings = [],
  rituals = [],
  templeInfo,
  darshanConfig,
  announcements = [],
  events = [],
  onBack,
  onStatusUpdated,
  onTimingsUpdated,
  onRitualsUpdated,
  onTempleInfoUpdated,
  onDarshanUpdated,
  onAnnouncementsUpdated,
  onEventsUpdated,
}) {
  const expectedPasscode = (import.meta.env.VITE_ADMIN_PASSCODE || '108108').trim();
  const isRoleAdmin = ['admin', 'super_admin', 'priest'].includes(user?.role);

  const [unlocked, setUnlocked] = useState(
    () => isRoleAdmin || sessionStorage.getItem('shemradh_admin_unlocked') === 'true'
  );
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');

  const [activeTab, setActiveTab] = useState(initialTab);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'warning' | 'error', text: string }

  // Tab 1: Live Status
  const [status, setStatus] = useState(templeStatus?.status || 'open');
  const [message, setMessage] = useState(
    templeStatus?.message || 'Temple is OPEN for Darshan (04:00 AM – 11:00 PM)'
  );
  const [reason, setReason] = useState(templeStatus?.reason || '');

  // Tab 2: Timings & Rituals
  const [dayOfWeek, setDayOfWeek] = useState('Daily');
  const [openingTime, setOpeningTime] = useState('04:00 AM');
  const [closingTime, setClosingTime] = useState('11:00 PM');
  const [timingNote, setTimingNote] = useState('');
  const [ritualName, setRitualName] = useState('');
  const [ritualTime, setRitualTime] = useState('07:00 PM');
  const [ritualDay, setRitualDay] = useState('Daily');
  const [ritualDesc, setRitualDesc] = useState('');

  // Tab 3: Temple Info
  const [infoForm, setInfoForm] = useState({
    templeName: templeInfo?.templeName || 'Shemradh Nath Temple',
    address: templeInfo?.address || '',
    mapsUrl: templeInfo?.mapsUrl || '',
    history: templeInfo?.history || '',
    guidelines: templeInfo?.guidelines || '',
    priestName: templeInfo?.priestName || '',
    priestPhone: templeInfo?.priestPhone || '',
    priestWhatsapp: templeInfo?.priestWhatsapp || '',
  });

  // Tab 4: Updates & Seva
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPriority, setAnnPriority] = useState('normal');
  const [evtTitle, setEvtTitle] = useState('');
  const [evtCategory, setEvtCategory] = useState('festival');
  const [evtDate, setEvtDate] = useState('');
  const [evtContribution, setEvtContribution] = useState('');
  const [evtDesc, setEvtDesc] = useState('');
  const [enquiries, setEnquiries] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});

  // Tab 5: Darshan
  const [liveStreamTitle, setLiveStreamTitle] = useState(
    darshanConfig?.liveStreamTitle || 'Live Temple Darshan'
  );
  const [liveStreamUrl, setLiveStreamUrl] = useState(darshanConfig?.liveStreamUrl || '');
  const [mediaItems, setMediaItems] = useState(darshanConfig?.mediaItems || []);
  const [newMediaTitle, setNewMediaTitle] = useState('');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaType, setNewMediaType] = useState('image');

  // Tab 6: Logs
  const [logs, setLogs] = useState([]);

  const actorUid = user?.uid || 'admin';

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (isRoleAdmin) setUnlocked(true);
  }, [isRoleAdmin]);

  useEffect(() => {
    if (templeStatus) {
      setStatus(templeStatus.status || 'open');
      setMessage(templeStatus.message || '');
      setReason(templeStatus.reason || '');
    }
  }, [templeStatus]);

  useEffect(() => {
    setInfoForm({
      templeName: templeInfo?.templeName || 'Shemradh Nath Temple',
      address: templeInfo?.address || '',
      mapsUrl: templeInfo?.mapsUrl || '',
      history: templeInfo?.history || '',
      guidelines: templeInfo?.guidelines || '',
      priestName: templeInfo?.priestName || '',
      priestPhone: templeInfo?.priestPhone || '',
      priestWhatsapp: templeInfo?.priestWhatsapp || '',
    });
  }, [templeInfo]);

  useEffect(() => {
    setLiveStreamTitle(darshanConfig?.liveStreamTitle || 'Live Temple Darshan');
    setLiveStreamUrl(darshanConfig?.liveStreamUrl || '');
    setMediaItems(darshanConfig?.mediaItems || []);
  }, [darshanConfig]);

  useEffect(() => {
    if (!unlocked) return undefined;
    if (activeTab === 'firebase') return subscribeAdminLogs(setLogs);
    if (activeTab === 'updates') return subscribePriestEnquiries(setEnquiries);
    return undefined;
  }, [activeTab, unlocked]);

  function handleUnlock(e) {
    e.preventDefault();
    if (passcodeInput.trim() === expectedPasscode) {
      sessionStorage.setItem('shemradh_admin_unlocked', 'true');
      setUnlocked(true);
      setPasscodeError('');
    } else {
      setPasscodeError('Incorrect Admin Passcode. Default passcode is 108108.');
    }
  }

  async function runAction(actionFn, successMsg) {
    setBusy(true);
    setFeedback(null);
    try {
      const result = await actionFn();
      if (result && result._syncedToCloud === false && result._cloudError) {
        setFeedback({
          type: 'warning',
          text: `${successMsg} Updated on this device immediately. Cloud sync note: ${result._cloudError}`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `${successMsg}${isFirebaseConfigured ? ' Synced with Firebase.' : ''}`,
        });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Action failed.' });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveStatus(e) {
    e.preventDefault();
    await runAction(async () => {
      const updated = await publishTempleStatus(
        {
          status,
          isOpen: status === 'open' || status === 'special_timings',
          message: message.trim(),
          reason: reason.trim(),
        },
        actorUid
      );
      onStatusUpdated?.(updated);
      return updated;
    }, 'Live temple opening status published!');
  }

  async function handleAddTiming(e) {
    e.preventDefault();
    await runAction(async () => {
      const res = await saveTempleTiming({ dayOfWeek, openingTime, closingTime, note: timingNote }, actorUid);
      if (res.list) onTimingsUpdated?.(res.list);
      setTimingNote('');
      return res;
    }, `Official timing saved for ${dayOfWeek}.`);
  }

  async function handleAddRitual(e) {
    e.preventDefault();
    if (!ritualName.trim()) return;
    await runAction(async () => {
      const res = await addRitual(
        { ritualName: ritualName.trim(), startTime: ritualTime, dayOfWeek: ritualDay, description: ritualDesc },
        actorUid
      );
      if (res.list) onRitualsUpdated?.(res.list);
      setRitualName('');
      setRitualDesc('');
      return res;
    }, 'Daily ritual / aarti added.');
  }

  async function handleSaveInfo(e) {
    e.preventDefault();
    await runAction(async () => {
      const res = await saveTempleInfo(infoForm, actorUid);
      onTempleInfoUpdated?.(res);
      return res;
    }, 'Official temple info & priest contact saved.');
  }

  async function handleAddAnnouncement(e) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    await runAction(async () => {
      const res = await addAnnouncement({ title: annTitle.trim(), body: annBody.trim(), priority: annPriority }, actorUid);
      if (res.list) onAnnouncementsUpdated?.(res.list);
      setAnnTitle('');
      setAnnBody('');
      return res;
    }, 'Announcement published.');
  }

  async function handleAddEvent(e) {
    e.preventDefault();
    if (!evtTitle.trim()) return;
    await runAction(async () => {
      const res = await addEvent(
        {
          title: evtTitle.trim(),
          category: evtCategory,
          date: evtDate,
          sevaContribution: evtContribution,
          description: evtDesc,
        },
        actorUid
      );
      if (res.list) onEventsUpdated?.(res.list);
      setEvtTitle('');
      setEvtDate('');
      setEvtContribution('');
      setEvtDesc('');
      return res;
    }, `${evtCategory === 'festival' ? 'Festival' : 'Puja & Seva'} saved.`);
  }

  async function handleAddMediaUrl(e) {
    e.preventDefault();
    const resolvedUrl = resolveImageKitUrl(newMediaUrl, { type: newMediaType });
    if (!resolvedUrl) return;
    const nextMedia = [
      ...mediaItems,
      {
        id: 'media-' + Date.now(),
        title: newMediaTitle.trim() || 'Temple Darshan',
        url: resolvedUrl,
        type: newMediaType,
      },
    ];
    await runAction(async () => {
      const res = await saveDarshanConfig({ liveStreamTitle, liveStreamUrl, mediaItems: nextMedia }, actorUid);
      setMediaItems(nextMedia);
      onDarshanUpdated?.(res);
      setNewMediaTitle('');
      setNewMediaUrl('');
      return res;
    }, 'Darshan media added.');
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    await runAction(async () => {
      const url = isImageKitUploadConfigured ? await uploadToImageKit(file) : await uploadDarshanMedia(file);
      const nextMedia = [
        ...mediaItems,
        {
          id: 'media-' + Date.now(),
          title: newMediaTitle.trim() || file.name,
          url,
          type: file.type.startsWith('video/') ? 'video' : 'image',
        },
      ];
      const res = await saveDarshanConfig({ liveStreamTitle, liveStreamUrl, mediaItems: nextMedia }, actorUid);
      setMediaItems(nextMedia);
      onDarshanUpdated?.(res);
      setNewMediaTitle('');
      return res;
    }, isImageKitUploadConfigured ? 'Uploaded to ImageKit.io and saved.' : 'Uploaded to Firebase Storage and saved.');
    e.target.value = '';
  }

  async function handleSaveStream(e) {
    e.preventDefault();
    await runAction(async () => {
      const res = await saveDarshanConfig({ liveStreamTitle, liveStreamUrl, mediaItems }, actorUid);
      onDarshanUpdated?.(res);
      return res;
    }, 'Darshan stream saved.');
  }

  async function handleRemoveMedia(id) {
    const nextMedia = mediaItems.filter((m) => m.id !== id);
    await runAction(async () => {
      const res = await saveDarshanConfig({ liveStreamTitle, liveStreamUrl, mediaItems: nextMedia }, actorUid);
      setMediaItems(nextMedia);
      onDarshanUpdated?.(res);
      return res;
    }, 'Media item removed.');
  }

  async function handleCopyRules() {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      setFeedback({ type: 'success', text: 'Firestore rules copied to clipboard!' });
    } catch {
      setFeedback({ type: 'error', text: 'Could not copy automatically — select the rules text below.' });
    }
  }

  if (!unlocked) {
    return (
      <div className="space-y-4 pb-24">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="touch-target p-2 rounded-xl bg-white dark:bg-gray-800 border border-gold/20"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-bold">Temple Administration Panel</h2>
        </div>

        <form
          onSubmit={handleUnlock}
          className="p-6 rounded-2xl bg-white dark:bg-gray-800 border border-gold/25 shadow-sm space-y-4"
        >
          <div className="w-12 h-12 rounded-2xl bg-saffron/15 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-saffron" />
          </div>
          <div className="text-center space-y-1">
            <h3 className="font-bold text-base">Admin Access Verification</h3>
            <p className="text-xs opacity-75">
              Enter your Temple Admin Passcode to publish Official Temple Timings and Live Opening Status.
            </p>
          </div>
          <input
            type="password"
            required
            placeholder="Enter Admin Passcode"
            value={passcodeInput}
            onChange={(e) => setPasscodeInput(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gold/30 bg-transparent text-sm text-center tracking-widest"
          />
          {passcodeError && <p className="text-xs text-red-600 text-center">{passcodeError}</p>}
          <button
            type="submit"
            className="touch-target w-full py-3 rounded-xl bg-saffron text-white font-semibold text-sm"
          >
            Unlock Admin Panel
          </button>
          <p className="text-[11px] opacity-65 text-center">
            Default passcode: <code>108108</code> (customize via <code>VITE_ADMIN_PASSCODE</code> in <code>.env</code>).
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            className="touch-target p-2 rounded-xl bg-white dark:bg-gray-800 border border-gold/20"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-5 h-5 text-saffron" /> Temple Admin Panel
            </h2>
            <p className="text-[11px] opacity-70">Manage Live Opening Status, Official Timings & Temple Data</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setFeedback(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition ${
                active
                  ? 'bg-saffron text-white border-saffron shadow-sm'
                  : 'bg-white dark:bg-gray-800 border-gold/25 opacity-85 hover:opacity-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
            feedback.type === 'success'
              ? 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-800'
              : feedback.type === 'warning'
              ? 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800'
              : 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* TAB 1: LIVE OPENING STATUS */}
      {activeTab === 'status' && (
        <form
          onSubmit={handleSaveStatus}
          className="p-5 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-4"
        >
          <div>
            <h3 className="font-bold text-sm mb-2">Live Opening Status</h3>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStatus(opt.value)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                    status === opt.value
                      ? opt.activeClass
                      : 'border-gold/30 hover:border-saffron opacity-80'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold block">Official Public Message</label>
            <input
              type="text"
              placeholder="e.g., Temple is OPEN for Darshan (04:00 AM – 11:00 PM)"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gold/30 bg-transparent text-xs"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {QUICK_MESSAGES.map((qm) => (
                <button
                  key={qm}
                  type="button"
                  onClick={() => setMessage(qm)}
                  className="px-2.5 py-1 rounded-full bg-ivory dark:bg-gray-900 border border-gold/25 text-[11px] hover:border-saffron"
                >
                  {qm}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold block">Reason / Special Note (optional)</label>
            <input
              type="text"
              placeholder="e.g., Bhog / Shringar break or Festival crowd arrangements"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gold/30 bg-transparent text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="touch-target w-full py-3 rounded-xl bg-saffron text-white font-semibold text-sm disabled:opacity-60"
          >
            {busy ? 'Publishing...' : 'Publish Live Status to Home Screen'}
          </button>
        </form>
      )}

      {/* TAB 2: OFFICIAL TEMPLE TIMINGS & DAILY AARTI */}
      {activeTab === 'timings' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2.5">
            <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">
              Quick Apply Official Shiva Temple Schedule
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'shemradhnath', label: 'Shemradhnath Temple' },
                { key: 'mahakaleshwar', label: 'Mahakal Ujjain' },
                { key: 'somnath', label: 'Somnath Temple' },
                { key: 'kashi', label: 'Kashi Vishwanath' },
                { key: 'omkareshwar', label: 'Omkareshwar' },
              ].map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    runAction(async () => {
                      const res = await applyShivTemplePreset(preset.key, actorUid);
                      onTimingsUpdated?.(res.timings);
                      onRitualsUpdated?.(res.rituals);
                      return res;
                    }, `Applied ${preset.label} official timings & aarti schedule.`)
                  }
                  className="px-3 py-2 rounded-xl border border-gold/30 hover:border-saffron text-xs font-semibold"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleAddTiming}
            className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-3"
          >
            <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Add / Update Day Timing</h3>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-900 text-xs"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="04:00 AM"
                value={openingTime}
                onChange={(e) => setOpeningTime(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
              <input
                type="text"
                required
                placeholder="11:00 PM"
                value={closingTime}
                onChange={(e) => setClosingTime(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="Optional note (e.g., Bhasma Aarti at 04:00 AM)"
              value={timingNote}
              onChange={(e) => setTimingNote(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-saffron text-white font-semibold text-xs flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Save Timing
            </button>
            {timings.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {timings.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-900 text-xs"
                  >
                    <span>
                      <strong>{item.dayOfWeek}</strong>: {item.openingTime} – {item.closingTime}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          const res = await deleteTempleTiming(item.id, actorUid);
                          onTimingsUpdated?.(res.list);
                          return res;
                        }, 'Timing deleted.')
                      }
                      className="text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>

          <form
            onSubmit={handleAddRitual}
            className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-3"
          >
            <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Add Daily Ritual / Aarti</h3>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="Ritual / Aarti Name"
                value={ritualName}
                onChange={(e) => setRitualName(e.target.value)}
                className="col-span-2 px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
              <input
                type="text"
                required
                placeholder="07:00 PM"
                value={ritualTime}
                onChange={(e) => setRitualTime(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={ritualDay}
                onChange={(e) => setRitualDay(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-900 text-xs"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Short description"
                value={ritualDesc}
                onChange={(e) => setRitualDesc(e.target.value)}
                className="col-span-2 px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-saffron text-white font-semibold text-xs flex items-center justify-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add Ritual / Aarti
            </button>
            {rituals.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {rituals.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-900 text-xs"
                  >
                    <span>
                      <strong>{r.ritualName}</strong> ({r.startTime})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          const res = await deleteRitual(r.id, actorUid);
                          onRitualsUpdated?.(res.list);
                          return res;
                        }, 'Ritual deleted.')
                      }
                      className="text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB 3: TEMPLE INFO */}
      {activeTab === 'info' && (
        <form
          onSubmit={handleSaveInfo}
          className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-3"
        >
          <input
            type="text"
            placeholder="Temple Name"
            value={infoForm.templeName}
            onChange={(e) => setInfoForm({ ...infoForm, templeName: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
          />
          <input
            type="text"
            placeholder="Official Temple Address"
            value={infoForm.address}
            onChange={(e) => setInfoForm({ ...infoForm, address: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
          />
          <input
            type="url"
            placeholder="Google Maps Link"
            value={infoForm.mapsUrl}
            onChange={(e) => setInfoForm({ ...infoForm, mapsUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
          />
          <textarea
            rows={3}
            placeholder="Temple History & Significance"
            value={infoForm.history}
            onChange={(e) => setInfoForm({ ...infoForm, history: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
          />
          <textarea
            rows={2}
            placeholder="Visitor Guidelines / Dress Code"
            value={infoForm.guidelines}
            onChange={(e) => setInfoForm({ ...infoForm, guidelines: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Head Priest Name"
              value={infoForm.priestName}
              onChange={(e) => setInfoForm({ ...infoForm, priestName: e.target.value })}
              className="px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
            />
            <input
              type="tel"
              placeholder="Priest Phone"
              value={infoForm.priestPhone}
              onChange={(e) => setInfoForm({ ...infoForm, priestPhone: e.target.value })}
              className="px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
            />
            <input
              type="tel"
              placeholder="WhatsApp Number"
              value={infoForm.priestWhatsapp}
              onChange={(e) => setInfoForm({ ...infoForm, priestWhatsapp: e.target.value })}
              className="px-3 py-2 rounded-xl border border-gold/30 bg-transparent text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="touch-target w-full py-3 rounded-xl bg-saffron text-white font-semibold text-sm disabled:opacity-60"
          >
            {busy ? 'Saving...' : 'Save Temple & Priest Info'}
          </button>
        </form>
      )}

      {/* TAB 4: UPDATES & ENQUIRIES */}
      {activeTab === 'updates' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddAnnouncement}
            className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2.5"
          >
            <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Publish Announcement</h3>
            <div className="flex gap-2">
              <input
                type="text"
                required
                placeholder="Announcement Title"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
              <select
                value={annPriority}
                onChange={(e) => setAnnPriority(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-900 text-xs"
              >
                <option value="normal">Normal</option>
                <option value="important">Important</option>
              </select>
            </div>
            <textarea
              rows={2}
              required
              placeholder="Announcement details..."
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 rounded-xl bg-saffron text-white font-semibold text-xs"
            >
              Publish Announcement
            </button>
            {announcements.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {announcements.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-900 text-xs"
                  >
                    <span className="truncate pr-2">{a.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          const res = await deleteAnnouncement(a.id, actorUid);
                          onAnnouncementsUpdated?.(res.list);
                          return res;
                        }, 'Announcement deleted.')
                      }
                      className="text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>

          <form
            onSubmit={handleAddEvent}
            className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Add Festival or Puja & Seva</h3>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  runAction(async () => {
                    const res = await applyDefaultEventsPreset(actorUid);
                    onEventsUpdated?.(res.list);
                    return res;
                  }, 'Loaded upcoming Shiva festivals & Puja/Seva.')
                }
                className="px-2.5 py-1 rounded-lg border border-gold/35 text-[11px] font-semibold text-saffron hover:border-saffron"
              >
                Load Default Utsavs
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder="Title"
                value={evtTitle}
                onChange={(e) => setEvtTitle(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
              <select
                value={evtCategory}
                onChange={(e) => setEvtCategory(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-900 text-xs"
              >
                <option value="festival">Festival</option>
                <option value="puja_seva">Puja & Seva</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Date / Schedule"
                value={evtDate}
                onChange={(e) => setEvtDate(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
              <input
                type="text"
                placeholder="Dakshina / Info"
                value={evtContribution}
                onChange={(e) => setEvtContribution(e.target.value)}
                className="px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Description..."
              value={evtDesc}
              onChange={(e) => setEvtDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 rounded-xl bg-saffron text-white font-semibold text-xs"
            >
              Save {evtCategory === 'festival' ? 'Festival' : 'Puja & Seva'}
            </button>
            {events.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-900 text-xs"
                  >
                    <span className="truncate pr-2">
                      [{ev.category === 'puja_seva' ? 'Seva' : 'Festival'}] {ev.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        runAction(async () => {
                          const res = await deleteEvent(ev.id, actorUid);
                          onEventsUpdated?.(res.list);
                          return res;
                        }, 'Event deleted.')
                      }
                      className="text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>

          <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2">
            <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">
              Devotee Priest Enquiries ({enquiries.length})
            </h3>
            {enquiries.length === 0 ? (
              <p className="text-xs opacity-70">No enquiries submitted yet.</p>
            ) : (
              enquiries.map((enq) => (
                <div key={enq.id} className="p-3 rounded-lg bg-ivory dark:bg-gray-900 text-xs space-y-1.5">
                  <div className="flex justify-between font-semibold">
                    <span>
                      {enq.name} ({enq.topic})
                    </span>
                    <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-gold/20">{enq.status}</span>
                  </div>
                  <p className="opacity-85">{enq.message}</p>
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Write priest reply..."
                      value={replyDrafts[enq.id] || ''}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [enq.id]: e.target.value })}
                      className="flex-1 px-2.5 py-1.5 rounded border border-gold/30 bg-white dark:bg-gray-800 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () =>
                            resolvePriestEnquiry(
                              enq.id,
                              replyDrafts[enq.id] || 'Acknowledged by temple administration.',
                              'resolved',
                              actorUid
                            ),
                          'Enquiry marked resolved.'
                        )
                      }
                      className="px-3 py-1.5 rounded bg-saffron text-white font-semibold text-xs"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 5: DIGITAL DARSHAN */}
      {activeTab === 'darshan' && (
        <div className="space-y-4">
          <form
            onSubmit={handleSaveStream}
            className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2.5"
          >
            <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Live Darshan Stream</h3>
            <input
              type="text"
              placeholder="Stream Title"
              value={liveStreamTitle}
              onChange={(e) => setLiveStreamTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
            />
            <input
              type="url"
              placeholder="YouTube Live / Video URL"
              value={liveStreamUrl}
              onChange={(e) => setLiveStreamUrl(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2 rounded-xl bg-saffron text-white font-semibold text-xs"
            >
              Save Live Stream URL
            </button>
          </form>

          <form
            onSubmit={handleAddMediaUrl}
            className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2.5"
          >
            <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">
              Add Darshan Photo / Video (ImageKit.io)
            </h3>
            {IMAGEKIT_URL_ENDPOINT && (
              <p className="text-[11px] opacity-75">
                Endpoint: <code>{IMAGEKIT_URL_ENDPOINT}</code>
              </p>
            )}
            <input
              type="text"
              placeholder="Caption / Title"
              value={newMediaTitle}
              onChange={(e) => setNewMediaTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="ImageKit path (e.g. aarti.jpg) or full URL"
                value={newMediaUrl}
                onChange={(e) => setNewMediaUrl(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
              />
              <select
                value={newMediaType}
                onChange={(e) => setNewMediaType(e.target.value)}
                className="px-2 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-900 text-xs"
              >
                <option value="image">Image</option>
                <option value="video">Video</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-2 rounded-xl bg-saffron text-white font-semibold text-xs"
              >
                Add by URL
              </button>
              {(isImageKitUploadConfigured || isFirebaseConfigured) && (
                <label className="flex-1 py-2 rounded-xl border border-saffron text-saffron font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isImageKitUploadConfigured ? 'Upload to ImageKit' : 'Upload File'}</span>
                  <input type="file" accept="image/*,video/*" onChange={handleFileUpload} className="hidden" />
                </label>
              )}
            </div>
            {mediaItems.length > 0 && (
              <div className="space-y-1.5 pt-2">
                {mediaItems.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-900 text-xs"
                  >
                    <span className="truncate pr-2">
                      [{m.type}] {m.title}
                    </span>
                    <button type="button" onClick={() => handleRemoveMedia(m.id)} className="text-red-500 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB 6: FIREBASE SETUP, RULES & LOGS */}
      {activeTab === 'firebase' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 text-xs space-y-2">
            <p className="font-bold text-sm text-saffron">Firebase Cloud Sync Setup</p>
            <p>
              <strong>Project:</strong> <code>shemradh-nath-app</code> • <strong>Role:</strong>{' '}
              <span className="uppercase font-semibold">{user?.role || 'guest'}</span>
            </p>
            <p>
              <strong>Your UID:</strong> <code className="break-all">{user?.uid || 'Sign in first'}</code>
            </p>
            <p className="opacity-80 leading-relaxed">
              To eliminate <em>"Missing or insufficient permissions"</em> and sync updates across all devotees&apos;
              phones: (1) Publish the Firestore rules below in Firebase Console, and (2) set{' '}
              <code>role: &quot;admin&quot;</code> on <code>users/{user?.uid || '<uid>'}</code>.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyRules}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-saffron text-white font-semibold"
              >
                <Copy className="w-3.5 h-3.5" /> Copy Firestore Rules
              </button>
              <a
                href="https://console.firebase.google.com/project/shemradh-nath-app/firestore/rules"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gold/40 text-saffron font-semibold"
              >
                Open Firebase Rules Console <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <pre className="p-3 rounded-xl bg-ivory dark:bg-gray-900 overflow-x-auto text-[10px] leading-relaxed max-h-48">
              {FIRESTORE_RULES_SNIPPET}
            </pre>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2">
            <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Recent Admin Activity Logs</h3>
            {logs.length === 0 ? (
              <p className="text-xs opacity-70">No cloud activity logs readable yet.</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-2.5 rounded-lg bg-ivory dark:bg-gray-900 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span>{log.action}</span>
                    <span className="opacity-65 text-[10px]">{formatIST(log.timestamp)}</span>
                  </div>
                  <p className="opacity-80">{log.details}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
