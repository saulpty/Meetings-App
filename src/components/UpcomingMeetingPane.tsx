'use client';

import React, { useState } from 'react';
import { useLoadAction, useMutateAction } from '@uibakery/data';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AgendaItem } from '@/components/AgendaSection';
import SectionGroup, { GroupColor, SubSection } from '@/components/SectionGroup';
import MeetingBriefPanel from '@/components/MeetingBriefPanel';
import MeetingNotesPanel from '@/components/MeetingNotesPanel';
import getAgendaItemsAction from '@/actions/getAgendaItems';
import updateMeetingDateAction from '@/actions/updateMeetingDate';
import { CalendarDays, RefreshCw, Pencil, Check, X, Loader2 } from 'lucide-react';
import { formatMeetingDate } from '@/lib/dateUtils';

type Meeting = { id: number; meeting_date: string; status: string };
type Props = { meeting: Meeting | null; onLocked?: () => void; onDateChange?: () => void; pageQuery?: string };

const COLORS: Record<string, GroupColor> = {
  personnel:  { header: 'bg-violet-600', headerText: 'text-white', triggerHover: 'hover:bg-violet-50',  chevron: '[&[data-state=open]>svg]:text-violet-600',  priorityBorder: 'border-2 border-violet-400',  priorityGlow: 'shadow-[0_0_0_3px_rgba(124,58,237,0.25)]' },
  operations: { header: 'bg-sky-600',    headerText: 'text-white', triggerHover: 'hover:bg-sky-50',     chevron: '[&[data-state=open]>svg]:text-sky-600',     priorityBorder: 'border-2 border-sky-400',     priorityGlow: 'shadow-[0_0_0_3px_rgba(14,165,233,0.25)]' },
  budget:     { header: 'bg-emerald-600',headerText: 'text-white', triggerHover: 'hover:bg-emerald-50', chevron: '[&[data-state=open]>svg]:text-emerald-600', priorityBorder: 'border-2 border-emerald-400', priorityGlow: 'shadow-[0_0_0_3px_rgba(16,185,129,0.25)]' },
  hr:         { header: 'bg-rose-600',   headerText: 'text-white', triggerHover: 'hover:bg-rose-50',    chevron: '[&[data-state=open]>svg]:text-rose-600',    priorityBorder: 'border-2 border-rose-400',    priorityGlow: 'shadow-[0_0_0_3px_rgba(244,63,94,0.25)]' },
  quarterly:  { header: 'bg-amber-500',  headerText: 'text-white', triggerHover: 'hover:bg-amber-50',   chevron: '[&[data-state=open]>svg]:text-amber-500',   priorityBorder: 'border-2 border-amber-400',   priorityGlow: 'shadow-[0_0_0_3px_rgba(245,158,11,0.25)]' },
};

type GroupDef = { groupKey: string; groupLabel: string; color: GroupColor; sections: SubSection[] };

const SECTION_GROUPS: GroupDef[] = [
  {
    groupKey: 'personnel', groupLabel: '1. Personnel', color: COLORS.personnel,
    sections: [
      { key: 'headcount',              label: 'Headcount',       placeholder: 'Region | Current | Target | Notes' },
      { key: 'available_seats',        label: 'Available Seats', placeholder: 'Location | # Seats | Notes' },
      { key: 'new_hires',              label: 'New Hires',       placeholder: 'Name | Role | Start Date' },
      { key: 'vacancies',              label: 'Vacancies',       placeholder: 'Role | Status | Notes' },
      { key: 'pto_leave',              label: 'PTO / Leave',     placeholder: 'Name | Dates | Type' },
      { key: 'milestones',             label: 'Milestones',      placeholder: 'Name | Milestone | Date' },
      { key: 'personnel_active_cases', label: 'Active Cases',    placeholder: 'Name | Situation | Status | Date' },
    ],
  },
  { groupKey: 'operations', groupLabel: '2. Office Operations', color: COLORS.operations,
    sections: [{ key: 'office_operations', label: 'Office Operations', placeholder: 'Facility or IT issue…' }] },
  { groupKey: 'budget', groupLabel: '3. Budget / Spend', color: COLORS.budget,
    sections: [{ key: 'budget_spend', label: 'Budget / Spend', placeholder: 'Item, amount, status…' }] },
  { groupKey: 'hr', groupLabel: '4. HR & Compliance', color: COLORS.hr,
    sections: [{ key: 'hr_compliance', label: 'HR & Compliance', placeholder: 'Policy, contract, evaluation note…' }] },
  { groupKey: 'quarterly', groupLabel: '5. Quarterly Updates', color: COLORS.quarterly,
    sections: [
      { key: 'quarterly_tim',     label: 'Tim',     placeholder: 'Priority or update for Tim…' },
      { key: 'quarterly_saul',    label: 'Saul',    placeholder: 'Priority or update for Saul…' },
      { key: 'quarterly_marcela', label: 'Marcela', placeholder: 'Priority or update for Marcela…' },
      { key: 'quarterly_arelis',  label: 'Arelis',  placeholder: 'Priority or update for Arelis…' },
    ],
  },
];

function groupBySection(items: AgendaItem[]) {
  const map: Record<string, AgendaItem[]> = {};
  for (const it of items) {
    if (!map[it.section]) map[it.section] = [];
    map[it.section].push(it);
  }
  return map;
}

export default function UpcomingMeetingPane({ meeting, onLocked, onDateChange, pageQuery = '' }: Props) {
  const meetingId = meeting?.id ?? 0;
  const [collapseSignal, setCollapseSignal] = useState(0);
  const [expandSignal, setExpandSignal]     = useState(0);
  const [editingDate, setEditingDate]       = useState(false);
  const [dateValue, setDateValue]           = useState('');
  const [savingDate, setSavingDate]         = useState(false);
  const [mutateUpdateDate] = useMutateAction(updateMeetingDateAction);

  const startDateEdit = () => {
    setDateValue(meeting?.meeting_date ?? '');
    setEditingDate(true);
  };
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

  const [agendaItems, agendaLoading, , reloadAgenda] = useLoadAction(
    getAgendaItemsAction, [meetingId], { meetingId }, { enabled: !!meetingId },
  );

  const typedItems: AgendaItem[] = Array.isArray(agendaItems) ? agendaItems : [];

  // Filter items by page query
  const filteredItems: AgendaItem[] = pageQuery
    ? typedItems.filter(i => i.content.toLowerCase().includes(pageQuery.toLowerCase()))
    : typedItems;

  const grouped = groupBySection(filteredItems);

  const alwaysOpen = ['personnel_active_cases', 'headcount', 'available_seats'];
  const defaultOpen = SECTION_GROUPS.flatMap(g => g.sections)
    .filter(s => alwaysOpen.includes(s.key) || (grouped[s.key]?.length ?? 0) > 0 || (!pageQuery && alwaysOpen.includes(s.key)))
    .map(s => s.key);

  if (!meeting) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="h-5 w-5 border-2 border-[#7c4dff] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" style={{ background: 'rgb(246 247 251)' }}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-[rgb(226_228_240)] bg-white sticky top-0 z-10">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#7c4dff] mb-0.5">Upcoming Meeting</p>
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
        <button
          onClick={reloadAgenda}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-[#7c4dff] hover:bg-[rgb(124_77_255_/_0.08)] transition-colors"
          title="Refresh"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${agendaLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-3">
          {/* Brief panel at top */}
          <MeetingBriefPanel
            meetingId={meetingId}
            allItems={typedItems}
            readOnly={false}
            onCollapseAll={() => setCollapseSignal(p => p + 1)}
            onExpandAll={() => setExpandSignal(p => p + 1)}
          />

          {/* Post-meeting notes panel */}
          <MeetingNotesPanel meetingId={meetingId} readOnly={false} onLocked={onLocked} />

          {SECTION_GROUPS.map(group => (
            <SectionGroup
              key={group.groupKey}
              groupKey={group.groupKey}
              groupLabel={group.groupLabel}
              color={group.color}
              sections={group.sections}
              grouped={grouped}
              meetingId={meetingId}
              readOnly={false}
              defaultOpen={defaultOpen.filter(k => group.sections.some(s => s.key === k))}
              onItemsChanged={reloadAgenda}
              collapseSignal={collapseSignal}
              expandSignal={expandSignal}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
