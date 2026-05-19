'use client';

import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLoadAction } from '@uibakery/data';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AgendaItem } from '@/components/AgendaSection';
import SectionGroup, { GroupColor, SubSection } from '@/components/SectionGroup';
import MeetingBriefPanel from '@/components/MeetingBriefPanel';
import MeetingNotesPanel from '@/components/MeetingNotesPanel';
import getAgendaItemsAction from '@/actions/getAgendaItems';
import getMeetingsAction from '@/actions/getMeetings';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { formatMeetingDate } from '@/lib/dateUtils';

type Meeting = { id: number; meeting_date: string; status: string };

const COLORS: Record<string, GroupColor> = {
  personnel:  { header: 'bg-violet-600', headerText: 'text-white', triggerHover: 'hover:bg-violet-50',  chevron: '[&[data-state=open]>svg]:text-violet-600',  priorityBorder: 'border-2 border-violet-400',  priorityGlow: 'shadow-[0_0_0_3px_rgba(124,58,237,0.25)]' },
  operations: { header: 'bg-sky-600',    headerText: 'text-white', triggerHover: 'hover:bg-sky-50',     chevron: '[&[data-state=open]>svg]:text-sky-600',     priorityBorder: 'border-2 border-sky-400',     priorityGlow: 'shadow-[0_0_0_3px_rgba(14,165,233,0.25)]' },
  budget:     { header: 'bg-emerald-600',headerText: 'text-white', triggerHover: 'hover:bg-emerald-50', chevron: '[&[data-state=open]>svg]:text-emerald-600', priorityBorder: 'border-2 border-emerald-400', priorityGlow: 'shadow-[0_0_0_3px_rgba(16,185,129,0.25)]' },
  hr:         { header: 'bg-rose-600',   headerText: 'text-white', triggerHover: 'hover:bg-rose-50',    chevron: '[&[data-state=open]>svg]:text-rose-600',    priorityBorder: 'border-2 border-rose-400',    priorityGlow: 'shadow-[0_0_0_3px_rgba(244,63,94,0.25)]' },
  quarterly:  { header: 'bg-amber-500',  headerText: 'text-white', triggerHover: 'hover:bg-amber-50',   chevron: '[&[data-state=open]>svg]:text-amber-500',   priorityBorder: 'border-2 border-amber-400',   priorityGlow: 'shadow-[0_0_0_3px_rgba(245,158,11,0.25)]' },
};

type GroupDef = { groupKey: string; groupLabel: string; color: GroupColor; sections: SubSection[] };

const SECTION_GROUPS: GroupDef[] = [
  { groupKey: 'personnel', groupLabel: '1. Personnel', color: COLORS.personnel, sections: [
    { key: 'headcount', label: 'Headcount' }, { key: 'available_seats', label: 'Available Seats' },
    { key: 'new_hires', label: 'New Hires' }, { key: 'vacancies', label: 'Vacancies' },
    { key: 'pto_leave', label: 'PTO / Leave' }, { key: 'milestones', label: 'Milestones' },
    { key: 'personnel_active_cases', label: 'Active Cases' },
  ]},
  { groupKey: 'operations', groupLabel: '2. Office Operations', color: COLORS.operations,
    sections: [{ key: 'office_operations', label: 'Office Operations' }] },
  { groupKey: 'budget', groupLabel: '3. Budget / Spend', color: COLORS.budget,
    sections: [{ key: 'budget_spend', label: 'Budget / Spend' }] },
  { groupKey: 'hr', groupLabel: '4. HR & Compliance', color: COLORS.hr,
    sections: [{ key: 'hr_compliance', label: 'HR & Compliance' }] },
  { groupKey: 'quarterly', groupLabel: '5. Quarterly Updates', color: COLORS.quarterly, sections: [
    { key: 'quarterly_tim', label: 'Tim' }, { key: 'quarterly_saul', label: 'Saul' },
    { key: 'quarterly_marcela', label: 'Marcela' }, { key: 'quarterly_arelis', label: 'Arelis' },
  ]},
];

export default function PastMeetingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const meetingId = parseInt(id ?? '0', 10);
  const [collapseSignal, setCollapseSignal] = useState(0);
  const [expandSignal, setExpandSignal] = useState(0);

  const [meetings] = useLoadAction(getMeetingsAction, [], {});
  const [agendaItems] = useLoadAction(getAgendaItemsAction, [meetingId], { meetingId }, { enabled: !!meetingId });

  const meeting: Meeting | null = Array.isArray(meetings)
    ? meetings.find((m: Meeting) => m.id === meetingId) ?? null
    : null;

  const typedItems: AgendaItem[] = Array.isArray(agendaItems) ? agendaItems : [];
  const grouped: Record<string, AgendaItem[]> = {};
  for (const it of typedItems) {
    if (!grouped[it.section]) grouped[it.section] = [];
    grouped[it.section].push(it);
  }

  const defaultOpen = SECTION_GROUPS.flatMap(g => g.sections)
    .filter(s => (grouped[s.key]?.length ?? 0) > 0)
    .map(s => s.key);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[rgb(226_228_240)] bg-white sticky top-0 z-10">
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-muted-foreground" onClick={() => navigate('/past-meetings')}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        {meeting && (
          <div className="flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5 text-[#7c4dff]" />
            <h2 className="text-sm font-semibold">{formatMeetingDate(meeting.meeting_date)}</h2>
          </div>
        )}
      </div>

      <ScrollArea className="flex-1" style={{ background: 'rgb(246 247 251)' }}>
        <div className="p-4 max-w-2xl mx-auto space-y-3">
          <MeetingBriefPanel
            meetingId={meetingId}
            allItems={typedItems}
            readOnly={false}
            onCollapseAll={() => setCollapseSignal(p => p + 1)}
            onExpandAll={() => setExpandSignal(p => p + 1)}
          />

          <MeetingNotesPanel meetingId={meetingId} readOnly={false} />

          {SECTION_GROUPS.map(group => (
            <SectionGroup
              key={group.groupKey}
              groupKey={group.groupKey}
              groupLabel={group.groupLabel}
              color={group.color}
              sections={group.sections}
              grouped={grouped}
              meetingId={meetingId}
              readOnly
              defaultOpen={defaultOpen.filter(k => group.sections.some(s => s.key === k))}
              onItemsChanged={() => {}}
              collapseSignal={collapseSignal}
              expandSignal={expandSignal}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
