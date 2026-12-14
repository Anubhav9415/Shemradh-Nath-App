import React from 'react';
import { ArrowLeft, Info, MapPin, Phone, User, ExternalLink, Shield } from 'lucide-react';

export default function TempleInfoScreen({ templeInfo, onBack, onOpenAdmin }) {
  const hasInfo = Boolean(
    templeInfo &&
      (templeInfo.address ||
        templeInfo.history ||
        templeInfo.guidelines ||
        templeInfo.priestName ||
        templeInfo.priestPhone)
  );

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            aria-label="Back to Home"
            className="touch-target p-2 rounded-xl bg-white dark:bg-gray-800 border border-gold/20"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-lg font-bold">{templeInfo?.templeName || 'Official Temple Information'}</h2>
        </div>
        {onOpenAdmin && (
          <button
            onClick={onOpenAdmin}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gold/30 text-saffron"
          >
            Edit
          </button>
        )}
      </div>

      {!hasInfo ? (
        <div className="rounded-2xl p-5 bg-white dark:bg-gray-800 border border-gold/20 space-y-3 text-sm">
          <div className="flex items-center gap-2 text-saffron font-semibold">
            <Info className="w-4 h-4" /> Pending Official Details
          </div>
          <p className="text-xs opacity-80 leading-relaxed">
            Temple history, official address, priest introduction, and visitor guidelines are synced from Firestore (
            <code>temple_info/main</code>). Use the Admin Control panel (Shield icon) to publish them.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(templeInfo.address || templeInfo.mapsUrl) && (
            <div className="rounded-2xl p-4 bg-white dark:bg-gray-800 border border-gold/20 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <MapPin className="w-4 h-4 text-saffron" /> Location
              </div>
              {templeInfo.address && <p className="opacity-85 leading-relaxed">{templeInfo.address}</p>}
              {templeInfo.mapsUrl && (
                <a
                  href={templeInfo.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-saffron font-semibold hover:underline"
                >
                  Open in Google Maps <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {templeInfo.history && (
            <div className="rounded-2xl p-4 bg-white dark:bg-gray-800 border border-gold/20 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Info className="w-4 h-4 text-saffron" /> Temple History & Significance
              </div>
              <p className="opacity-85 leading-relaxed whitespace-pre-line">{templeInfo.history}</p>
            </div>
          )}

          {templeInfo.guidelines && (
            <div className="rounded-2xl p-4 bg-white dark:bg-gray-800 border border-gold/20 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Shield className="w-4 h-4 text-saffron" /> Visitor Guidelines
              </div>
              <p className="opacity-85 leading-relaxed whitespace-pre-line">{templeInfo.guidelines}</p>
            </div>
          )}

          {(templeInfo.priestName || templeInfo.priestPhone || templeInfo.priestWhatsapp) && (
            <div className="rounded-2xl p-4 bg-white dark:bg-gray-800 border border-gold/20 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <User className="w-4 h-4 text-saffron" /> Temple Priest Contact
              </div>
              {templeInfo.priestName && <p className="font-medium">{templeInfo.priestName}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                {templeInfo.priestPhone && (
                  <a
                    href={`tel:${templeInfo.priestPhone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-saffron text-white font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call {templeInfo.priestPhone}
                  </a>
                )}
                {templeInfo.priestWhatsapp && (
                  <a
                    href={`https://wa.me/${templeInfo.priestWhatsapp.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-green-500 text-green-700 dark:text-green-400 font-semibold"
                  >
                    WhatsApp <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
