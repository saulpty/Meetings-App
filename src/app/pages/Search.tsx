'use client';

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLoadAction } from '@uibakery/data';
import { Search as SearchIcon } from 'lucide-react';
import globalSearchAction from '@/actions/globalSearch';

type SearchResult = {
  type: 'agenda' | 'task' | 'comment';
  snippet: string;
  meeting_id: number;
  meeting_date: string;
};

function formatDate(d: string) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function useSearchQuery(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return params.get('q') ?? '';
}

const TYPE_LABELS: Record<string, string> = {
  agenda: 'Meeting Content',
  task: 'Task',
  comment: 'Comment',
};

const TYPE_COLORS: Record<string, string> = {
  agenda: 'bg-blue-100 text-blue-700',
  task: 'bg-[#C8102E]/10 text-[#C8102E]',
  comment: 'bg-purple-100 text-purple-700',
};

export default function Search() {
  const navigate = useNavigate();
  const query = useSearchQuery();

  const [results, loading] = useLoadAction(
    globalSearchAction,
    [query],
    { query },
    { enabled: query.length > 1 },
  );

  const typedResults: SearchResult[] = Array.isArray(results) ? results : [];

  const grouped: Record<string, SearchResult[]> = {};
  for (const r of typedResults) {
    if (!grouped[r.type]) grouped[r.type] = [];
    grouped[r.type].push(r);
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <SearchIcon className="h-5 w-5 text-[#C8102E]" />
        <h1 className="text-xl font-bold">Search results for <span className="text-[#C8102E]">"{query}"</span></h1>
      </div>

      {loading && (
        <div className="flex justify-center py-8">
          <div className="h-6 w-6 border-2 border-[#C8102E] border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && typedResults.length === 0 && query && (
        <p className="text-sm text-muted-foreground italic">No results found.</p>
      )}

      {Object.entries(grouped).map(([type, items]) => (
        <div key={type} className="mb-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{TYPE_LABELS[type] ?? type}</h2>
          <div className="space-y-2">
            {items.map((r, i) => (
              <div
                key={i}
                className="border border-border rounded-lg p-3 cursor-pointer hover:bg-muted/20 transition-colors"
                onClick={() => navigate(`/past-meetings/${r.meeting_id}`)}
              >
                <div className="flex items-start gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${TYPE_COLORS[type] ?? ''}`}>
                    {TYPE_LABELS[type]}
                  </span>
                  <p className="text-sm text-foreground flex-1">{r.snippet}</p>
                </div>
                <p className="text-xs text-muted-foreground mt-1 ml-1">Meeting: {formatDate(r.meeting_date)}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
