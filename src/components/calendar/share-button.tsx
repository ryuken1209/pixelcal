'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import type { AtelierTheme } from '@/types/calendar';

interface ShareButtonProps {
  theme: AtelierTheme;
}

function copyWithFallbackTextarea(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '0';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

export function ShareButton({ theme }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  const isObsidian = theme === 'obsidian';

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerCopiedFeedback = () => {
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 2000);
  };

  const handleShare = async () => {
    const shareUrl = window.location.origin;
    const isMobileOrTouch =
      window.matchMedia('(pointer: coarse)').matches ||
      /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

    if (isMobileOrTouch && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'PixelCal — 3D Millennium Calendar',
          text: 'Track your days in 3D across 2000–3000 with PixelCal:',
          url: shareUrl,
        });
        triggerCopiedFeedback();
        return;
      } catch {
        // Fall back to clipboard copy if native share was canceled or unavailable
      }
    }

    let success = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(shareUrl);
        success = true;
      } catch {
        success = copyWithFallbackTextarea(shareUrl);
      }
    } else {
      success = copyWithFallbackTextarea(shareUrl);
    }

    if (success) {
      triggerCopiedFeedback();
    }
  };

  const baseClass = isObsidian
    ? 'border-white/18 bg-white/[0.08] text-slate-100 hover:bg-white/14 shadow-[inset_1px_1px_0_rgba(253,164,175,0.18)]'
    : 'border-white bg-white/85 text-[#0F172A] hover:bg-white shadow-[inset_1px_1px_0_rgba(255,255,255,1),0_4px_14px_rgba(15,23,42,0.08)]';

  const copiedClass = isObsidian
    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100 ring-2 ring-emerald-400/50 shadow-[0_0_20px_rgba(16,185,129,0.45)]'
    : 'border-emerald-400 bg-emerald-50/95 text-emerald-950 ring-2 ring-emerald-400/60 shadow-[0_0_18px_rgba(16,185,129,0.3)]';

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      aria-label="Share PixelCal link"
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-xl transition-all duration-150 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
        copied ? copiedClass : baseClass
      }`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400 stroke-[2.5]" />
          <span>Link Copied!</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}
