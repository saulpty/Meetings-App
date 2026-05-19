'use client';

import React, { useState, useEffect } from 'react';
import { useLoadAction, useMutateAction } from '@uibakery/data';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, FileText, AlertCircle, Loader2, X, Plus, ChevronDown, ChevronUp, Lock, ArrowRight } from 'lucide-react';
import getMeetingNotesAction from '@/actions/getMeetingNotes';
import getMeetingBriefAction from '@/actions/getMeetingBrief';
import saveMeetingNoteAction from '@/actions/saveMeetingNote';
import updateMeetingNoteAction from '@/actions/updateMeetingNote';
import deleteMeetingNoteAction from '@/actions/deleteMeetingNote';
import saveMeetingNotesBriefAction from '@/actions/saveMeetingNotesBrief';
import parseTranscriptAIAction from '@/actions/parseTranscriptAI';
import lockMeetingAction from '@/actions/lockMeeting';

const SECTION_DEFS = [
  { key: 'headcount',              label: 'Headcount',           group: 'Personnel' },
  { key: 'available_seats',        label: 'Available Seats',     group: 'Personnel' },
  { key: 'new_hires',              label: 'New Hires',           group: 'Personnel' },
  { key: 'vacancies',              label: 'Vacancies',           group: 'Personnel' },
  { key: 'pto_leave',              label: 'PTO / Leave',         group: 'Personnel' },
  { key: 'milestones',             label: 'Milestones',          group: 'Personnel' },
  { key: 'personnel_active_cases', label: 'Active Cases',        group: 'Personnel' },
  { key: 'office_operations',      label: 'Office Operations',   group: 'Operations' },
  { key: 'budget_spend',           label: 'Budget / Spend',      group: 'Finance' },
  { key: 'hr_compliance',          label: 'HR & Compliance',     group: 'HR' },
  { key: 'quarterly_tim',          label: 'Quarterly — Tim',     group: 'Quarterly' },
  { key: 'quarterly_saul',         label: 'Quarterly — Saul',    group: 'Quarterly' },
  { key: 'quarterly_marcela',      label: 'Quarterly — Marcela', group: 'Quarterly' },
  { key: 'quarterly_arelis',       label: 'Quarterly — Arelis',  group: 'Quarterly' },
  { key: 'other',                  label: 'Other Notes',         group: 'Other' },
];

const SECTION_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  Personnel:  { bg: 'bg-violet-100', text: 'text-violet-700', dot: 'bg-violet-500' },
  Operations: { bg: 'bg-sky-100',    text: 'text-sky-700',    dot: 'bg-sky-500'    },
  Finance:    { bg: 'bg-emerald-100',text: 'text-emerald-700',dot: 'bg-emerald-500' },
  HR:         { bg: 'bg-rose-100',   text: 'text-rose-700',   dot: 'bg-rose-500'   },
  Quarterly:  { bg: 'bg-amber-100',  text: 'text-amber-700',  dot: 'bg-amber-500'  },
  Other:      { bg: 'bg-gray-100',   text: 'text-gray-600',   dot: 'bg-gray-400'   },
};

function secLabel(key: string) { return SECTION_DEFS.find(s => s.key === key)?.label ?? key; }
function secGroup(key: string) { return SECTION_DEFS.find(s => s.key === key)?.group ?? 'Other'; }
function secColor(key: string) { return SECTION_COLORS[secGroup(key)] ?? SECTION_COLORS['Other']; }

type NoteItem = { id: number; meeting_id: number; section: string; content: string; order_index: number };
type Props    = { meetingId: number; readOnly?: boolean; onLocked?: () => void };

export default function MeetingNotesPanel({ meetingId, readOnly = false, onLocked }: Props) {
  const [isOpen, setIsOpen]       = useState(false);
  const [transcript, setTranscript] = useState('');
  const [notes, setNotes]         = useState<NoteItem[]>([]);
  const [parsing, setParsing]       = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [locking, setLocking]       = useState(false);
  const [locked, setLocked]         = useState(false);

  const [notesData, notesLoading, , reloadNotes] = useLoadAction(
    getMeetingNotesAction, [meetingId], { meetingId }, { enabled: !!meetingId },
  );
  const [briefData] = useLoadAction(
    getMeetingBriefAction, [meetingId], { meetingId }, { enabled: !!meetingId },
  );

  const [mutateLock]           = useMutateAction(lockMeetingAction);
  const [mutateSaveNote]       = useMutateAction(saveMeetingNoteAction);
  const [mutateUpdateNote]     = useMutateAction(updateMeetingNoteAction);
  const [mutateDeleteNote]     = useMutateAction(deleteMeetingNoteAction);
  const [mutateSaveBrief]      = useMutateAction(saveMeetingNotesBriefAction);
  const [mutateParseTranscript] = useMutateAction(parseTranscriptAIAction);

  useEffect(() => {
    if (Array.isArray(notesData)) setNotes(notesData as NoteItem[]);
  }, [notesData]);

  useEffect(() => {
    if (Array.isArray(briefData) && briefData[0]) {
      const row = briefData[0] as { notes_transcript?: string };
      setTranscript(row.notes_transcript ?? '');
    }
  }, [briefData]);

  const handleLock = async () => {
    if (locking || locked) return;
    setLocking(true);
    try {
      // Run save + lock in parallel — no need to wait for saveBrief before locking
      await Promise.all([
        mutateSaveBrief({ meetingId, notesTranscript: transcript, notesBrief: '' }),
        mutateLock({ id: meetingId }),
      ]);
      setLocking(false);
      setLocked(true);
      onLocked?.();
    } catch (e) {
      console.error('Lock error', e);
      setLocking(false);
    }
  };

  // Convert WEBVTT → "Speaker: text" plain lines
  function cleanTranscript(raw: string): string {
    const lines = raw.split('\n');
    const out: string[] = [];
    let speaker = '';
    for (const line of lines) {
      const t = line.trim();
      if (!t || t === 'WEBVTT' || /^NOTE/.test(t)) continue;
      const tsMatch = t.match(/^\d+:\d+.*-->\s*\d+:\d+[^(]*\(([^)]+)\)/);
      if (tsMatch) { speaker = tsMatch[1].split(' ')[0]; continue; }
      if (/^\d+$/.test(t)) continue;
      out.push(speaker ? `${speaker}: ${t}` : t);
    }
    return out.join('\n');
  }

  const handleParseTranscript = async () => {
    if (!transcript.trim()) return;
    setParsing(true);
    setParseError(null);
    try {
      const cleaned = cleanTranscript(transcript);
      const result = await mutateParseTranscript({ transcript: cleaned }) as { choices?: { message?: { content?: string } }[] } | null;
      const raw = result?.choices?.[0]?.message?.content ?? '';
      if (!raw) throw new Error('Empty response');
      const parsed = JSON.parse(raw) as { items?: { section: string; content: string }[] };
      const items = parsed.items ?? [];
      if (items.length === 0) throw new Error('No items');
      for (let i = 0; i < items.length; i++) {
        await mutateSaveNote({ meetingId, section: items[i].section, content: items[i].content, orderIndex: i });
      }
      await reloadNotes();
      await mutateSaveBrief({ meetingId, notesTranscript: transcript, notesBrief: '' });
    } catch (e) {
      console.error('Parse error', e);
      setParseError('Failed to parse transcript. Try again.');
    } finally {
      setParsing(false);
    }
  };

  const handleSectionChange = async (note: NoteItem, newSection: string) => {
    setNotes(prev => prev.map(n => n.id === note.id ? { ...n, section: newSection } : n));
    await mutateUpdateNote({ id: note.id, section: newSection, content: note.content });
  };

  const handleContentChange = (note: NoteItem, content: string) => {
    setNotes(prev => prev.map(n => n.id === note.id ? { ...n, content } : n));
  };

  const handleContentBlur = async (note: NoteItem) => {
    await mutateUpdateNote({ id: note.id, section: note.section, content: note.content });
  };

  const handleDeleteNote = async (id: number) => {
    setNotes(prev => prev.filter(n => n.id !== id));
    await mutateDeleteNote({ id });
  };

  const handleAddNote = async () => {
    const row = await mutateSaveNote({ meetingId, section: 'other', content: '', orderIndex: notes.length }) as NoteItem[];
    if (row?.[0]) setNotes(prev => [...prev, row[0]]);
  };

  // Group notes by section
  const grouped: Record<string, NoteItem[]> = {};
  for (const n of notes) {
    if (!grouped[n.section]) grouped[n.section] = [];
    grouped[n.section].push(n);
  }
  const sectionKeys = SECTION_DEFS.map(s => s.key).filter(k => grouped[k]?.length);
  const extraKeys   = Object.keys(grouped).filter(k => !SECTION_DEFS.find(s => s.key === k));
  const allKeys     = [...sectionKeys, ...extraKeys];

  return (
    <div className="rounded-xl border border-[rgb(226_228_240)] overflow-hidden bg-white shadow-[0_1px_6px_rgba(0,0,0,0.07)]">
      {/* Header */}
      <div
        className="flex items-center justify-between px-3.5 py-2.5 cursor-pointer select-none"
        style={{ background: 'linear-gradient(135deg, #0c2340 0%, #1565c0 100%)' }}
        onClick={() => setIsOpen(p => !p)}
      >
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-blue-200" />
          <span className="text-[13px] font-bold text-white tracking-wide">Post-Meeting Notes</span>
          <span className="text-[11px] text-blue-200 font-normal">· paste transcript, review &amp; assign</span>
          {notes.length > 0 && (
            <span className="text-[11px] font-semibold bg-white/20 text-white px-2 py-0.5 rounded-full">{notes.length}</span>
          )}
        </div>
        {isOpen ? <ChevronUp className="h-4 w-4 text-blue-200" /> : <ChevronDown className="h-4 w-4 text-blue-200" />}
      </div>

      {isOpen && (
        <div className="divide-y divide-[rgb(226_228_240)]">

          {/* Step 1 — Transcript */}
          <div className="p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">1</span>
                <span className="text-[12px] font-semibold text-foreground">Paste Meeting Transcript</span>
              </div>
              {!readOnly && (
                <button
                  onClick={handleParseTranscript}
                  disabled={parsing || !transcript.trim()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white transition-all disabled:opacity-50"
                  style={{ background: parsing ? '#64b5f6' : 'linear-gradient(135deg, #1565c0 0%, #42a5f5 100%)' }}
                >
                  {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  {parsing ? 'Parsing…' : 'Parse & Assign Sections'}
                </button>
              )}
            </div>
            <Textarea
              className="min-h-[80px] text-[12px] resize-y border-[rgb(226_228_240)] focus-visible:ring-blue-400 focus-visible:ring-1 bg-[rgb(246_247_251)] rounded-lg"
              placeholder="Paste your full meeting transcript here (supports WEBVTT format). AI will extract what each person said, committed to, or decided — and assign each item to the right section."
              value={transcript}
              onChange={e => setTranscript(e.target.value)}
              readOnly={readOnly}
            />
            {parseError && (
              <span className="flex items-center gap-1 text-[11px] text-red-600">
                <AlertCircle className="h-3.5 w-3.5" /> {parseError}
              </span>
            )}
          </div>

          {/* Step 2 — Review notes */}
          <div className="p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">2</span>
                <span className="text-[12px] font-semibold text-foreground">Review &amp; Assign Notes</span>
                <span className="text-[11px] text-muted-foreground">(reassign via dropdown)</span>
              </div>
              {!readOnly && (
                <button
                  onClick={handleAddNote}
                  className="flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-800 border border-blue-200 hover:border-blue-400 px-2 py-1 rounded-lg transition-colors"
                >
                  <Plus className="h-3 w-3" /> Add Note
                </button>
              )}
            </div>

            {notesLoading && (
              <div className="flex items-center gap-2 text-[12px] text-muted-foreground py-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading notes…
              </div>
            )}

            {!notesLoading && notes.length === 0 && (
              <p className="text-[12px] text-muted-foreground italic py-2">
                No notes yet — paste a transcript above and click Parse, or add manually.
              </p>
            )}

            {allKeys.length > 0 && (
              <div className="space-y-3">
                {allKeys.map(sectionKey => {
                  const color = secColor(sectionKey);
                  return (
                    <div key={sectionKey} className="rounded-lg overflow-hidden border border-[rgb(226_228_240)]">
                      <div className={`flex items-center gap-2 px-2.5 py-1.5 ${color.bg}`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${color.dot}`} />
                        <span className={`text-[11px] font-bold uppercase tracking-wider ${color.text}`}>{secLabel(sectionKey)}</span>
                        <span className={`text-[10px] ${color.text} opacity-70`}>{grouped[sectionKey]?.length ?? 0}</span>
                      </div>
                      <div className="divide-y divide-[rgb(240_241_248)]">
                        {(grouped[sectionKey] ?? []).map(note => (
                          <div key={note.id} className="flex items-start gap-2 p-2 group hover:bg-[rgb(246_247_251)]">
                            <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-2 ${color.dot}`} />
                            <div className="flex-1 space-y-1.5 min-w-0">
                              {!readOnly ? (
                                <Textarea
                                  className="min-h-[36px] text-[13px] leading-snug resize-none border-0 p-0 focus-visible:ring-0 bg-transparent rounded-none"
                                  value={note.content}
                                  onChange={e => handleContentChange(note, e.target.value)}
                                  onBlur={() => handleContentBlur(note)}
                                />
                              ) : (
                                <p className="text-[13px] leading-snug text-foreground py-0.5">{note.content}</p>
                              )}
                              {!readOnly && (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] text-muted-foreground">Section:</span>
                                  <Select value={note.section} onValueChange={v => handleSectionChange(note, v)}>
                                    <SelectTrigger className="h-6 text-[11px] border-[rgb(226_228_240)] bg-white w-auto min-w-[140px] px-2 py-0 rounded-md">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {SECTION_DEFS.map(s => (
                                        <SelectItem key={s.key} value={s.key} className="text-[12px]">{s.label}</SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                              )}
                            </div>
                            {!readOnly && (
                              <button
                                onClick={() => handleDeleteNote(note.id)}
                                className="opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-red-500 transition-all flex-shrink-0 mt-0.5"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 3 — Lock & advance */}
          {!readOnly && (
            <div className="p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">3</span>
                  <span className="text-[12px] font-semibold text-foreground">Lock &amp; Move to Next Week</span>
                  <span className="text-[11px] text-muted-foreground">· saves notes and marks meeting complete</span>
                </div>
                <button
                  onClick={handleLock}
                  disabled={locking || locked}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white transition-all disabled:opacity-60"
                  style={{ background: locked ? '#16a34a' : locking ? '#64b5f6' : 'linear-gradient(135deg, #0c2340 0%, #1565c0 100%)' }}
                >
                  {locking ? (
                    <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Locking…</>
                  ) : locked ? (
                    <><Lock className="h-3.5 w-3.5" /> Locked — Moving…</>
                  ) : (
                    <><Lock className="h-3.5 w-3.5" /> Lock &amp; Go Next Week <ArrowRight className="h-3.5 w-3.5" /></>
                  )}
                </button>
              </div>
              {locked && (
                <p className="text-[11px] text-green-600 mt-2 flex items-center gap-1">
                  <Lock className="h-3 w-3" /> Meeting locked. Navigating to next week…
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
