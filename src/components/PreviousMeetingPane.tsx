'use client';

import React, { useState } from 'react';
import { useLoadAction, useMutateAction } from '@uibakery/data';
import { ScrollArea } from '@/components/ui/scroll-area';
import getMeetingNotesAction from '@/actions/getMeetingNotes';
import updateMeetingDateAction from '@/actions/updateMeetingDate';
import { CalendarDays, Pencil, Check, X, Loader2, ClipboardList, RefreshCw, SquarePen, Mail } from 'lucide-react';
import { formatMeetingDate } from '@/lib/dateUtils';
import EmailDrafterModal from '@/components/EmailDrafterModal';

type Meeting  = { id: number; meeting_date: string; status: string };
type NoteItem = { id: number; meeting_id: number; section: string; content: string; order_index: number };
type Props    = { meeting: Meeting | null; onDateChange?: () => void; onEditMeeting?: (meetingId: number) => void };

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

const GROUP_COLORS: Record<string, { bg: string; text: string; dot: string; border: string }> = {
  Personnel:  { bg: 'bg-violet-50',  text: 'text-violet-700',  dot: 'bg-violet-500',  border: 'border-violet-200' },
  Operations: { bg: 'bg-sky-50',     text: 'text-sky-700',     dot: 'bg-sky-500',     border: 'border-sky-200' },
  Finance:    { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-200' },
  HR:         { bg: 'bg-rose-50',    text: 'text-rose-700',    dot: 'bg-rose-500',    border: 'border-rose-200' },
  Quarterly:  { bg: 'bg-amber-50',   text: 'text-amber-700',   dot: 'bg-amber-500',   border: 'border-amber-200' },
  Other:      { bg: 'bg-gray-50',    text: 'text-gray-600',    dot: 'bg-gray-400',    border: 'border-gray-200' },
};

function secLabel(key: string) { return SECTION_DEFS.find(s => s.key === key)?.label ?? key; }
function secGroup(key: string) { return SECTION_DEFS.find(s => s.key === key)?.group ?? 'Other'; }
function secColor(key: string) { return GROUP_COLORS[secGroup(key)] ?? GROUP_COLORS['Other']; }

export default function PreviousMeetingPane({ meeting, onDateChange, onEditMeeting }: Props) {
  const [editingDate, setEditingDate]   = useState(false);
  const [dateValue, setDateValue]       = useState('');
  const [savingDate, setSavingDate]     = useState(false);
  const [emailDrafterOpen, setEmailDrafterOpen] = useState(false);
  const meetingId = meeting?.id ?? 0;

  const [mutateUpdateDate] = useMutateAction(updateMeetingDateAction);
  const [notesData, notesLoading, , reloadNotes] = useLoadAction(
    getMeetingNotesAction, [meetingId], { meetingId }, { enabled: !!meetingId },
  );

  const notes: NoteItem[] = Array.isArray(notesData) ? notesData as NoteItem[] : [];

  // Group notes in section order
  const grouped: Record<string, NoteItem[]> = {};
  for (const n of notes) {
    if (!grouped[n.section]) grouped[n.section] = [];
    grouped[n.section].push(n);
  }
  const sectionKeys = SECTION_DEFS.map(s => s.key).filter(k => grouped[k]?.length);
  const extraKeys   = Object.keys(grouped).filter(k => !SECTION_DEFS.find(s => s.key === k));
  const allKeys     = [...sectionKeys, ...extraKeys];

  const startDateEdit = () => { setDateValue(meeting?.meeting_date?.slice(0, 10) ?? ''); setEditingDate(true); };
  const cancelDateEdit = () => setEditingDate(false);
  const saveDateEdit = async () => {
    if (!meeting || !dateValue) return;
    setSavingDate(true);
    try {
      await mutateUpdateDate({ id: meeting.id, meetingDate: dateValue });
      setEditingDate(false);
      onDateChange?.();
    } catch (e) {
      console.error('Date update error', e);
    } finally {
      setSavingDate(false);
    }
  };

  if (!meeting) {
    return (
      <div className="flex items-center justify-center h-full bg-white">
        <p className="text-sm text-muted-foreground italic">No previous meeting found.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[rgb(226_228_240)] bg-white sticky top-0 z-10">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[rgb(107_108_126)] mb-0.5">Previous Meeting</p>
          {editingDate ? (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={dateValue}
                onChange={e => setDateValue(e.target.value)}
                className="text-sm border border-[rgb(226_228_240)] rounded px-2 py-0.5 focus:outline-none focus:ring-1 focus:ring-[#7c4dff]"
              />
              <button onClick={saveDateEdit} disabled={savingDate} className="p-1 rounded text-green-600 hover:bg-green-50 disabled:opacity-50">
                {savingDate ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              </button>
              <button onClick={cancelDateEdit} className="p-1 rounded text-muted-foreground hover:bg-gray-100">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 text-[#7c4dff]" />
              <h2 className="text-sm font-semibold text-foreground leading-tight">{formatMeetingDate(meeting.meeting_date)}</h2>
              <button onClick={startDateEdit} className="p-0.5 rounded text-muted-foreground hover:text-[#7c4dff] hover:bg-[rgb(124_77_255_/_0.08)] transition-colors" title="Edit date">
                <Pencil className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {notes.length > 0 && (
            <span className="text-[11px] font-semibold text-[#7c4dff] bg-[rgb(124_77_255_/_0.08)] px-2 py-0.5 rounded-full">
              {notes.length} outcomes
            </span>
          )}
          <button
            onClick={() => setEmailDrafterOpen(true)}
            className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-lg border border-[rgb(226_228_240)] text-muted-foreground hover:border-[#1565c0] hover:text-[#1565c0] transition-all"
            title="Draft an email based on meeting outcomes"
          >
            <Mail className="h-3 w-3" />
            Draft Email
          </button>
          {onEditMeeting && meeting && (
            <button
              onClick={() => onEditMeeting(meeting.id)}
              className="flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1.5 rounded-lg border border-[rgb(226_228_240)] text-muted-foreground hover:border-[#7c4dff] hover:text-[#7c4dff] transition-all"
              title="Go to this meeting to edit agenda & notes"
            >
              <SquarePen className="h-3 w-3" />
              Edit
            </button>
          )}
          <button
            onClick={reloadNotes}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-[rgb(246_247_251)] transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${notesLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <EmailDrafterModal
        open={emailDrafterOpen}
        onClose={() => setEmailDrafterOpen(false)}
        defaultMeetingId={meeting?.id}
      />

      <ScrollArea className="flex-1 bg-[rgb(246_247_251)]">
        <div className="p-3 space-y-2.5">

          {notesLoading && (
            <div className="flex items-center justify-center py-8 gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-sm">Loading outcomes…</span>
            </div>
          )}

          {!notesLoading && notes.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 gap-2 text-center">
              <ClipboardList className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm font-medium text-muted-foreground">No post-meeting notes yet</p>
              <p className="text-xs text-muted-foreground/70 max-w-[220px]">
                After the meeting, paste the transcript in the upcoming pane and click "Parse &amp; Assign Sections".
              </p>
            </div>
          )}

          {allKeys.map(sectionKey => {
            const color = secColor(sectionKey);
            const items = grouped[sectionKey] ?? [];
            return (
              <div key={sectionKey} className={`rounded-xl overflow-hidden border ${color.border} bg-white shadow-[0_1px_3px_rgba(0,0,0,0.05)]`}>
                {/* Section header */}
                <div className={`flex items-center gap-2 px-3 py-2 ${color.bg}`}>
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${color.dot}`} />
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${color.text}`}>{secLabel(sectionKey)}</span>
                  <span className={`text-[10px] ${color.text} opacity-60 ml-auto`}>{items.length}</span>
                </div>
                {/* Note items */}
                <div className="divide-y divide-[rgb(240_241_248)]">
                  {items.map(note => (
                    <div key={note.id} className="flex items-start gap-2.5 px-3 py-2.5">
                      <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-[7px] ${color.dot}`} />
                      <p className="text-[13px] leading-relaxed text-foreground flex-1">{note.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
