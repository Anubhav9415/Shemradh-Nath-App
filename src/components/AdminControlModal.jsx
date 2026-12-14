import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Radio,
  Clock,
  Info,
  Bell,
  Eye,
  FileText,
  Trash2,
  Plus,
  Upload,
  CheckCircle2,
  AlertCircle,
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
  subscribeAdminLogs,
  subscribePriestEnquiries,
  formatFirestoreError,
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
  { id: 'status', label: 'Status', icon: Radio },
  { id: 'timings', label: 'Timings', icon: Clock },
  { id: 'info', label: 'Info', icon: Info },
  { id: 'updates', label: 'Updates', icon: Bell },
  { id: 'darshan', label: 'Darshan', icon: Eye },
  { id: 'logs', label: 'Logs', icon: FileText },
];

const DAYS = ['Daily', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function AdminControlModal({
  user,
  templeStatus,
  timings = [],
  rituals = [],
  templeInfo,
  darshanConfig,
  announcements = [],
  events = [],
  onClose,
  onStatusUpdated,
}) {
  const [activeTab, setActiveTab] = useState('status');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  // Tab 1: Status
  const [status, setStatus] = useState(templeStatus?.status || 'open');
  const [message, setMessage] = useState(templeStatus?.message || '');
  const [reason, setReason] = useState(templeStatus?.reason || '');

  // Tab 2: Timings & Rituals
  const [dayOfWeek, setDayOfWeek] = useState('Daily');
  const [openingTime, setOpeningTime] = useState('06:00 AM');
  const [closingTime, setClosingTime] = useState('09:00 PM');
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

  // Tab 4: Announcements, Events & Enquiries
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
  const [liveStreamTitle, setLiveStreamTitle] = useState(darshanConfig?.liveStreamTitle || 'Live Temple Darshan');
  const [liveStreamUrl, setLiveStreamUrl] = useState(darshanConfig?.liveStreamUrl || '');
  const [mediaItems, setMediaItems] = useState(darshanConfig?.mediaItems || []);
  const [newMediaTitle, setNewMediaTitle] = useState('');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaType, setNewMediaType] = useState('image');

  // Tab 6: Logs
  const [logs, setLogs] = useState([]);

  const actorUid = user?.uid || 'admin';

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
    if (activeTab === 'logs') {
      return subscribeAdminLogs(setLogs);
    }
    if (activeTab === 'updates') {
      return subscribePriestEnquiries(setEnquiries);
    }
    return undefined;
  }, [activeTab]);

  async function runAction(actionFn, successMsg) {
    setBusy(true);
    setFeedback(null);
    try {
      await actionFn();
      setFeedback({ type: 'success', text: successMsg });
    } catch (err) {
      setFeedback({ type: 'error', text: formatFirestoreError(err) });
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
          message,
          reason,
        },
        actorUid
      );
      onStatusUpdated?.(updated);
    }, 'Live temple status published.');
  }

  async function handleAddTiming(e) {
    e.preventDefault();
    await runAction(async () => {
      await saveTempleTiming({ dayOfWeek, openingTime, closingTime, note: timingNote }, actorUid);
      setTimingNote('');
    }, `Saved timing for ${dayOfWeek}.`);
  }

  async function handleAddRitual(e) {
    e.preventDefault();
    if (!ritualName.trim()) return;
    await runAction(async () => {
      await addRitual(
        { ritualName: ritualName.trim(), startTime: ritualTime, dayOfWeek: ritualDay, description: ritualDesc },
        actorUid
      );
      setRitualName('');
      setRitualDesc('');
    }, 'Added daily ritual / aarti.');
  }

  async function handleSaveInfo(e) {
    e.preventDefault();
    await runAction(async () => {
      await saveTempleInfo(infoForm, actorUid);
    }, 'Official temple info & priest contact saved.');
  }

  async function handleAddAnnouncement(e) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    await runAction(async () => {
      await addAnnouncement({ title: annTitle.trim(), body: annBody.trim(), priority: annPriority }, actorUid);
      setAnnTitle('');
      setAnnBody('');
    }, 'Announcement published.');
  }

  async function handleAddEvent(e) {
    e.preventDefault();
    if (!evtTitle.trim()) return;
    await runAction(async () => {
      await addEvent(
        {
          title: evtTitle.trim(),
          category: evtCategory,
          date: evtDate,
          sevaContribution: evtContribution,
          description: evtDesc,
        },
        actorUid
      );
      setEvtTitle('');
      setEvtDate('');
      setEvtContribution('');
      setEvtDesc('');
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
      await saveDarshanConfig({ liveStreamTitle, liveStreamUrl, mediaItems: nextMedia }, actorUid);
      setMediaItems(nextMedia);
      setNewMediaTitle('');
      setNewMediaUrl('');
    }, 'Darshan media added.');
  }

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    await runAction(async () => {
      const url = isImageKitUploadConfigured
        ? await uploadToImageKit(file)
        : await uploadDarshanMedia(file);
      const nextMedia = [
        ...mediaItems,
        {
          id: 'media-' + Date.now(),
          title: newMediaTitle.trim() || file.name,
          url,
          type: file.type.startsWith('video/') ? 'video' : 'image',
        },
      ];
      await saveDarshanConfig({ liveStreamTitle, liveStreamUrl, mediaItems: nextMedia }, actorUid);
      setMediaItems(nextMedia);
      setNewMediaTitle('');
    }, isImageKitUploadConfigured
      ? 'Media uploaded to ImageKit.io and saved.'
      : 'Media uploaded to Firebase Storage and saved.');
    e.target.value = '';
  }

  async function handleSaveStream(e) {
    e.preventDefault();
    await runAction(async () => {
      await saveDarshanConfig({ liveStreamTitle, liveStreamUrl, mediaItems }, actorUid);
    }, 'Darshan stream configuration saved.');
  }

  async function handleRemoveMedia(id) {
    const nextMedia = mediaItems.filter((m) => m.id !== id);
    await runAction(async () => {
      await saveDarshanConfig({ liveStreamTitle, liveStreamUrl, mediaItems: nextMedia }, actorUid);
      setMediaItems(nextMedia);
    }, 'Media item removed.');
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col border border-gold/30 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gold/20">
          <div className="flex items-center gap-2 font-bold text-sm sm:text-base">
            <ShieldCheck className="w-5 h-5 text-saffron" />
            <span>Admin Backend Control</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Admin Panel"
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-1 px-3 py-2 border-b border-gold/15 overflow-x-auto bg-ivory/60 dark:bg-gray-950/40">
          {TABS.map((tabItem) => {
            const Icon = tabItem.icon;
            const active = activeTab === tabItem.id;
            return (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => {
                  setActiveTab(tabItem.id);
                  setFeedback(null);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  active ? 'bg-saffron text-white shadow-sm' : 'hover:bg-gold/15 opacity-80'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tabItem.label}
              </button>
            );
          })}
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`mx-5 mt-3 p-3 rounded-xl text-xs flex items-start gap-2 border ${
              feedback.type === 'success'
                ? 'bg-green-50 text-green-800 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-800'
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

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* TAB 1: LIVE STATUS */}
          {activeTab === 'status' && (
            <form onSubmit={handleSaveStatus} className="space-y-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Live Temple Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gold/30 bg-white dark:bg-gray-800 text-sm"
                >
                  <option value="open">OPEN</option>
                  <option value="closed">CLOSED</option>
                  <option value="temporarily_closed">TEMPORARILY CLOSED</option>
                  <option value="special_timings">SPECIAL TIMINGS</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Public message (e.g., Evening Aarti at 7:00 PM)"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gold/30 bg-transparent text-sm"
              />
              <input
                type="text"
                placeholder="Closure reason (optional)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gold/30 bg-transparent text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="touch-target w-full py-3 rounded-xl bg-saffron text-white font-semibold text-sm disabled:opacity-60"
              >
                {busy ? 'Publishing...' : 'Publish Live Status'}
              </button>
            </form>
          )}

          {/* TAB 2: TIMINGS & RITUALS */}
          {activeTab === 'timings' && (
            <div className="space-y-6">
              <div className="space-y-2 p-4 rounded-xl border border-gold/20 bg-ivory/60 dark:bg-gray-800/40">
                <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">
                  Quick Apply Shiva Temple Schedule
                </h3>
                <p className="text-[11px] opacity-75">
                  Publish verified Darshan & Aarti timings directly to the backend:
                </p>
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
                        runAction(
                          () => applyShivTemplePreset(preset.key, actorUid),
                          `Applied ${preset.label} timings & aarti schedule.`
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-900 hover:border-saffron text-xs font-semibold disabled:opacity-60"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <form onSubmit={handleAddTiming} className="space-y-3 p-4 rounded-xl border border-gold/20">
                <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Day-wise Temple Timings</h3>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-800 text-xs"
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
                    placeholder="Opening (06:00 AM)"
                    value={openingTime}
                    onChange={(e) => setOpeningTime(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Closing (09:00 PM)"
                    value={closingTime}
                    onChange={(e) => setClosingTime(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Optional note (e.g., Afternoon break 12:30–4:00 PM)"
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
                  <div className="space-y-1.5 pt-2">
                    {timings.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-800 text-xs"
                      >
                        <span>
                          <strong>{item.dayOfWeek}</strong>: {item.openingTime} – {item.closingTime}
                        </span>
                        <button
                          type="button"
                          onClick={() => runAction(() => deleteTempleTiming(item.id, actorUid), 'Timing deleted.')}
                          className="text-red-500 p-1 hover:bg-red-50 dark:hover:bg-red-950 rounded"
                          aria-label={`Delete ${item.dayOfWeek}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <form onSubmit={handleAddRitual} className="space-y-3 p-4 rounded-xl border border-gold/20">
                <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Daily Rituals & Aarti</h3>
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
                    className="px-2.5 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-800 text-xs"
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
                  <div className="space-y-1.5 pt-2">
                    {rituals.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-800 text-xs"
                      >
                        <span>
                          <strong>{r.ritualName}</strong> ({r.startTime})
                        </span>
                        <button
                          type="button"
                          onClick={() => runAction(() => deleteRitual(r.id, actorUid), 'Ritual deleted.')}
                          className="text-red-500 p-1 hover:bg-red-50 dark:hover:bg-red-950 rounded"
                          aria-label={`Delete ${r.ritualName}`}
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
            <form onSubmit={handleSaveInfo} className="space-y-3">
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
                placeholder="Google Maps Link (https://maps.google.com/...)"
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
                  placeholder="Priest Phone (+91...)"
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

          {/* TAB 4: UPDATES, FESTIVALS, PUJA & ENQUIRIES */}
          {activeTab === 'updates' && (
            <div className="space-y-5">
              <form onSubmit={handleAddAnnouncement} className="space-y-2.5 p-4 rounded-xl border border-gold/20">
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
                    className="px-2.5 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-800 text-xs"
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
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-800 text-xs"
                      >
                        <span className="truncate pr-2">{a.title}</span>
                        <button
                          type="button"
                          onClick={() => runAction(() => deleteAnnouncement(a.id, actorUid), 'Announcement deleted.')}
                          className="text-red-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <form onSubmit={handleAddEvent} className="space-y-2.5 p-4 rounded-xl border border-gold/20">
                <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Add Festival or Puja & Seva</h3>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Title (e.g., Maha Shivratri)"
                    value={evtTitle}
                    onChange={(e) => setEvtTitle(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
                  />
                  <select
                    value={evtCategory}
                    onChange={(e) => setEvtCategory(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-800 text-xs"
                  >
                    <option value="festival">Festival</option>
                    <option value="puja_seva">Puja & Seva</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Date / Schedule (e.g., 26 Feb)"
                    value={evtDate}
                    onChange={(e) => setEvtDate(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Dakshina / Seva info (optional)"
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
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-800 text-xs"
                      >
                        <span className="truncate pr-2">
                          [{ev.category === 'puja_seva' ? 'Seva' : 'Festival'}] {ev.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => runAction(() => deleteEvent(ev.id, actorUid), 'Event deleted.')}
                          className="text-red-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <div className="space-y-2 p-4 rounded-xl border border-gold/20">
                <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">
                  Devotee Priest Enquiries ({enquiries.length})
                </h3>
                {enquiries.length === 0 ? (
                  <p className="text-xs opacity-70">No enquiries submitted yet.</p>
                ) : (
                  <div className="space-y-2">
                    {enquiries.map((enq) => (
                      <div key={enq.id} className="p-3 rounded-lg bg-ivory dark:bg-gray-800 text-xs space-y-1.5">
                        <div className="flex justify-between font-semibold">
                          <span>
                            {enq.name} ({enq.topic})
                          </span>
                          <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-gold/20">{enq.status}</span>
                        </div>
                        <p className="opacity-85">{enq.message}</p>
                        {enq.phone && <p className="opacity-70">Phone: {enq.phone}</p>}
                        {enq.reply && <p className="text-green-700 dark:text-green-400">Reply: {enq.reply}</p>}
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            placeholder="Write priest reply..."
                            value={replyDrafts[enq.id] || ''}
                            onChange={(e) => setReplyDrafts({ ...replyDrafts, [enq.id]: e.target.value })}
                            className="flex-1 px-2.5 py-1.5 rounded border border-gold/30 bg-white dark:bg-gray-900 text-xs"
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
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: DIGITAL DARSHAN */}
          {activeTab === 'darshan' && (
            <div className="space-y-4">
              <form onSubmit={handleSaveStream} className="space-y-2.5 p-4 rounded-xl border border-gold/20">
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
                  placeholder="YouTube Live / Video URL (optional)"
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

              <form onSubmit={handleAddMediaUrl} className="space-y-2.5 p-4 rounded-xl border border-gold/20">
                <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">
                  Add Darshan Photo / Video (ImageKit.io)
                </h3>
                {IMAGEKIT_URL_ENDPOINT && (
                  <p className="text-[11px] opacity-75">
                    ImageKit Endpoint: <code>{IMAGEKIT_URL_ENDPOINT}</code> — paste a full URL or just a file path
                    (e.g., <code>darshan/aarti.jpg</code>).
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
                    placeholder={
                      IMAGEKIT_URL_ENDPOINT
                        ? 'ImageKit path (e.g. aarti.jpg) or full URL'
                        : 'Image or Video URL'
                    }
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-gold/30 bg-transparent text-xs"
                  />
                  <select
                    value={newMediaType}
                    onChange={(e) => setNewMediaType(e.target.value)}
                    className="px-2 py-2 rounded-lg border border-gold/30 bg-white dark:bg-gray-800 text-xs"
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
                      <input
                        type="file"
                        accept="image/*,video/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                {mediaItems.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {mediaItems.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-ivory dark:bg-gray-800 text-xs"
                      >
                        <span className="truncate pr-2">
                          [{m.type}] {m.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveMedia(m.id)}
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

          {/* TAB 6: LOGS & DIAGNOSTICS */}
          {activeTab === 'logs' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-ivory dark:bg-gray-800 border border-gold/20 text-xs space-y-1">
                <p className="font-bold text-saffron">Firebase Connection & Role Status</p>
                <p>
                  <strong>Mode:</strong> {isFirebaseConfigured ? 'Firebase Live (shemradh-nath-app)' : 'Local Demo Mode'}
                </p>
                <p>
                  <strong>Signed-in User:</strong> {user?.email || user?.fullName || 'Guest'}
                </p>
                <p>
                  <strong>UID:</strong> <code className="break-all">{user?.uid || 'none'}</code>
                </p>
                <p>
                  <strong>Role:</strong> <span className="uppercase font-semibold">{user?.role || 'guest'}</span>
                </p>
                <p className="opacity-75 pt-1">
                  If Firestore writes return permission-denied, deploy <code>firebase/firestore.rules</code> and set{' '}
                  <code>role: "admin"</code> on <code>users/{user?.uid || '<uid>'}</code> in Firestore.
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="font-bold text-xs uppercase tracking-wide text-saffron">Recent Admin Activity Logs</h3>
                {logs.length === 0 ? (
                  <p className="text-xs opacity-70">No activity logs recorded or readable with current role.</p>
                ) : (
                  <div className="space-y-1.5">
                    {logs.map((log) => (
                      <div key={log.id} className="p-2.5 rounded-lg bg-ivory dark:bg-gray-800 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span>{log.action}</span>
                          <span className="opacity-65 text-[10px]">{formatIST(log.timestamp)}</span>
                        </div>
                        <p className="opacity-80">{log.details}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
