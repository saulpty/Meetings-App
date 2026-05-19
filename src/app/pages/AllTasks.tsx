'use client';

import React, { useState } from 'react';
import { useSearch } from '@/lib/searchContext';
import { useNavigate } from 'react-router-dom';
import { useLoadAction } from '@uibakery/data';
import { useMutateAction } from '@uibakery/data';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import CommentThread from '@/components/CommentThread';
import getAllTasksAction from '@/actions/getAllTasks';
import updateTaskStatusAction from '@/actions/updateTaskStatus';
import { ExternalLink } from 'lucide-react';

type TaskRow = {
  id: number;
  meeting_id: number;
  title: string;
  owner: string;
  due_date: string | null;
  status: string;
  created_at: string;
  meeting_date: string;
  comment_count: number;
};

const OWNER_COLORS: Record<string, string> = {
  Tim: 'bg-blue-100 text-blue-800',
  Saul: 'bg-red-100 text-red-800',
  Marcela: 'bg-purple-100 text-purple-800',
  Arelis: 'bg-green-100 text-green-800',
  Jesse: 'bg-yellow-100 text-yellow-800',
  Other: 'bg-gray-100 text-gray-700',
};

function formatDate(d: string) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AllTasks() {
  const navigate = useNavigate();
  const [ownerFilter, setOwnerFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [pageQuery, setPageQuery] = useState('');
  const { usePageSearch } = useSearch();
  usePageSearch(q => setPageQuery(q));

  const [tasks, loading, , reload] = useLoadAction(getAllTasksAction, [], {});
  const [mutateStatus] = useMutateAction(updateTaskStatusAction);

  const typedTasks: TaskRow[] = Array.isArray(tasks) ? tasks : [];

  const filtered = typedTasks.filter(t => {
    if (ownerFilter !== 'all' && t.owner !== ownerFilter) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (pageQuery) {
      const q = pageQuery.toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !(t.owner ?? '').toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const handleStatusToggle = async (task: TaskRow) => {
    const newStatus = task.status === 'done' ? 'open' : 'done';
    await mutateStatus({ id: task.id, status: newStatus });
    reload();
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">All Tasks</h1>
        <p className="text-sm text-muted-foreground mt-1">Every task across all Panama SYNC meetings.</p>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4 flex-wrap">
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue placeholder="All owners" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All owners</SelectItem>
            {['Tim', 'Saul', 'Marcela', 'Arelis', 'Jesse', 'Other'].map(o => (
              <SelectItem key={o} value={o}>{o}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-32 text-xs">
            <SelectValue placeholder="All status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All status</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="done">Done</SelectItem>
          </SelectContent>
        </Select>

        <span className="text-xs text-muted-foreground self-center ml-1">
          {filtered.length} task{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="h-6 w-6 border-2 border-[#C8102E] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/40 text-xs text-muted-foreground uppercase tracking-wider">
                <th className="text-left px-4 py-2 w-8"></th>
                <th className="text-left px-4 py-2">Task</th>
                <th className="text-left px-3 py-2 w-28">Owner</th>
                <th className="text-left px-3 py-2 w-32">Meeting</th>
                <th className="text-left px-3 py-2 w-20">Due</th>
                <th className="text-left px-3 py-2 w-16">Comments</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-muted-foreground italic text-sm">
                    No tasks match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((task, idx) => (
                  <React.Fragment key={task.id}>
                    <tr
                      className={`border-t border-border cursor-pointer hover:bg-muted/20 ${idx % 2 === 1 ? 'bg-muted/10' : ''}`}
                      onClick={() => setExpandedId(expandedId === task.id ? null : task.id)}
                    >
                      <td className="px-4 py-3">
                        <Checkbox
                          checked={task.status === 'done'}
                          onCheckedChange={() => handleStatusToggle(task)}
                          onClick={e => e.stopPropagation()}
                          className="data-[state=checked]:bg-[#C8102E] data-[state=checked]:border-[#C8102E]"
                        />
                      </td>
                      <td className={`px-4 py-3 font-medium ${task.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>
                        {task.title}
                      </td>
                      <td className="px-3 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${OWNER_COLORS[task.owner] ?? OWNER_COLORS['Other']}`}>
                          {task.owner}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <button
                          className="flex items-center gap-1 text-xs text-[#C8102E] hover:underline"
                          onClick={e => { e.stopPropagation(); navigate(`/past-meetings/${task.meeting_id}`); }}
                        >
                          {formatDate(task.meeting_date)}
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {task.due_date ? formatDate(task.due_date) : '—'}
                      </td>
                      <td className="px-3 py-3 text-xs text-muted-foreground">
                        {task.comment_count > 0 ? `${task.comment_count}` : '—'}
                      </td>
                    </tr>
                    {expandedId === task.id && (
                      <tr className="border-t border-border bg-muted/10">
                        <td colSpan={6} className="px-8 py-3">
                          <CommentThread taskId={task.id} commentCount={task.comment_count} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
