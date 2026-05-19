'use client';

import React, { useState } from 'react';
import { useMutateAction } from '@uibakery/data';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Trash2 } from 'lucide-react';
import CommentThread from '@/components/CommentThread';
import createTaskAction from '@/actions/createTask';
import updateTaskAction from '@/actions/updateTask';
import updateTaskStatusAction from '@/actions/updateTaskStatus';

const OWNERS = ['Tim', 'Saul', 'Marcela', 'Arelis', 'Jesse', 'Other'];

const ownerColors: Record<string, string> = {
  Tim:     'bg-blue-50 text-blue-700 border-blue-200',
  Saul:    'bg-rose-50 text-rose-700 border-rose-200',
  Marcela: 'bg-purple-50 text-purple-700 border-purple-200',
  Arelis:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  Jesse:   'bg-amber-50 text-amber-700 border-amber-200',
  Other:   'bg-gray-50 text-gray-600 border-gray-200',
};

export type Task = {
  id: number;
  meeting_id: number;
  title: string;
  owner: string;
  due_date: string | null;
  status: string;
  created_at: string;
};

type Draft = { title: string; owner: string; dueDate: string };
type Props = { tasks: Task[]; meetingId: number; readOnly?: boolean; onTasksChanged?: () => void };

export default function TaskList({ tasks, meetingId, readOnly = false, onTasksChanged }: Props) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [localTasks, setLocalTasks] = useState<Task[]>(tasks);

  const [mutateCreate, creating] = useMutateAction(createTaskAction);
  const [mutateUpdate] = useMutateAction(updateTaskAction);
  const [mutateStatus] = useMutateAction(updateTaskStatusAction);

  React.useEffect(() => { setLocalTasks(tasks); }, [tasks]);

  const addDraft = () => setDrafts(p => [...p, { title: '', owner: 'Saul', dueDate: '' }]);
  const updateDraft = (i: number, f: keyof Draft, v: string) =>
    setDrafts(p => p.map((d, idx) => idx === i ? { ...d, [f]: v } : d));
  const removeDraft = (i: number) => setDrafts(p => p.filter((_, idx) => idx !== i));

  const saveDraft = async (i: number) => {
    const d = drafts[i];
    if (!d.title.trim()) return;
    await mutateCreate({ meetingId, title: d.title.trim(), owner: d.owner, dueDate: d.dueDate });
    removeDraft(i);
    onTasksChanged?.();
  };

  const toggleStatus = async (task: Task) => {
    const ns = task.status === 'done' ? 'open' : 'done';
    setLocalTasks(p => p.map(t => t.id === task.id ? { ...t, status: ns } : t));
    await mutateStatus({ id: task.id, status: ns });
    onTasksChanged?.();
  };

  const updateLocal = (id: number, f: keyof Task, v: string) =>
    setLocalTasks(p => p.map(t => t.id === id ? { ...t, [f]: v } : t));

  const saveTask = async (task: Task) => {
    await mutateUpdate({ id: task.id, title: task.title, owner: task.owner, dueDate: task.due_date ?? '', status: task.status });
    onTasksChanged?.();
  };

  const formatDue = (d: string | null) => {
    if (!d) return null;
    const date = new Date(d.includes('T') ? d : d + 'T12:00:00Z');
    if (isNaN(date.getTime())) return null;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  if (localTasks.length === 0 && drafts.length === 0) {
    return (
      <div className="space-y-2">
        <p className="text-[12px] text-muted-foreground italic py-1">
          {readOnly ? 'No tasks recorded.' : 'No tasks yet. Click "+ Add task" below.'}
        </p>
        {!readOnly && (
          <button onClick={addDraft} className="flex items-center gap-1.5 text-[12px] font-medium text-[#7c4dff] hover:text-[#5a2fd4] transition-colors py-1">
            <Plus className="h-3.5 w-3.5" /> Add task
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {localTasks.map(task => (
        <div
          key={task.id}
          className={`rounded-xl border overflow-hidden transition-all ${
            task.status === 'done'
              ? 'border-[rgb(226_228_240)] bg-[rgb(250_250_252)]'
              : 'border-[rgb(226_228_240)] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
          }`}
        >
          <div className="flex items-start gap-2.5 px-3 py-2.5">
            <Checkbox
              checked={task.status === 'done'}
              onCheckedChange={() => toggleStatus(task)}
              className="mt-0.5 flex-shrink-0 data-[state=checked]:bg-[#7c4dff] data-[state=checked]:border-[#7c4dff]"
            />
            <div className="flex-1 min-w-0">
              {readOnly ? (
                <p className={`text-[13px] font-medium leading-snug ${task.status === 'done' ? 'line-through text-[rgb(150_151_165)]' : 'text-foreground'}`}>
                  {task.title || '—'}
                </p>
              ) : (
                <input
                  className={`text-[13px] font-medium w-full bg-transparent border-none outline-none leading-snug ${task.status === 'done' ? 'line-through text-[rgb(150_151_165)]' : 'text-foreground'}`}
                  value={task.title}
                  onChange={e => updateLocal(task.id, 'title', e.target.value)}
                  onBlur={() => saveTask(task)}
                />
              )}
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${ownerColors[task.owner] ?? ownerColors['Other']}`}>
                  {task.owner}
                </span>
                {formatDue(task.due_date) && (
                  <span className="text-[11px] text-muted-foreground">Due {formatDue(task.due_date)}</span>
                )}
              </div>
              <CommentThread taskId={task.id} />
            </div>
            {!readOnly && (
              <Select value={task.owner} onValueChange={v => { updateLocal(task.id, 'owner', v); saveTask({ ...task, owner: v }); }}>
                <SelectTrigger className="h-7 w-24 text-[11px] border-[rgb(226_228_240)] flex-shrink-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {OWNERS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      ))}

      {!readOnly && drafts.map((d, i) => (
        <div key={i} className="rounded-xl border border-dashed border-[#7c4dff]/40 bg-[rgb(124_77_255_/_0.03)] p-3 space-y-2">
          <input
            className="w-full text-[13px] border border-[rgb(226_228_240)] rounded-lg px-2.5 py-1.5 bg-white outline-none focus:ring-1 focus:ring-[#7c4dff]"
            placeholder="Task title…"
            value={d.title}
            autoFocus
            onChange={e => updateDraft(i, 'title', e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') saveDraft(i); }}
          />
          <div className="flex gap-2">
            <Select value={d.owner} onValueChange={v => updateDraft(i, 'owner', v)}>
              <SelectTrigger className="h-8 w-28 text-[12px]"><SelectValue /></SelectTrigger>
              <SelectContent>{OWNERS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
            </Select>
            <input type="date" className="text-[12px] border border-[rgb(226_228_240)] rounded-lg px-2 py-1 bg-white flex-1" value={d.dueDate} onChange={e => updateDraft(i, 'dueDate', e.target.value)} />
            <button onClick={() => saveDraft(i)} disabled={creating || !d.title.trim()} className="text-[12px] font-semibold px-3 py-1.5 rounded-lg bg-[#7c4dff] text-white hover:bg-[#5a2fd4] disabled:opacity-50 transition-colors">
              Save
            </button>
            <button onClick={() => removeDraft(i)} className="p-1.5 text-muted-foreground hover:text-red-500 transition-colors">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}

      {!readOnly && (
        <button onClick={addDraft} className="flex items-center gap-1.5 text-[12px] font-medium text-[#7c4dff] hover:text-[#5a2fd4] transition-colors py-1">
          <Plus className="h-3.5 w-3.5" /> Add task
        </button>
      )}
    </div>
  );
}
