'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Eraser, Loader2, RotateCcw, X } from 'lucide-react';
import {
  COLOR_PALETTE,
  TILE_COLORS,
  formatFullDateLabel,
  getTileSurfaceClass,
  parseIsoDate,
} from '@/lib/calendar-utils';
import type { AtelierTheme, CalendarEntry, DayColor, TileColor } from '@/types/calendar';
import { emitColorShockwave } from './ambient-wave-canvas';

interface DayEditorModalProps {
  date: string;
  entry?: CalendarEntry;
  theme: AtelierTheme;
  onSave: (date: string, payload: { color: DayColor; note: string }) => Promise<boolean>;
  onClose: () => void;
}

type SaveFeedback =
  | { state: 'idle'; label: string }
  | { state: 'dirty'; label: string }
  | { state: 'saving'; label: string }
  | { state: 'saved'; label: string }
  | { state: 'error'; label: string };

export function DayEditorModal({ date, entry, theme, onSave, onClose }: DayEditorModalProps) {
  const [noteDraft, setNoteDraft] = useState(entry?.note ?? '');
  const [savedNote, setSavedNote] = useState(entry?.note ?? '');
  const [selectedColor, setSelectedColor] = useState<DayColor>(entry?.color ?? null);
  const [flipNonceBySwatch, setFlipNonceBySwatch] = useState<Record<string, number>>({});
  const [heroFlipNonce, setHeroFlipNonce] = useState(0);
  const [feedback, setFeedback] = useState<SaveFeedback>({ state: 'idle', label: 'Ready' });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const noteDraftRef = useRef(noteDraft);
  const selectedColorRef = useRef(selectedColor);
  const savedNoteRef = useRef(savedNote);

  useEffect(() => {
    noteDraftRef.current = noteDraft;
  }, [noteDraft]);

  useEffect(() => {
    selectedColorRef.current = selectedColor;
  }, [selectedColor]);

  useEffect(() => {
    savedNoteRef.current = savedNote;
  }, [savedNote]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 90);
    return () => window.clearTimeout(timer);
  }, []);

  const persist = useCallback(
    async (nextColor: DayColor, nextNote: string, feedbackLabel = 'Saved') => {
      setFeedback({ state: 'saving', label: 'Saving…' });
      const ok = await onSave(date, { color: nextColor, note: nextNote });
      if (ok) {
        setSavedNote(nextNote);
        setFeedback({ state: 'saved', label: feedbackLabel });
      } else {
        setFeedback({ state: 'error', label: 'Save failed — retry' });
      }
      return ok;
    },
    [date, onSave]
  );

  const handleClose = useCallback(() => {
    const currentNote = noteDraftRef.current;
    if (currentNote !== savedNoteRef.current) {
      void onSave(date, { color: selectedColorRef.current, note: currentNote });
    }
    onClose();
  }, [date, onClose, onSave]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleClose]);

  const handleSelectColor = async (nextColor: DayColor) => {
    const swatchKey = nextColor ?? 'white';
    setSelectedColor(nextColor);
    setHeroFlipNonce((n) => n + 1);
    setFlipNonceBySwatch((prev) => ({
      ...prev,
      [swatchKey]: (prev[swatchKey] ?? 0) + 1,
    }));

    if (nextColor !== null) {
      emitColorShockwave(nextColor);
    }

    await persist(
      nextColor,
      noteDraftRef.current,
      nextColor === null ? 'Reset to Pearl' : `Set ${COLOR_PALETTE[nextColor].shortLabel}`
    );
  };

  const handleSaveNote = async () => {
    await persist(selectedColorRef.current, noteDraftRef.current, 'Saved note');
  };

  const handleClearEntry = async () => {
    setSelectedColor(null);
    setNoteDraft('');
    setHeroFlipNonce((n) => n + 1);
    setFlipNonceBySwatch((prev) => ({ ...prev, white: (prev.white ?? 0) + 1 }));
    await persist(null, '', 'Cleared day');
  };

  const handleTextareaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      void handleSaveNote();
    }
  };

  const isObsidian = theme === 'obsidian';
  const parsed = parseIsoDate(date);
  const fullDateLabel = formatFullDateLabel(date);
  const activeColorKey: TileColor | 'white' = selectedColor ?? 'white';
  const activeMeta = COLOR_PALETTE[activeColorKey];
  const heroJewelClass = getTileSurfaceClass(activeColorKey, theme);
  const isDirty = noteDraft !== savedNote;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        onClick={handleClose}
        className={`backdrop-reveal fixed inset-0 backdrop-blur-md ${
          isObsidian ? 'bg-[#05030c]/75' : 'bg-[#0F172A]/25'
        }`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="day-editor-title"
        className={`modal-reveal relative z-10 w-full max-w-lg overflow-hidden rounded-3xl p-6 sm:p-7 ${
          isObsidian ? 'glass-obsidian text-white' : 'glass-alabaster text-[#0F172A]'
        }`}
      >
        {/* Soft jewel ambient halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full blur-3xl transition-colors duration-300"
          style={{ backgroundColor: activeMeta.glowColor }}
        />

        {/* Header */}
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              key={heroFlipNonce}
              className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full font-serif text-xl font-semibold tabular-nums ${heroJewelClass} ${
                heroFlipNonce > 0 ? 'jewel-flip-y' : ''
              }`}
            >
              {activeColorKey !== 'white' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[1px] rounded-full bg-gradient-to-b from-white/35 via-transparent to-transparent"
                />
              )}
              <span className="relative z-10">{parsed?.day ?? ''}</span>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                    isObsidian
                      ? 'border-white/18 bg-white/[0.08] text-slate-200'
                      : 'border-white bg-white/85 text-[#334155]'
                  }`}
                >
                  {date}
                </span>
                <span className={`text-xs ${isObsidian ? 'text-slate-300' : 'text-[#334155]'}`}>
                  {activeMeta.label}
                </span>
              </div>
              <h2
                id="day-editor-title"
                className="mt-1 font-serif text-xl sm:text-2xl font-semibold tracking-tight leading-snug"
              >
                {fullDateLabel}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close day editor"
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
              isObsidian
                ? 'border-white/18 bg-white/[0.08] text-slate-200 hover:bg-white/18 hover:text-white'
                : 'border-white bg-white/80 text-[#334155] hover:bg-white hover:text-[#1E1B4B]'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 Glossy Circular Gradient Swatches + Pearl Reset */}
        <div className="relative mt-6">
          <div className="mb-3 flex items-center justify-between">
            <span
              className={`text-[11px] font-semibold uppercase tracking-widest ${
                isObsidian ? 'text-slate-300' : 'text-[#334155]'
              }`}
            >
              Jewel Palette
            </span>
            <span className={`text-[11px] ${isObsidian ? 'text-slate-300' : 'text-[#334155]'}`}>
              Tap to tint day
            </span>
          </div>

          <div className="grid grid-cols-5 gap-3">
            {TILE_COLORS.map((color) => {
              const meta = COLOR_PALETTE[color];
              const isSelected = selectedColor === color;
              const swatchFlip = flipNonceBySwatch[color] ?? 0;

              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => void handleSelectColor(color)}
                  className="group flex flex-col items-center gap-1.5 cursor-pointer focus:outline-none"
                >
                  <span
                    key={swatchFlip}
                    className={`relative flex h-12 w-12 items-center justify-center rounded-full transition-transform duration-150 ease-out group-hover:scale-110 group-active:scale-95 ${
                      meta.swatchClass
                    } ${swatchFlip > 0 ? 'jewel-flip-y' : ''} ${
                      isSelected
                        ? isObsidian
                          ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#120d26]'
                          : 'scale-110 ring-2 ring-[#1E1B4B]/80 ring-offset-2 ring-offset-white'
                        : 'opacity-90 group-hover:opacity-100'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[1.5px] rounded-full bg-gradient-to-b from-white/40 via-transparent to-transparent"
                    />
                    {isSelected && <Check className="relative z-10 h-4 w-4 stroke-[2.5]" />}
                  </span>
                  <span
                    className={`text-[11px] font-medium ${
                      isSelected
                        ? isObsidian
                          ? 'text-white'
                          : 'text-[#1E1B4B]'
                        : isObsidian
                          ? 'text-slate-300'
                          : 'text-[#334155]'
                    }`}
                  >
                    {meta.shortLabel}
                  </span>
                </button>
              );
            })}

            {/* Pearl (Default Reset) */}
            <button
              type="button"
              onClick={() => void handleSelectColor(null)}
              className="group flex flex-col items-center gap-1.5 cursor-pointer focus:outline-none"
            >
              <span
                key={flipNonceBySwatch.white ?? 0}
                className={`relative flex h-12 w-12 items-center justify-center rounded-full transition-transform duration-150 ease-out group-hover:scale-110 group-active:scale-95 ${
                  COLOR_PALETTE.white.swatchClass
                } ${(flipNonceBySwatch.white ?? 0) > 0 ? 'jewel-flip-y' : ''} ${
                  selectedColor === null
                    ? isObsidian
                      ? 'scale-110 ring-2 ring-amber-300 ring-offset-2 ring-offset-[#120d26]'
                      : 'scale-110 ring-2 ring-[#1E1B4B]/75 ring-offset-2 ring-offset-white'
                    : 'opacity-90 group-hover:opacity-100'
                }`}
              >
                {selectedColor === null ? (
                  <Check className="h-4 w-4 stroke-[2.5]" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5 opacity-70" />
                )}
              </span>
              <span
                className={`text-[11px] font-medium ${
                  selectedColor === null
                    ? isObsidian
                      ? 'text-white'
                      : 'text-[#1E1B4B]'
                    : isObsidian
                      ? 'text-slate-300'
                      : 'text-[#334155]'
                }`}
              >
                Pearl
              </span>
            </button>
          </div>
        </div>

        {/* Journal Note Editor */}
        <div className="relative mt-6">
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="daily-note-textarea"
              className={`text-[11px] font-semibold uppercase tracking-widest ${
                isObsidian ? 'text-slate-300' : 'text-[#334155]'
              }`}
            >
              Daily Journal
            </label>

            <div className="flex items-center gap-1.5 text-[11px] font-medium">
              {feedback.state === 'saving' && (
                <span className="inline-flex items-center gap-1 text-violet-400">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {feedback.label}
                </span>
              )}
              {feedback.state === 'saved' && !isDirty && (
                <span
                  className={`inline-flex items-center gap-1 ${
                    isObsidian ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  <Check className="h-3 w-3" />
                  {feedback.label}
                </span>
              )}
              {feedback.state === 'error' && (
                <span className="text-rose-500">{feedback.label}</span>
              )}
              {isDirty && feedback.state !== 'saving' && (
                <span className={isObsidian ? 'text-amber-300' : 'text-amber-700'}>
                  Unsaved edits
                </span>
              )}
            </div>
          </div>

          <textarea
            id="daily-note-textarea"
            ref={textareaRef}
            value={noteDraft}
            onChange={(event) => {
              setNoteDraft(event.target.value);
              setFeedback({ state: 'dirty', label: 'Editing' });
            }}
            onKeyDown={handleTextareaKeyDown}
            rows={5}
            maxLength={5000}
            placeholder="Record a moment, intention, or reflection for this day…"
            className={`w-full resize-none rounded-2xl border px-4 py-3 text-sm leading-relaxed focus:outline-none focus:ring-2 ${
              isObsidian
                ? 'border-white/16 bg-[#070414]/65 text-slate-100 placeholder:text-slate-400 focus:border-violet-400/60 focus:ring-violet-500/25'
                : 'border-white bg-white/80 text-[#1E1B4B] placeholder:text-[#334155]/60 focus:border-violet-400 focus:ring-violet-300/35'
            }`}
          />

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleClearEntry()}
                disabled={selectedColor === null && noteDraft.trim().length === 0}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                  isObsidian
                    ? 'border-white/16 bg-white/[0.06] text-slate-200 hover:border-rose-400/45 hover:bg-rose-500/18 hover:text-rose-200'
                    : 'border-white bg-white/80 text-[#334155] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" />
                Reset Day
              </button>
              <span
                className={`hidden sm:inline text-[11px] ${
                  isObsidian ? 'text-slate-400' : 'text-[#334155]/75'
                }`}
              >
                Ctrl/Cmd + Enter to save
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className={`rounded-full border px-4 py-2 text-xs font-medium transition cursor-pointer ${
                  isObsidian
                    ? 'border-white/16 bg-white/[0.06] text-slate-200 hover:bg-white/14 hover:text-white'
                    : 'border-white bg-white/80 text-[#334155] hover:bg-white hover:text-[#1E1B4B]'
                }`}
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => void handleSaveNote()}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-sm transition-transform duration-150 hover:scale-[1.03] active:scale-95 cursor-pointer ${
                  isObsidian
                    ? 'bg-white text-slate-950 hover:bg-violet-50'
                    : 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
                }`}
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                Save Note
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
