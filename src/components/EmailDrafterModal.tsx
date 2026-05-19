'use client';

import React, { useState, useEffect } from 'react';
import { useLoadAction, useMutateAction } from '@uibakery/data';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import getAllMeetingNotesAction from '@/actions/getAllMeetingNotes';
import getMeetingsAction from '@/actions/getMeetings';
import draftEmailAIAction from '@/actions/draftEmailAI';
import { formatMeetingDate, formatShortDate } from '@/lib/dateUtils';
import {
  X, Mail, Sparkles, Copy, Check, Loader2, ChevronDown, ChevronRight,
  CalendarDays, FileText, User, MessageSquare,
} from 'lucide-react';

type Meeting  = { id: number; meeting_date: string; status: string };
type NoteRow  = { id: number; meeting_id: number; section: string; content: string; order_index: number; meeting_date: string };

const SECTION_DEFS = [
  { key: 'headcount',              label: 'Headcount' },
  { key: 'available_seats',        label: 'Available Seats' },
  { key: 'new_hires',              label: 'New Hires' },
  { key: 'vacancies',              label: 'Vacancies' },
  { key: 'pto_leave',              label: 'PTO / Leave' },
  { key: 'milestones',             label: 'Milestones' },
  { key: 'personnel_active_cases', label: 'Active Cases' },
  { key: 'office_operations',      label: 'Office Operations' },
  { key: 'budget_spend',           label: 'Budget / Spend' },
  { key: 'hr_compliance',          label: 'HR & Compliance' },
  { key: 'quarterly_tim',          label: 'Quarterly — Tim' },
  { key: 'quarterly_saul',         label: 'Quarterly — Saul' },
  { key: 'quarterly_marcela',      label: 'Quarterly — Marcela' },
  { key: 'quarterly_arelis',       label: 'Quarterly — Arelis' },
  { key: 'other',                  label: 'Other Notes' },
];

const EMAIL_TYPES = [
  { key: 'followup',   label: 'Follow-up Summary',       icon: '📋', desc: 'Decisions + action items for all attendees' },
  { key: 'individual', label: 'Individual Action Items',  icon: '👤', desc: 'Targeted email to one person with their commitments' },
  { key: 'hr',         label: 'HR / Disciplinary Notice', icon: '⚠️', desc: 'Formal tone, based on Active Cases or HR notes' },
  { key: 'agenda',     label: 'Next Meeting Preview',     icon: '📅', desc: 'Send upcoming agenda to the team before Thursday' },
  { key: 'custom',     label: 'Custom',                   icon: '✍️', desc: 'Describe what you need in your own words' },
];

const TEAM_MEMBERS = ['Saul Fallembaum', 'Tim Moore', 'Marcela Gordon', 'Arelis', 'Jesse', 'All Team'];

type Props = { open: boolean; onClose: () => void; defaultMeetingId?: number };

export default function EmailDrafterModal({ open, onClose, defaultMeetingId }: Props) {
  // Data
  const [meetingsData] = useLoadAction(getMeetingsAction, [], {});
  const [allNotesData, allNotesLoading] = useLoadAction(getAllMeetingNotesAction, [], {});
  const [mutateDraft, drafting] = useMutateAction(draftEmailAIAction);

  // Step: 'select' | 'compose' | 'result'
  const [step, setStep] = useState<'select' | 'compose' | 'result'>('select');

  // Selection state
  const [selectedMeetingIds, setSelectedMeetingIds] = useState<Set<number>>(new Set());
  const [selectedNoteIds, setSelectedNoteIds]       = useState<Set<number>>(new Set());
  const [expandedMeetings, setExpandedMeetings]     = useState<Set<number>>(new Set());

  // Compose state
  const [emailType, setEmailType]     = useState('followup');
  const [recipient, setRecipient]     = useState('All Team');
  const [customPrompt, setCustomPrompt] = useState('');

  // Result state
  const [draft, setDraft]   = useState('');
  const [copied, setCopied] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const meetings: Meeting[] = (Array.isArray(meetingsData) ? meetingsData as Meeting[] : [])
    .filter(m => m.status === 'past');
  const allNotes: NoteRow[] = Array.isArray(allNotesData) ? allNotesData as NoteRow[] : [];

  // Pre-select default meeting
  useEffect(() => {
    if (!open) return;
    setStep('select');
    setDraft('');
    setGenError(null);
    if (defaultMeetingId) {
      setSelectedMeetingIds(new Set([defaultMeetingId]));
      setExpandedMeetings(new Set([defaultMeetingId]));
      // Auto-select all notes for that meeting
      const ids = allNotes.filter(n => n.meeting_id === defaultMeetingId).map(n => n.id);
      setSelectedNoteIds(new Set(ids));
    } else {
      setSelectedMeetingIds(new Set());
      setSelectedNoteIds(new Set());
      setExpandedMeetings(new Set());
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultMeetingId]);

  // Auto-select / deselect notes when meeting toggled
  const toggleMeeting = (id: number) => {
    const next = new Set(selectedMeetingIds);
    const nextNotes = new Set(selectedNoteIds);
    const meetingNoteIds = allNotes.filter(n => n.meeting_id === id).map(n => n.id);
    if (next.has(id)) {
      next.delete(id);
      meetingNoteIds.forEach(nid => nextNotes.delete(nid));
    } else {
      next.add(id);
      meetingNoteIds.forEach(nid => nextNotes.add(nid));
      setExpandedMeetings(prev => new Set([...prev, id]));
    }
    setSelectedMeetingIds(next);
    setSelectedNoteIds(nextNotes);
  };

  const toggleNote = (id: number) => {
    const next = new Set(selectedNoteIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setSelectedNoteIds(next);
  };

  const toggleExpand = (id: number) => {
    setExpandedMeetings(prev => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const selectedNotes = allNotes.filter(n => selectedNoteIds.has(n.id));

  const buildPrompt = (): string => {
    const dateMap: Record<number, string> = {};
    meetings.forEach(m => { dateMap[m.id] = formatShortDate(m.meeting_date); });

    const notesByMeeting: Record<number, NoteRow[]> = {};
    for (const n of selectedNotes) {
      if (!notesByMeeting[n.meeting_id]) notesByMeeting[n.meeting_id] = [];
      notesByMeeting[n.meeting_id].push(n);
    }

    const notesBlock = Object.entries(notesByMeeting).map(([mid, notes]) => {
      const date = dateMap[Number(mid)] ?? `Meeting ${mid}`;
      const lines = notes.map(n => {
        const secLabel = SECTION_DEFS.find(s => s.key === n.section)?.label ?? n.section;
        return `  [${secLabel}] ${n.content}`;
      }).join('\n');
      return `### Meeting: ${date}\n${lines}`;
    }).join('\n\n');

    const recipientLine = recipient !== 'All Team' ? `Recipient: ${recipient}` : 'Recipients: All team members';

    if (emailType === 'custom') {
      return `${recipientLine}\n\nInstruction: ${customPrompt}\n\nMeeting notes to base this on:\n${notesBlock}`;
    }

    const typeInstructions: Record<string, string> = {
      followup:   `Write a professional follow-up summary email covering the key decisions, outcomes, and action items from the meeting(s). Each action item should name the responsible person and any deadline mentioned.`,
      individual: `Write a focused email addressed specifically to ${recipient} listing only their personal action items and commitments from these meeting notes. Be direct and clear about what they need to do and by when.`,
      hr:         `Write a formal HR communication based on the active cases and HR & compliance notes. Use professional, neutral language appropriate for HR documentation. Be specific about the situation, expectations, and any required actions.`,
      agenda:     `Write a pre-meeting email to the team previewing the key topics to be discussed, based on the outcomes from the previous meeting(s). Frame it as "heading into our next meeting" with open items that need follow-up.`,
    };

    return `${recipientLine}\nEmail type: ${EMAIL_TYPES.find(e => e.key === emailType)?.label}\n\n${typeInstructions[emailType] ?? ''}\n\nMeeting notes:\n${notesBlock}`;
  };

  const handleGenerate = async () => {
    setGenError(null);
    try {
      const prompt = buildPrompt();
      const result = await mutateDraft({ prompt }) as { choices?: { message?: { content?: string } }[] } | null;
      const content = result?.choices?.[0]?.message?.content ?? '';
      if (!content) throw new Error('Empty response');
      setDraft(content);
      setStep('result');
    } catch (e) {
      console.error('Email draft error', e);
      setGenError('Failed to generate. Check your OpenAI connection.');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(draft).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl mx-4 flex flex-col overflow-hidden" style={{ maxHeight: '90vh' }}>

        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgb(226_228_240)] flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #0c2340 0%, #1565c0 100%)' }}>
              <Mail className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">AI Email Drafter</h2>
              <p className="text-xs text-muted-foreground">Select meeting notes → configure → generate</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-[rgb(246_247_251)] transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-0 px-6 pt-3 pb-0 flex-shrink-0">
          {(['select', 'compose', 'result'] as const).map((s, i) => (
            <React.Fragment key={s}>
              <button
                onClick={() => { if (s === 'select' || (s === 'compose' && step === 'result')) setStep(s); }}
                className={`text-[11px] font-semibold px-3 py-1 rounded-full transition-colors ${
                  step === s ? 'bg-[#7c4dff] text-white' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {i + 1}. {s === 'select' ? 'Select Notes' : s === 'compose' ? 'Configure' : 'Draft'}
              </button>
              {i < 2 && <ChevronRight className="h-3 w-3 text-muted-foreground mx-1 flex-shrink-0" />}
            </React.Fragment>
          ))}
          {selectedNoteIds.size > 0 && (
            <span className="ml-auto text-[11px] font-medium text-[#7c4dff] bg-[rgb(124_77_255_/_0.08)] px-2 py-0.5 rounded-full">
              {selectedNoteIds.size} notes selected
            </span>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">

          {/* ── STEP 1: Select notes ── */}
          {step === 'select' && (
            <ScrollArea className="h-full px-6 py-4">
              {allNotesLoading ? (
                <div className="flex items-center gap-2 py-8 justify-center text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading meeting history…
                </div>
              ) : meetings.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No past meetings found.</p>
              ) : (
                <div className="space-y-2">
                  {meetings.map(m => {
                    const mNotes = allNotes.filter(n => n.meeting_id === m.id);
                    const isSelected = selectedMeetingIds.has(m.id);
                    const isExpanded = expandedMeetings.has(m.id);
                    const selectedCount = mNotes.filter(n => selectedNoteIds.has(n.id)).length;

                    // Group notes by section for display
                    const grouped: Record<string, NoteRow[]> = {};
                    for (const n of mNotes) {
                      if (!grouped[n.section]) grouped[n.section] = [];
                      grouped[n.section].push(n);
                    }

                    return (
                      <div key={m.id} className={`rounded-xl border transition-all ${isSelected ? 'border-[#7c4dff] shadow-[0_0_0_2px_rgba(124,77,255,0.15)]' : 'border-[rgb(226_228_240)]'} bg-white overflow-hidden`}>
                        {/* Meeting row */}
                        <div className="flex items-center gap-3 px-4 py-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleMeeting(m.id)}
                            className="w-4 h-4 rounded accent-[#7c4dff] cursor-pointer flex-shrink-0"
                          />
                          <CalendarDays className="h-3.5 w-3.5 text-[#7c4dff] flex-shrink-0" />
                          <span className="text-sm font-semibold text-foreground flex-1">{formatMeetingDate(m.meeting_date)}</span>
                          {selectedCount > 0 && (
                            <span className="text-[10px] font-semibold text-[#7c4dff] bg-[rgb(124_77_255_/_0.08)] px-2 py-0.5 rounded-full">
                              {selectedCount}/{mNotes.length}
                            </span>
                          )}
                          {mNotes.length > 0 && (
                            <button onClick={() => toggleExpand(m.id)} className="p-1 rounded text-muted-foreground hover:text-foreground transition-colors">
                              {isExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                            </button>
                          )}
                        </div>

                        {/* Expanded notes */}
                        {isExpanded && mNotes.length > 0 && (
                          <div className="border-t border-[rgb(226_228_240)] bg-[rgb(246_247_251)] divide-y divide-[rgb(235_236_245)]">
                            {Object.entries(grouped).map(([sec, notes]) => (
                              <div key={sec} className="px-4 py-2">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7c4dff] mb-1.5">
                                  {SECTION_DEFS.find(s => s.key === sec)?.label ?? sec}
                                </p>
                                <div className="space-y-1.5">
                                  {notes.map(note => (
                                    <label key={note.id} className="flex items-start gap-2.5 cursor-pointer group">
                                      <input
                                        type="checkbox"
                                        checked={selectedNoteIds.has(note.id)}
                                        onChange={() => toggleNote(note.id)}
                                        className="w-3.5 h-3.5 mt-0.5 rounded accent-[#7c4dff] cursor-pointer flex-shrink-0"
                                      />
                                      <span className={`text-[12px] leading-relaxed transition-colors ${selectedNoteIds.has(note.id) ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground'}`}>
                                        {note.content}
                                      </span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {isExpanded && mNotes.length === 0 && (
                          <div className="border-t border-[rgb(226_228_240)] px-4 py-3 text-xs text-muted-foreground italic">
                            No parsed notes for this meeting.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          )}

          {/* ── STEP 2: Configure ── */}
          {step === 'compose' && (
            <ScrollArea className="h-full px-6 py-4">
              <div className="space-y-5">
                {/* Selected notes summary */}
                <div className="bg-[rgb(246_247_251)] rounded-xl p-3 border border-[rgb(226_228_240)]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Basing email on</p>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(selectedMeetingIds).map(mid => {
                      const m = meetings.find(x => x.id === mid);
                      const count = allNotes.filter(n => n.meeting_id === mid && selectedNoteIds.has(n.id)).length;
                      if (!m) return null;
                      return (
                        <span key={mid} className="text-[11px] font-medium bg-[#7c4dff]/10 text-[#7c4dff] px-2 py-0.5 rounded-full">
                          {formatShortDate(m.meeting_date)} · {count} notes
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Email type */}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Email Type</p>
                  <div className="grid grid-cols-1 gap-2">
                    {EMAIL_TYPES.map(t => (
                      <button
                        key={t.key}
                        onClick={() => setEmailType(t.key)}
                        className={`flex items-start gap-3 px-4 py-3 rounded-xl border text-left transition-all ${
                          emailType === t.key
                            ? 'border-[#7c4dff] bg-[rgb(124_77_255_/_0.06)] shadow-[0_0_0_2px_rgba(124,77,255,0.15)]'
                            : 'border-[rgb(226_228_240)] hover:border-[#7c4dff]/40 hover:bg-[rgb(246_247_251)]'
                        }`}
                      >
                        <span className="text-lg leading-none mt-0.5">{t.icon}</span>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{t.label}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{t.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recipient */}
                {emailType !== 'custom' && (
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      <User className="h-3 w-3 inline mr-1" />Recipient
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {TEAM_MEMBERS.map(name => (
                        <button
                          key={name}
                          onClick={() => setRecipient(name)}
                          className={`text-[12px] font-medium px-3 py-1.5 rounded-full border transition-all ${
                            recipient === name
                              ? 'bg-[#7c4dff] text-white border-[#7c4dff]'
                              : 'border-[rgb(226_228_240)] text-muted-foreground hover:border-[#7c4dff]/50 hover:text-[#7c4dff]'
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Custom prompt */}
                {emailType === 'custom' && (
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      <MessageSquare className="h-3 w-3 inline mr-1" />Your instruction
                    </p>
                    <Textarea
                      value={customPrompt}
                      onChange={e => setCustomPrompt(e.target.value)}
                      rows={4}
                      placeholder="e.g. Write an email to Marcela summarising the open HR cases and asking her to schedule follow-up meetings with each manager by end of week."
                      className="text-sm resize-none"
                    />
                  </div>
                )}

                {genError && (
                  <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{genError}</p>
                )}
              </div>
            </ScrollArea>
          )}

          {/* ── STEP 3: Result ── */}
          {step === 'result' && (
            <div className="flex-1 flex flex-col min-h-0 px-6 py-4 gap-3">
              <div className="flex items-center justify-between flex-shrink-0">
                <div className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-[#7c4dff]" />
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Generated Draft</p>
                </div>
                <p className="text-xs text-muted-foreground">You can edit directly below</p>
              </div>
              <Textarea
                value={draft}
                onChange={e => setDraft(e.target.value)}
                className="flex-1 text-sm font-mono leading-relaxed resize-none min-h-0"
                style={{ minHeight: '300px' }}
              />
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-[rgb(226_228_240)] flex-shrink-0 bg-[rgb(250_250_253)]">
          <button
            onClick={() => step === 'select' ? onClose() : setStep(step === 'result' ? 'compose' : 'select')}
            className="text-sm text-muted-foreground hover:text-foreground px-4 py-2 rounded-lg border border-[rgb(226_228_240)] hover:bg-white transition-colors"
          >
            {step === 'select' ? 'Cancel' : '← Back'}
          </button>

          <div className="flex items-center gap-2">
            {step === 'result' && (
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-lg border border-[rgb(226_228_240)] hover:bg-white transition-colors text-foreground"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            )}

            {step === 'select' && (
              <button
                onClick={() => setStep('compose')}
                disabled={selectedNoteIds.size === 0}
                className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #0c2340 0%, #1565c0 100%)' }}
              >
                Configure Email →
              </button>
            )}

            {step === 'compose' && (
              <button
                onClick={handleGenerate}
                disabled={drafting || (emailType === 'custom' && !customPrompt.trim())}
                className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg text-white transition-all disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg, #0c2340 0%, #1565c0 100%)' }}
              >
                {drafting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {drafting ? 'Drafting…' : 'Generate Draft'}
              </button>
            )}

            {step === 'result' && (
              <button
                onClick={handleGenerate}
                disabled={drafting}
                className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg text-white transition-all disabled:opacity-40"
                style={{ background: 'linear-gradient(135deg, #0c2340 0%, #1565c0 100%)' }}
              >
                {drafting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {drafting ? 'Re-drafting…' : 'Re-generate'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
