'use client';

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLoadAction } from '@uibakery/data';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, ChevronRight } from 'lucide-react';
import getMeetingsAction from '@/actions/getMeetings';

type Meeting = {
  id: number;
  meeting_date: string;
  status: string;
};

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
}

export default function PastMeetings() {
  const navigate = useNavigate();
  const [meetings, loading] = useLoadAction(getMeetingsAction, [], {});

  const pastMeetings: Meeting[] = Array.isArray(meetings)
    ? meetings.filter((m: Meeting) => m.status === 'past')
    : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="h-6 w-6 border-2 border-[#C8102E] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Past Meetings</h1>
        <p className="text-sm text-muted-foreground mt-1">Full archive of all previous Panama SYNC meetings.</p>
      </div>

      {pastMeetings.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">No past meetings recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {pastMeetings.map(m => (
            <Card
              key={m.id}
              className="cursor-pointer hover:shadow-md transition-shadow border-border"
              onClick={() => navigate(`/past-meetings/${m.id}`)}
            >
              <CardContent className="flex items-center gap-4 py-4">
                <div className="flex-shrink-0 w-10 h-10 bg-[#C8102E]/10 rounded-lg flex items-center justify-center">
                  <CalendarDays className="h-5 w-5 text-[#C8102E]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{formatDate(m.meeting_date)}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Thursday leadership meeting</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
