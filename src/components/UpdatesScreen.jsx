import React, { useEffect, useState } from 'react';
import { Bell, Calendar, Sparkles, Phone, Send, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { formatIST, submitPriestEnquiry, formatFirestoreError } from '../services/templeService';

const SECTIONS = [
  { id: 'announcements', label: 'Updates', icon: Bell },
  { id: 'festivals', label: 'Festivals', icon: Calendar },
  { id: 'seva', label: 'Puja & Seva', icon: Sparkles },
  { id: 'priest', label: 'Priest', icon: Phone },
];

function formatEventDate(value) {
  if (!value) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(parsed);
    }
  }
  return value;
}

export default function UpdatesScreen({
  initialSection = 'announcements',
  announcements = [],
  events = [],
  templeInfo,
  user,
  onOpenAdmin,
}) {
  const [section, setSection] = useState(initialSection);
  const [name, setName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [topic, setTopic] = useState('General Enquiry');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setSection(initialSection || 'announcements');
  }, [initialSection]);

  useEffect(() => {
    if (user?.fullName && !name) setName(user.fullName);
    if (user?.phoneNumber && !phone) setPhone(user.phoneNumber);
  }, [user]);

  const festivals = events.filter((e) => e.category !== 'puja_seva');
  const sevaList = events.filter((e) => e.category === 'puja_seva');

  async function handleEnquirySubmit(e) {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSending(true);
    setFeedback(null);
    try {
      await submitPriestEnquiry({
        uid: user?.uid || 'guest',
        name: name.trim(),
        phone: phone.trim(),
        topic,
        message: message.trim(),
      });
      setMessage('');
      setFeedback({ type: 'success', text: 'Your request has been sent to the temple priest & administration.' });
    } catch (err) {
      setFeedback({ type: 'error', text: formatFirestoreError(err) });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Temple Updates & Seva</h2>
        {onOpenAdmin && (
          <button
            onClick={onOpenAdmin}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gold/30 text-saffron"
          >
            Manage
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-white dark:bg-gray-800 border border-gold/20">
        {SECTIONS.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex flex-col items-center py-2 px-1 rounded-lg text-[11px] font-semibold transition ${
                active ? 'bg-saffron text-white' : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Announcements */}
      {section === 'announcements' && (
        <div className="space-y-3">
          {announcements.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 text-center space-y-2">
              <Bell className="w-8 h-8 text-saffron mx-auto" />
              <p className="text-xs opacity-75">
                No official announcements published yet. Admins can publish announcements anytime from the Shield icon.
              </p>
            </div>
          ) : (
            announcements.map((a) => (
              <div
                key={a.id}
                className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm">{a.title}</h3>
                  {a.priority === 'important' && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-700 uppercase">
                      Important
                    </span>
                  )}
                </div>
                <p className="text-xs opacity-85 leading-relaxed">{a.body}</p>
                {a.createdAt && <p className="text-[10px] opacity-60">{formatIST(a.createdAt)}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {/* Festivals */}
      {section === 'festivals' && (
        <div className="space-y-3">
          {festivals.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 text-center space-y-2">
              <Calendar className="w-8 h-8 text-saffron mx-auto" />
              <p className="text-xs opacity-75">
                Upcoming festivals and special utsav dates added by the temple admin will appear here.
              </p>
            </div>
          ) : (
            festivals.map((f) => (
              <div key={f.id} className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm">{f.title}</h3>
                  {f.date && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-saffron/15 text-saffron shrink-0">
                      {formatEventDate(f.date)}
                    </span>
                  )}
                </div>
                {f.description && <p className="text-xs opacity-80">{f.description}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {/* Puja & Seva */}
      {section === 'seva' && (
        <div className="space-y-3">
          {sevaList.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-saffron mx-auto" />
              <p className="text-xs opacity-75">
                No Puja & Seva offerings listed yet. You can still submit a custom Puja / Rudrabhishek request to the
                priest.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTopic('Puja & Seva Request');
                  setSection('priest');
                }}
                className="px-4 py-2 rounded-xl bg-saffron text-white text-xs font-semibold"
              >
                Request Puja / Seva
              </button>
            </div>
          ) : (
            sevaList.map((s) => (
              <div key={s.id} className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-sm">{s.title}</h3>
                  {s.sevaContribution && (
                    <span className="text-xs font-semibold text-saffron">{s.sevaContribution}</span>
                  )}
                </div>
                {s.date && <p className="text-[11px] opacity-70">Schedule: {s.date}</p>}
                {s.description && <p className="text-xs opacity-85">{s.description}</p>}
                <button
                  type="button"
                  onClick={() => {
                    setTopic(`Puja & Seva: ${s.title}`);
                    setSection('priest');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-saffron/15 text-saffron text-xs font-semibold"
                >
                  Book / Enquire
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Priest Connect */}
      {section === 'priest' && (
        <div className="space-y-4">
          {(templeInfo?.priestName || templeInfo?.priestPhone || templeInfo?.priestWhatsapp) && (
            <div className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-2 text-xs">
              <p className="font-bold text-sm">
                {templeInfo.priestName ? `Head Priest: ${templeInfo.priestName}` : 'Direct Priest Contact'}
              </p>
              <div className="flex flex-wrap gap-2">
                {templeInfo.priestPhone && (
                  <a
                    href={`tel:${templeInfo.priestPhone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-saffron text-white font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call {templeInfo.priestPhone}
                  </a>
                )}
                {templeInfo.priestWhatsapp && (
                  <a
                    href={`https://wa.me/${templeInfo.priestWhatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-green-500 text-green-700 dark:text-green-400 font-semibold"
                  >
                    WhatsApp Priest <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}

          <form
            onSubmit={handleEnquirySubmit}
            className="p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 space-y-3"
          >
            <h3 className="font-bold text-sm">Send Enquiry / Puja Request to Priest</h3>
            <input
              type="text"
              required
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gold/30 bg-transparent text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="tel"
                placeholder="Phone / WhatsApp (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-gold/30 bg-transparent text-xs"
              />
              <input
                type="text"
                placeholder="Topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="px-3 py-2.5 rounded-xl border border-gold/30 bg-transparent text-xs"
              />
            </div>
            <textarea
              rows={3}
              required
              placeholder="Write your question, puja sankalp details, or preferred date..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gold/30 bg-transparent text-xs"
            />

            {feedback && (
              <div
                className={`p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                  feedback.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={sending}
              className="touch-target w-full py-2.5 rounded-xl bg-saffron text-white font-semibold text-xs flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {sending ? 'Sending...' : 'Submit Request'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
