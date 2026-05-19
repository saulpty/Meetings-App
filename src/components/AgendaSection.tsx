'use client';

import React, { useState, useRef, useCallback } from 'react';
import { useMutateAction } from '@uibakery/data';
import { Textarea } from '@/components/ui/textarea';
import { Plus, X, Check, Flag } from 'lucide-react';
import upsertAgendaItemAction from '@/actions/upsertAgendaItem';
import updateAgendaItemAction from '@/actions/updateAgendaItem';
import deleteAgendaItemAction from '@/actions/deleteAgendaItem';

export type AgendaItem = {
  id: number;
  meeting_id: number;
  section: string;
  content: string;
  order_index: number;
  is_priority?: boolean;
};

type Props = {
  meetingId: number;
  section: string;
  items: AgendaItem[];
  placeholder?: string;
  readOnly?: boolean;
  onItemsChanged?: () => void;
};

function sortItems(items: AgendaItem[]): AgendaItem[] {
  return [...items].sort((a, b) => {
    if (a.is_priority && !b.is_priority) return -1;
    if (!a.is_priority && b.is_priority) return 1;
    return (a.order_index ?? 0) - (b.order_index ?? 0);
  });
}

export default function AgendaSection({ meetingId, section, items, placeholder, readOnly = false, onItemsChanged }: Props) {
  const [localItems, setLocalItems] = useState<AgendaItem[]>(() => sortItems(items));
  const [savedId, setSavedId] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [mutateInsert] = useMutateAction(upsertAgendaItemAction);
  const [mutateUpdate] = useMutateAction(updateAgendaItemAction);
  const [mutateDelete] = useMutateAction(deleteAgendaItemAction);

  React.useEffect(() => { setLocalItems(sortItems(items)); }, [items]);

  const showSaved = useCallback((id: number) => {
    setSavedId(id);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setSavedId(null), 1500);
  }, []);

  const handleAdd = async () => {
    const maxOrder = localItems.length > 0 ? Math.max(...localItems.map(i => i.order_index)) + 1 : 0;
    const result = await mutateInsert({ meetingId, section, content: '', orderIndex: maxOrder }) as AgendaItem[];
    const created = Array.isArray(result) && result[0] ? result[0] : null;
    const newItem: AgendaItem = created ?? { id: -Date.now(), meeting_id: meetingId, section, content: '', order_index: maxOrder, is_priority: false };
    setLocalItems(prev => sortItems([...prev, newItem]));
    onItemsChanged?.();
  };

  const handleChange = (id: number, value: string) => {
    setLocalItems(prev => prev.map(it => it.id === id ? { ...it, content: value } : it));
  };

  const handleBlur = async (item: AgendaItem) => {
    if (item.id < 0) return;
    await mutateUpdate({ id: item.id, content: item.content, isPriority: item.is_priority ?? false });
    showSaved(item.id);
    onItemsChanged?.();
  };

  const handleTogglePriority = async (id: number) => {
    const updated = localItems.map(it => it.id === id ? { ...it, is_priority: !it.is_priority } : it);
    setLocalItems(sortItems(updated));
    const item = updated.find(it => it.id === id);
    if (item && item.id > 0) {
      await mutateUpdate({ id: item.id, content: item.content, isPriority: item.is_priority ?? false });
      onItemsChanged?.();
    }
  };

  const handleDelete = async (id: number) => {
    setLocalItems(prev => prev.filter(it => it.id !== id));
    if (id > 0) await mutateDelete({ id });
    onItemsChanged?.();
  };

  if (readOnly) {
    return (
      <div className="space-y-1.5">
        {localItems.length === 0 ? (
          <p className="text-[12px] text-muted-foreground italic py-1">—</p>
        ) : (
          localItems.map(item => (
            <div
              key={item.id}
              className={`text-[13px] text-foreground py-1.5 px-2.5 rounded-lg border ${
                item.is_priority
                  ? 'bg-orange-50 border-orange-200 border-l-2 border-l-orange-400'
                  : 'bg-[rgb(246_247_251)] border-[rgb(226_228_240)] border-l-2 border-l-[rgb(124_77_255_/_0.25)]'
              }`}
            >
              <div className="flex items-start gap-1.5">
                {item.is_priority && <Flag className="h-3 w-3 text-orange-500 flex-shrink-0 mt-0.5" />}
                <span>{item.content || <span className="italic text-muted-foreground">—</span>}</span>
              </div>
            </div>
          ))
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {localItems.map(item => (
        <div
          key={item.id}
          className={`flex gap-2 items-start group rounded-lg border p-1.5 transition-colors ${
            item.is_priority ? 'border-orange-200 bg-orange-50' : 'border-transparent bg-transparent'
          }`}
        >
          {/* Priority flag */}
          <button
            title={item.is_priority ? 'Remove priority' : 'Mark as priority (moves to top)'}
            onClick={() => handleTogglePriority(item.id)}
            className={`mt-1.5 flex-shrink-0 p-0.5 rounded transition-colors ${
              item.is_priority
                ? 'text-orange-500 hover:text-orange-700'
                : 'text-muted-foreground/30 hover:text-orange-400 opacity-0 group-hover:opacity-100'
            }`}
          >
            <Flag className="h-3.5 w-3.5" fill={item.is_priority ? 'currentColor' : 'none'} />
          </button>

          <Textarea
            className="flex-1 min-h-[38px] text-[13px] resize-y border-[rgb(226_228_240)] focus-visible:ring-[#7c4dff] focus-visible:ring-1 bg-white rounded-lg"
            placeholder={placeholder}
            value={item.content}
            onChange={e => handleChange(item.id, e.target.value)}
            onBlur={() => handleBlur(item)}
          />

          <div className="flex flex-col items-center gap-1 pt-1.5">
            {savedId === item.id && (
              <Check className="h-3 w-3 text-green-500" />
            )}
            <button
              onClick={() => handleDelete(item.id)}
              className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-red-500 p-0.5"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}

      <button
        className="flex items-center gap-1.5 text-[12px] font-medium text-[#7c4dff] hover:text-[#5a2fd4] transition-colors py-1 pl-0.5"
        onClick={handleAdd}
      >
        <Plus className="h-3.5 w-3.5" /> Add Comment
      </button>
    </div>
  );
}
