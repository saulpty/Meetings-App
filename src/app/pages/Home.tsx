'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSearch } from '@/lib/searchContext';
import { useMutateAction, useLoadAction } from '@uibakery/data';
import PreviousMeetingPane from '@/components/PreviousMeetingPane';
import UpcomingMeetingPane from '@/components/UpcomingMeetingPane';
import rollPastMeetingsAction from '@/actions/rollPastMeetings';
import ensureUpcomingMeetingAction from '@/actions/ensureUpcomingMeeting';
import getMeetingsAction from '@/actions/getMeetings';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { formatShortDate } from '@/lib/dateUtils';

type Meeting = { id: number; meeting_date: string; status: string };

function isToday(dateStr: string): boolean {
  const d = new Date(dateStr + 'T12:00:00.000Z');
  const now = new Date();
  return d.getUTCFullYear() === now.getFullYear() &&
    d.getUTCMonth() === now.getMonth() &&
    d.getUTCDate() === now.getDate();
}

function isSameWeek(dateStr: string): boolean {
  const d = new Date(dateStr + 'T12:00:00.000Z');
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  return d >= startOfWeek && d <= endOfWeek;
}

export default function Home() {
  const ranRef = useRef(false);
  const [mutateRoll]       = useMutateAction(rollPastMeetingsAction);
  const [mutateEnsure]     = useMutateAction(ensureUpcomingMeetingAction);

  const [meetingsData, meetingsLoading, , reloadMeetings] = useLoadAction(getMeetingsAction, [], {});

  // Run roll logic once on mount
  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    (async () => {
      try {
        await mutateRoll({});
        await mutateEnsure({});
        reloadMeetings();
      } catch (e) {
        console.error('Roll error', e);
      }
    })();
  }, []);

  const allMeetings: Meeting[] = Array.isArray(meetingsData)
    ? [...meetingsData].sort((a: Meeting, b: Meeting) =>
        new Date(a.meeting_date).getTime() - new Date(b.meeting_date).getTime()
      )
    : [];

  // Default selected = upcoming (or latest)
  const defaultIdx = (() => {
    const upcomingIdx = allMeetings.findIndex(m => m.status === 'upcoming');
    if (upcomingIdx >= 0) return upcomingIdx;
    return allMeetings.length - 1;
  })();

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [pageQuery, setPageQuery] = useState('');
  const { usePageSearch } = useSearch();
  usePageSearch(q => setPageQuery(q));

  // When selectedIdx is null (reset), pick the upcoming meeting from fresh data
  // Re-runs whenever meetings data changes OR selectedIdx is reset to null
  const allMeetingsKey = allMeetings.map(m => `${m.id}:${m.status}`).join(',');
  useEffect(() => {
    if (allMeetings.length > 0 && selectedIdx === null) {
      const upcomingIdx = allMeetings.findIndex(m => m.status === 'upcoming');
      setSelectedIdx(upcomingIdx >= 0 ? upcomingIdx : allMeetings.length - 1);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allMeetingsKey, selectedIdx]);

  const effectiveIdx = selectedIdx ?? defaultIdx;
  const selectedMeeting: Meeting | null = allMeetings[effectiveIdx] ?? null;

  // The "previous" is the meeting just before selected
  const previousMeeting: Meeting | null = effectiveIdx > 0 ? allMeetings[effectiveIdx - 1] : null;

  const canGoPrev = effectiveIdx > 0;
  const canGoNext = effectiveIdx < allMeetings.length - 1;

  const labelForMeeting = (m: Meeting | null): string => {
    if (!m) return '—';
    if (isToday(m.meeting_date)) return 'Today';
    if (isSameWeek(m.meeting_date)) return 'This Week';
    return formatShortDate(m.meeting_date);
  };

  if (meetingsLoading && allMeetings.length === 0) {
    return (
      <div className="flex items-center justify-center h-full" style={{ background: 'rgb(246 247 251)' }}>
        <div className="flex flex-col items-center gap-2">
          <div className="h-6 w-6 border-2 border-[#7c4dff] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading meetings…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Meeting navigator bar */}
      <div className="flex items-center justify-center gap-2 px-4 py-2 bg-white border-b border-[rgb(226_228_240)] flex-shrink-0">
        <button
          onClick={() => setSelectedIdx(i => Math.max(0, (i ?? effectiveIdx) - 1))}
          disabled={!canGoPrev}
          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-[rgb(246_247_251)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[rgb(226_228_240)] bg-[rgb(246_247_251)] min-w-[160px] justify-center">
          <CalendarDays className="h-3.5 w-3.5 text-[#7c4dff] flex-shrink-0" />
          <span className="text-[13px] font-semibold text-foreground">{labelForMeeting(selectedMeeting)}</span>
          {selectedMeeting?.status === 'upcoming' && (
            <span className="text-[10px] font-bold text-[#7c4dff] bg-[rgb(124_77_255_/_0.1)] px-1.5 py-0.5 rounded-full">Upcoming</span>
          )}
        </div>

        <button
          onClick={() => setSelectedIdx(i => Math.min(allMeetings.length - 1, (i ?? effectiveIdx) + 1))}
          disabled={!canGoNext}
          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-[rgb(246_247_251)] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Two-pane layout */}
      <div className="flex flex-1 overflow-hidden">
        <div className="w-[42%] flex-shrink-0 border-r border-[rgb(226_228_240)] overflow-hidden flex flex-col">
          <PreviousMeetingPane
            meeting={previousMeeting}
            onDateChange={reloadMeetings}
            onEditMeeting={(meetingId) => {
              // Navigate so that this meeting becomes the "selected" (right pane)
              const idx = allMeetings.findIndex(m => m.id === meetingId);
              if (idx >= 0) setSelectedIdx(idx);
            }}
          />
        </div>
        <div className="flex-1 overflow-hidden flex flex-col" style={{ background: 'rgb(246 247 251)' }}>
          <UpcomingMeetingPane
            meeting={selectedMeeting}
            pageQuery={pageQuery}
            onDateChange={reloadMeetings}
            onLocked={() => {
              // Immediately navigate to upcoming — ensure + reload happen in background
              setSelectedIdx(null);
              Promise.all([mutateEnsure({}), reloadMeetings()])
                .catch(e => console.error('onLocked error', e));
            }}
          />
        </div>
      </div>
    </div>
  );
}
