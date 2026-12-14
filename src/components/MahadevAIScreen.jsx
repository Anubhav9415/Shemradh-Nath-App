import React, { useEffect, useRef, useState } from 'react';
import { Bot, Send, RotateCcw } from 'lucide-react';
import { formatIST } from '../services/templeService';
import { SHIV_TEMPLE_PRESETS } from '../data/shivTempleSchedules';

const SUGGESTIONS_BY_LANG = {
  en: [
    'Is the temple open right now?',
    'What are today’s temple timings?',
    'When is the evening aarti?',
    'Show Shemradhnath & Mahakal Ujjain timings',
    'How can I contact the priest?',
  ],
  hi: [
    'क्या मंदिर अभी खुला है?',
    'आज मंदिर का समय क्या है?',
    'शाम की आरती कब होती है?',
    'महाकाल उज्जैन और शेमराध नाथ का समय बताएं',
    'पुजारी जी से कैसे संपर्क करें?',
  ],
  gu: [
    'શું મંદિર અત્યારે ખુલ્લું છે?',
    'આજના મંદિરના સમય શું છે?',
    'સાંજની આરતી ક્યારે છે?',
    'મહાકાલ ઉજ્જૈન અને શેમરાધ નાથનો સમય બતાવો',
    'પૂજારીજીનો સંપર્ક કેવી રીતે કરવો?',
  ],
};

const INITIAL_GREETING = {
  en: 'Har Har Mahadev! 🙏 I am Mahadev AI. Ask me about live temple status, Shemradhnath & Mahakal Ujjain timings, daily Aarti, Somnath / Kashi / Omkareshwar schedules, Puja & Seva, Digital Darshan, or Priest contact.',
  hi: 'हर हर महादेव! 🙏 मैं महादेव AI हूँ। आप मुझसे मंदिर की लाइव स्थिति, शेमराध नाथ व महाकाल उज्जैन के समय, दैनिक आरती, पूजा-सेवा, डिजिटल दर्शन और पुजारी संपर्क के बारे में पूछ सकते हैं।',
  gu: 'હર હર મહાદેવ! 🙏 હું મહાદેવ AI છું. તમે મને મંદિરની લાઇવ સ્થિતિ, શેમરાધ નાથ અને મહાકાલ ઉજ્જૈનના સમય, દૈનિક આરતી, પૂજા-સેવા, ડિજિટલ દર્શન અને પૂજારી સંપર્ક વિશે પૂછી શકો છો.',
};

function hasAny(text, keywords) {
  return keywords.some((kw) => text.includes(kw));
}

function buildLocalReply(question, { templeStatus, timings, rituals, templeInfo, announcements, events, darshanConfig, lang }) {
  const q = question.toLowerCase().trim();
  const isHindi = lang === 'hi' || /[\u0900-\u097F]/.test(question);
  const isGujarati = lang === 'gu' || /[\u0A80-\u0AFF]/.test(question);

  // 1. Greetings
  if (/^(hi|hello|hey|namaste|namaskar|pranam|om namah shivaya|har har mahadev|jai mahakal)\b/i.test(q) || hasAny(q, ['हर हर महादेव', 'नमस्ते', 'जय महाकाल', 'હર હર મહાદેવ', 'નમસ્તે'])) {
    if (isHindi) {
      return 'हर हर महादेव! 🙏 भगवान शिव की कृपा आप पर बनी रहे। आप मंदिर का समय, आरती अनुसूची, लाइव स्थिति, पूजा-सेवा या पुजारी संपर्क के बारे में कुछ भी पूछ सकते हैं।';
    }
    if (isGujarati) {
      return 'હર હર મહાદેવ! 🙏 ભગવાન શિવની કૃપા તમારા પર બની રહે. તમે મંદિરનો સમય, આરતી, લાઇવ સ્થિતિ, પૂજા-સેવા કે પૂજારી સંપર્ક વિશે પૂછી શકો છો.';
    }
    return 'Har Har Mahadev! 🙏 May Lord Shiva bless you with peace and strength. Ask me about temple timings, daily aarti, live status, Mahakal Ujjain & Jyotirlinga schedules, Puja & Seva, or priest contact.';
  }

  // 2. Specific Shiva / Jyotirlinga temple queries
  if (
    hasAny(q, [
      'shemradh',
      'mahakal',
      'ujjain',
      'somnath',
      'kashi',
      'vishwanath',
      'omkareshwar',
      'jyotirling',
      'other shiv',
      'shiv temple',
      'शेमराध',
      'महाकाल',
      'उज्जैन',
      'सोमनाथ',
      'काशी',
      'ओंकारेश्वर',
      'શેમરાધ',
      'મહાકાલ',
      'સોમનાથ',
      'કાશી',
    ])
  ) {
    const targets = [];
    if (hasAny(q, ['shemradh', 'शेमराध', 'શેમરાધ'])) targets.push(SHIV_TEMPLE_PRESETS.shemradhnath);
    if (hasAny(q, ['mahakal', 'ujjain', 'महाकाल', 'उज्जैन', 'મહાકાલ'])) targets.push(SHIV_TEMPLE_PRESETS.mahakaleshwar);
    if (hasAny(q, ['somnath', 'सोमनाथ', 'સોમનાથ'])) targets.push(SHIV_TEMPLE_PRESETS.somnath);
    if (hasAny(q, ['kashi', 'vishwanath', 'काशी', 'કાશી'])) targets.push(SHIV_TEMPLE_PRESETS.kashi);
    if (hasAny(q, ['omkareshwar', 'ओंकारेश्वर'])) targets.push(SHIV_TEMPLE_PRESETS.omkareshwar);

    if (targets.length === 0 || hasAny(q, ['other shiv', 'shiv temple', 'jyotirling', 'all'])) {
      return [
        SHIV_TEMPLE_PRESETS.shemradhnath,
        SHIV_TEMPLE_PRESETS.mahakaleshwar,
        SHIV_TEMPLE_PRESETS.somnath,
        SHIV_TEMPLE_PRESETS.kashi,
        SHIV_TEMPLE_PRESETS.omkareshwar,
      ]
        .filter((item, index, arr) => arr.findIndex((x) => x.id === item.id) === index)
        .map(
          (t) =>
            `${t.name} (${t.location}) — ${t.hours}\n` +
            t.rituals.map((r) => `• ${r.ritualName}: ${r.startTime}`).join('\n')
        )
        .join('\n\n');
    }

    return targets
      .map(
        (t) =>
          `${t.name} (${t.location}) — ${t.hours}\n` +
          `${t.note}\n` +
          t.rituals.map((r) => `• ${r.ritualName}: ${r.startTime}`).join('\n')
      )
      .join('\n\n');
  }

  // 3. Live Status
  if (hasAny(q, ['open', 'status', 'closed', 'close', 'live', 'khula', 'band', 'खुला', 'बंद', 'स्थिति', 'ખુલ્લું', 'બંધ', 'સ્થિતિ'])) {
    if (!templeStatus || !templeStatus.status) {
      if (isHindi) {
        return 'मंदिर की लाइव स्थिति अभी एडमिन द्वारा अपडेट नहीं की गई है। सामान्य दर्शन समय 04:00 AM से 11:00 PM (महाकाल उज्जैन समयानुसार) है।';
      }
      if (isGujarati) {
        return 'મંદિરની લાઇવ સ્થિતિ હજુ એડમિન દ્વારા અપડેટ કરવામાં આવી નથી. સામાન્ય દર્શન સમય 04:00 AM થી 11:00 PM છે.';
      }
      return 'Live temple status has not been explicitly published by the admin yet. Standard daily darshan hours follow the 04:00 AM – 11:00 PM schedule.';
    }
    const statusText = String(templeStatus.status).replace(/_/g, ' ').toUpperCase();
    const parts = [`Har Har Mahadev! Current Temple Status: ${statusText}`];
    if (templeStatus.message) parts.push(`Notice: ${templeStatus.message}`);
    if (templeStatus.reason) parts.push(`Reason: ${templeStatus.reason}`);
    parts.push(`Last updated: ${formatIST(templeStatus.updatedAt)}`);
    return parts.join('\n');
  }

  // 4. Bhasma Aarti / Evening / Morning Aarti / Rituals
  if (hasAny(q, ['aarti', 'arti', 'ritual', 'bhasma', 'dadhyodak', 'bhog', 'sandhya', 'shayan', 'mangala', 'morning', 'evening', 'आरती', 'भस्म', 'આરતી', 'સાંજ'])) {
    const list = rituals && rituals.length > 0 ? rituals : SHIV_TEMPLE_PRESETS.shemradhnath.rituals;
    if (hasAny(q, ['evening', 'sandhya', 'night', 'shayan', 'शाम', 'संध्या', 'સાંજ'])) {
      const evening = list.filter((r) =>
        hasAny(r.ritualName.toLowerCase(), ['sandhya', 'shayan', 'evening', 'night'])
      );
      const chosen = evening.length ? evening : list;
      return (
        'Evening & Night Aarti Schedule (IST):\n' +
        chosen.map((r) => `• ${r.ritualName}: ${r.startTime}${r.description ? ` — ${r.description}` : ''}`).join('\n')
      );
    }
    if (hasAny(q, ['bhasma', 'morning', 'dawn', 'dadhyodak', 'mangala', 'सुबह', 'भस्म', 'સવાર'])) {
      const morning = list.filter((r) =>
        hasAny(r.ritualName.toLowerCase(), ['bhasma', 'dadhyodak', 'mangala', 'morning'])
      );
      const chosen = morning.length ? morning : list;
      return (
        'Morning Aarti Schedule (IST):\n' +
        chosen.map((r) => `• ${r.ritualName}: ${r.startTime}${r.description ? ` — ${r.description}` : ''}`).join('\n')
      );
    }
    return (
      'Daily Aarti & Ritual Schedule (IST):\n' +
      list.map((r) => `• ${r.ritualName}: ${r.startTime}${r.description ? ` — ${r.description}` : ''}`).join('\n')
    );
  }

  // 5. Temple Timings
  if (hasAny(q, ['timing', 'timings', 'hour', 'hours', 'time', 'schedule', 'kab', 'समय', 'ક્યારે', 'સમય'])) {
    const list = timings && timings.length > 0 ? timings : SHIV_TEMPLE_PRESETS.shemradhnath.timings;
    return (
      'Official Temple Timings (IST):\n' +
      list
        .map((t) => `• ${t.dayOfWeek}: ${t.openingTime} – ${t.closingTime}${t.note ? ` (${t.note})` : ''}`)
        .join('\n')
    );
  }

  // 6. Priest Contact
  if (hasAny(q, ['priest', 'pujari', 'pandit', 'contact', 'phone', 'call', 'whatsapp', 'number', 'पुजारी', 'संपर्क', 'પૂજારી', 'સંપર્ક'])) {
    const lines = [];
    if (templeInfo?.priestName || templeInfo?.priestPhone || templeInfo?.priestWhatsapp) {
      lines.push('Temple Priest Contact Details:');
      if (templeInfo.priestName) lines.push(`• Priest: ${templeInfo.priestName}`);
      if (templeInfo.priestPhone) lines.push(`• Phone: ${templeInfo.priestPhone}`);
      if (templeInfo.priestWhatsapp) lines.push(`• WhatsApp: ${templeInfo.priestWhatsapp}`);
    } else {
      lines.push('Priest contact number is not published yet in Temple Info.');
    }
    lines.push('You can send a direct Puja / Sankalp enquiry anytime from Updates → Priest.');
    return lines.join('\n');
  }

  // 7. Darshan / Stream / Media
  if (hasAny(q, ['darshan', 'video', 'photo', 'stream', 'youtube', 'दर्शन', 'દર્શન'])) {
    const mediaCount = darshanConfig?.mediaItems?.length || 0;
    const stream = darshanConfig?.liveStreamUrl;
    if (stream || mediaCount > 0) {
      return `Digital Darshan is available in the Darshan tab!${stream ? `\n• Live Stream: ${stream}` : ''}${mediaCount ? `\n• Gallery items: ${mediaCount} media item(s) published.` : ''}`;
    }
    return 'Open the Darshan tab in the bottom navigation to view live streams and temple darshan media once uploaded by the admin.';
  }

  // 8. Announcements / Notices
  if (hasAny(q, ['announcement', 'update', 'notice', 'news', 'अपडेट', 'सूचना', 'અપડેટ'])) {
    if (!announcements || announcements.length === 0) {
      return 'No new official announcements right now. Check the Updates tab for future notices.';
    }
    return (
      'Latest Temple Announcements:\n' +
      announcements.slice(0, 4).map((a) => `• ${a.title}: ${a.body}`).join('\n')
    );
  }

  // 9. Festivals & Puja / Seva
  if (hasAny(q, ['festival', 'seva', 'puja', 'pooja', 'abhishek', 'rudrabhishek', 'shivratri', 'shravan', 'sawan', 'somvar', 'monday', 'event', 'पूजा', 'त्योहार', 'પૂજા', 'તહેવાર'])) {
    if (events && events.length > 0) {
      return (
        'Festivals & Puja Seva:\n' +
        events
          .slice(0, 6)
          .map((e) => `• ${e.title}${e.date ? ` (${e.date})` : ''}${e.sevaContribution ? ` — ${e.sevaContribution}` : ''}`)
          .join('\n')
      );
    }
    return 'Mondays (Somvar), Pradosh Vrat, Shravan month, and Mahashivratri are especially auspicious for Jalabhishek & Rudrabhishek. You can submit a Puja or Seva request anytime via Updates → Priest.';
  }

  // 10. Address, Guidelines, Dress code, History
  if (hasAny(q, ['address', 'location', 'where', 'map', 'history', 'guideline', 'dress', 'rule', 'पता', 'इतिहास', 'સરનામું'])) {
    const lines = [];
    if (templeInfo?.templeName) lines.push(`Temple: ${templeInfo.templeName}`);
    if (templeInfo?.address) lines.push(`Address: ${templeInfo.address}`);
    if (templeInfo?.mapsUrl) lines.push(`Google Maps: ${templeInfo.mapsUrl}`);
    if (templeInfo?.history) lines.push(`History: ${templeInfo.history}`);
    if (templeInfo?.guidelines) lines.push(`Guidelines: ${templeInfo.guidelines}`);
    if (lines.length > 0) return lines.join('\n');
    if (hasAny(q, ['dress', 'rule'])) {
      return 'Traditional modest attire is recommended for temple darshan. For Bhasma Aarti at Mahakaleshwar Ujjain, men traditionally wear Dhoti & Gamchha and women wear Saree.';
    }
    return 'Official temple address and visitor guidelines can be viewed in the Temple Info screen once saved by the admin.';
  }

  // 11. Devotional / Shiva Mantras & Worship
  if (hasAny(q, ['mantra', 'shiva', 'mahadev', 'belpatra', 'rudraksha', 'jap', 'chant', 'worship', 'मंत्र', 'शिव', 'શિવ', 'મંત્ર'])) {
    return (
      'Om Namah Shivaya (ॐ नमः शिवाय) 🙏\n' +
      '• Panchakshari Mantra: "Om Namah Shivaya"\n' +
      '• Maha Mrityunjaya Mantra: "Om Tryambakam Yajamahe Sugandhim Pushtivardhanam..."\n' +
      '• Sacred Offerings: Jal (pure water), Belpatra (3-leaved bilva), raw milk, Bhasma, and Dhatura/Akada flowers.\n' +
      'Ask me about temple timings, daily aarti, or Puja & Seva booking anytime!'
    );
  }

  // Default helpful response
  if (isHindi) {
    return 'हर हर महादेव! 🙏 आप पूछ सकते हैं:\n• मंदिर अभी खुला है या बंद\n• शेमराध नाथ व महाकाल उज्जैन के समय\n• सुबह / शाम की आरती का समय\n• सोमनाथ, काशी विश्वनाथ, ओंकारेश्वर के समय\n• पूजा-सेवा, डिजिटल दर्शन या पुजारी संपर्क';
  }
  if (isGujarati) {
    return 'હર હર મહાદેવ! 🙏 તમે પૂછી શકો છો:\n• મંદિર અત્યારે ખુલ્લું છે કે બંધ\n• શેમરાધ નાથ અને મહાકાલ ઉજ્જૈનનો સમય\n• સવાર / સાંજની આરતીનો સમય\n• સોમનાથ, કાશી વિશ્વનાથ, ઓમકારેશ્વરનો સમય\n• પૂજા-સેવા, ડિજિટલ દર્શન અથવા પૂજારી સંપર્ક';
  }
  return (
    'Har Har Mahadev! 🙏 I can help you with:\n' +
    '• Live temple open/closed status\n' +
    '• Shemradhnath & Mahakal Ujjain timings\n' +
    '• Daily Aarti times (Bhasma, Dadhyodak, Bhog, Sandhya, Shayan)\n' +
    '• Somnath, Kashi Vishwanath & Omkareshwar timings\n' +
    '• Puja & Seva, Digital Darshan, and Priest contact\n' +
    'Try tapping any suggestion pill below or asking a specific question!'
  );
}

async function tryGeminiReply(question, context) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) return null;

  const systemContext = {
    templeStatus: context.templeStatus || 'Not published yet (default open 04:00 AM - 11:00 PM)',
    timings: (context.timings?.length ? context.timings : SHIV_TEMPLE_PRESETS.shemradhnath.timings),
    rituals: (context.rituals?.length ? context.rituals : SHIV_TEMPLE_PRESETS.shemradhnath.rituals),
    templeInfo: context.templeInfo || {},
    announcements: (context.announcements || []).slice(0, 5),
    events: (context.events || []).slice(0, 8),
    otherShivTemples: {
      mahakaleshwar: SHIV_TEMPLE_PRESETS.mahakaleshwar.hours,
      somnath: SHIV_TEMPLE_PRESETS.somnath.hours,
      kashi: SHIV_TEMPLE_PRESETS.kashi.hours,
      omkareshwar: SHIV_TEMPLE_PRESETS.omkareshwar.hours,
    },
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text:
                  `You are Mahadev AI, a respectful devotional assistant for Shemradh Nath Temple. ` +
                  `Reply concisely in the user's language (English, Hindi, or Gujarati). ` +
                  `Use ONLY this verified temple data when answering temple-specific questions:\n${JSON.stringify(systemContext)}\n\nUser question: ${question}`,
              },
            ],
          },
        ],
      }),
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

export default function MahadevAIScreen({
  templeStatus,
  timings,
  rituals,
  templeInfo,
  announcements,
  events,
  darshanConfig,
  lang = 'en',
}) {
  const [input, setInput] = useState('');
  const [replying, setReplying] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: INITIAL_GREETING[lang] || INITIAL_GREETING.en,
    },
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, replying]);

  async function sendMessage(text) {
    const clean = text.trim();
    if (!clean || replying) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setReplying(true);

    const ctx = {
      templeStatus,
      timings,
      rituals,
      templeInfo,
      announcements,
      events,
      darshanConfig,
      lang,
    };

    try {
      let reply = null;
      try {
        reply = await tryGeminiReply(clean, ctx);
      } catch {
        reply = null;
      }
      if (!reply) {
        reply = buildLocalReply(clean, ctx);
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: reply }]);
    } finally {
      setReplying(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendMessage(input);
  }

  function handleReset() {
    setMessages([{ role: 'assistant', text: INITIAL_GREETING[lang] || INITIAL_GREETING.en }]);
  }

  const suggestions = SUGGESTIONS_BY_LANG[lang] || SUGGESTIONS_BY_LANG.en;

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-saffron/15 flex items-center justify-center shrink-0">
            <Bot className="w-6 h-6 text-saffron" />
          </div>
          <div>
            <h2 className="font-bold text-sm">MAHADEV AI – Digital Devotional Guide</h2>
            <p className="text-xs opacity-70">
              {import.meta.env.VITE_GEMINI_API_KEY
                ? 'Gemini AI + Live Temple Data'
                : 'Connected to Live Temple Status, Timings & Info'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleReset}
          title="Clear Chat"
          aria-label="Clear Chat"
          className="p-2 rounded-lg border border-gold/30 hover:border-saffron opacity-75 hover:opacity-100"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Chat Messages */}
      <div className="space-y-2.5 max-h-[46vh] overflow-y-auto pr-1">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
              msg.role === 'user'
                ? 'ml-8 bg-saffron text-white'
                : 'mr-4 bg-white dark:bg-gray-800 border border-gold/20'
            }`}
          >
            {msg.text}
          </div>
        ))}
        {replying && (
          <div className="mr-4 p-3 rounded-2xl text-xs bg-white dark:bg-gray-800 border border-gold/20 opacity-70">
            Mahadev AI is replying...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="flex flex-wrap gap-2">
        {suggestions.map((q) => (
          <button
            key={q}
            type="button"
            disabled={replying}
            onClick={() => sendMessage(q)}
            className="px-3 py-1.5 rounded-full bg-white dark:bg-gray-800 border border-gold/30 hover:border-saffron text-xs transition disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          placeholder="Ask about timings, aarti, status, priest..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 px-4 py-3 rounded-xl bg-white dark:bg-gray-800 border border-gold/30 text-xs"
        />
        <button
          type="submit"
          disabled={replying || !input.trim()}
          aria-label="Send message"
          className="px-4 py-3 rounded-xl bg-saffron text-white flex items-center justify-center disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
