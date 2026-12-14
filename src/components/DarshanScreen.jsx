import React, { useState } from 'react';
import { Eye, Play, ExternalLink, X, Image as ImageIcon } from 'lucide-react';
import { IMAGEKIT_URL_ENDPOINT, resolveImageKitUrl } from '../config/imagekit';

function getYoutubeEmbedUrl(url) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1);
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return `https://www.youtube.com/embed/${v}`;
      if (parsed.pathname.startsWith('/live/')) {
        const id = parsed.pathname.split('/live/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (parsed.pathname.startsWith('/embed/')) return url;
    }
  } catch {
    return null;
  }
  return null;
}

export default function DarshanScreen({ darshanConfig, onOpenAdmin }) {
  const [selectedMedia, setSelectedMedia] = useState(null);
  const liveStreamUrl = darshanConfig?.liveStreamUrl || '';
  const liveStreamTitle = darshanConfig?.liveStreamTitle || 'Live Temple Darshan';
  const mediaItems = darshanConfig?.mediaItems || [];
  const embedUrl = getYoutubeEmbedUrl(liveStreamUrl);

  const hasContent = Boolean(liveStreamUrl || mediaItems.length > 0);

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Eye className="w-5 h-5 text-saffron" />
          <h2 className="text-lg font-bold">Digital Darshan</h2>
        </div>
        {onOpenAdmin && (
          <button
            onClick={onOpenAdmin}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gold/30 text-saffron"
          >
            Manage Media
          </button>
        )}
      </div>

      {!hasContent ? (
        <div className="p-6 rounded-2xl bg-white dark:bg-gray-800 border border-gold/20 text-center space-y-3">
          <Eye className="w-10 h-10 text-saffron mx-auto" />
          <h3 className="font-bold text-sm">Awaiting Darshan Media</h3>
          <p className="text-xs opacity-75">
            Authorized temple photographs, aarti videos, and live darshan streams added from the Admin Control panel
            will appear here.
          </p>
          {IMAGEKIT_URL_ENDPOINT && (
            <p className="text-[11px] text-saffron">
              ImageKit.io ready: <code>{IMAGEKIT_URL_ENDPOINT}</code>
            </p>
          )}
        </div>
      ) : (
        <>
          {liveStreamUrl && (
            <div className="rounded-2xl overflow-hidden bg-white dark:bg-gray-800 border border-gold/25 shadow-sm">
              <div className="px-4 py-3 flex items-center justify-between border-b border-gold/15">
                <span className="font-semibold text-sm flex items-center gap-2">
                  <Play className="w-4 h-4 text-saffron" /> {liveStreamTitle}
                </span>
                <a
                  href={liveStreamUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-saffron inline-flex items-center gap-1 hover:underline"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              {embedUrl ? (
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={embedUrl}
                    title={liveStreamTitle}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="p-4 text-xs">
                  <a
                    href={liveStreamUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-saffron text-white font-semibold"
                  >
                    <Play className="w-4 h-4" /> Watch Live Stream
                  </a>
                </div>
              )}
            </div>
          )}

          {mediaItems.length > 0 && (
            <div className="space-y-2">
              <h3 className="font-semibold text-sm flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-saffron" /> Temple Gallery
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {mediaItems.map((item) => {
                  const thumbUrl = resolveImageKitUrl(item.url, { type: item.type, width: 600 });
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedMedia(item)}
                      className="text-left rounded-xl overflow-hidden bg-white dark:bg-gray-800 border border-gold/20 shadow-sm hover:border-saffron transition"
                    >
                      {item.type === 'video' ? (
                        <div className="h-28 bg-gray-900 flex items-center justify-center text-white">
                          <Play className="w-8 h-8 text-saffron" />
                        </div>
                      ) : (
                        <img
                          src={thumbUrl}
                          alt={item.title}
                          className="w-full h-28 object-cover"
                          loading="lazy"
                        />
                      )}
                      <p className="p-2 text-xs font-medium truncate">{item.title}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {selectedMedia && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl max-w-md w-full overflow-hidden border border-gold/30">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gold/15">
              <span className="font-semibold text-sm truncate">{selectedMedia.title}</span>
              <button
                type="button"
                onClick={() => setSelectedMedia(null)}
                aria-label="Close Preview"
                className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3">
              {selectedMedia.type === 'video' ? (
                <video
                  src={resolveImageKitUrl(selectedMedia.url, { type: 'video' })}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full rounded-xl max-h-[60vh]"
                />
              ) : (
                <img
                  src={resolveImageKitUrl(selectedMedia.url, { type: 'image', width: 1200 })}
                  alt={selectedMedia.title}
                  className="w-full rounded-xl max-h-[60vh] object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
