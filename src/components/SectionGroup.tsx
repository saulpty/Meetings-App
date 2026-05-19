'use client';

import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { GripVertical, Flag } from 'lucide-react';
import AgendaSection, { AgendaItem } from '@/components/AgendaSection';

export type SubSection = {
  key: string;
  label: string;
  placeholder?: string;
};

export type GroupColor = {
  header: string;
  headerText: string;
  triggerHover: string;
  chevron: string;
  priorityBorder: string;
  priorityGlow: string;
};

type SortableRowProps = {
  sec: SubSection;
  items: AgendaItem[];
  color: GroupColor;
  readOnly: boolean;
  meetingId: number;
  openSections: string[];
  onItemsChanged: () => void;
};

function SortableRow({ sec, items, color, readOnly, meetingId, openSections, onItemsChanged }: SortableRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sec.key });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    position: 'relative' as const,
    zIndex: isDragging ? 50 : 'auto',
  };

  const hasPriority = items.some(i => i.is_priority);

  return (
    <div ref={setNodeRef} style={style} className="border-t border-[rgb(226_228_240)] first:border-t-0">
      <AccordionItem
        value={sec.key}
        style={{ border: 'none' }}
        className={hasPriority ? 'bg-orange-50/40' : ''}
      >
        <AccordionTrigger className={`px-3 py-2 text-[13px] font-medium hover:no-underline gap-2 ${color.triggerHover} ${color.chevron}`}>
          {/* Drag handle */}
          <span
            {...attributes}
            {...listeners}
            className="flex-shrink-0 text-muted-foreground/40 hover:text-muted-foreground cursor-grab active:cursor-grabbing p-0.5 -ml-1 touch-none"
            onClick={e => e.stopPropagation()}
          >
            <GripVertical className="h-3.5 w-3.5" />
          </span>

          <span className="text-left flex-1 flex items-center gap-2">
            {sec.label}
            {hasPriority && <Flag className="h-3 w-3 text-orange-500 flex-shrink-0" fill="currentColor" />}
          </span>

          {items.length > 0 && (
            <span className="text-[11px] text-muted-foreground font-normal bg-[rgb(240_241_248)] px-2 py-0.5 rounded-full mr-1">
              {items.length}
            </span>
          )}
        </AccordionTrigger>
        <AccordionContent className="px-3.5 pb-3 pt-1.5 border-t border-[rgb(226_228_240)]">
          <AgendaSection
            meetingId={meetingId}
            section={sec.key}
            items={items}
            placeholder={sec.placeholder}
            readOnly={readOnly}
            onItemsChanged={onItemsChanged}
          />
        </AccordionContent>
      </AccordionItem>
    </div>
  );
}

type Props = {
  groupKey: string;
  groupLabel: string;
  color: GroupColor;
  sections: SubSection[];
  grouped: Record<string, AgendaItem[]>;
  meetingId: number;
  readOnly?: boolean;
  defaultOpen?: string[];
  onItemsChanged: () => void;
  // External collapse/expand control — increment to trigger
  collapseSignal?: number;
  expandSignal?: number;
};

export default function SectionGroup({
  groupLabel, color, sections, grouped, meetingId, readOnly = false, defaultOpen = [], onItemsChanged, collapseSignal, expandSignal,
}: Props) {
  const [orderedSections, setOrderedSections] = useState<SubSection[]>(sections);
  const [openSections, setOpenSections] = useState<string[]>(defaultOpen);

  // React to external collapse/expand signals
  React.useEffect(() => { if (collapseSignal) setOpenSections([]); }, [collapseSignal]);
  React.useEffect(() => { if (expandSignal) setOpenSections(orderedSections.map(s => s.key)); }, [expandSignal, orderedSections]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const totalItems = orderedSections.reduce((acc, s) => acc + (grouped[s.key]?.length ?? 0), 0);
  const hasAnyPriority = orderedSections.some(s => (grouped[s.key] ?? []).some(i => i.is_priority));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrderedSections(prev => {
      const oldIndex = prev.findIndex(s => s.key === active.id);
      const newIndex = prev.findIndex(s => s.key === over.id);
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  return (
    <div
      className={`rounded-xl overflow-hidden border shadow-[0_1px_4px_rgba(0,0,0,0.06)] transition-all duration-300 ${
        hasAnyPriority
          ? `${color.priorityBorder} ${color.priorityGlow}`
          : 'border-[rgb(226_228_240)]'
      }`}
    >
      {/* Group header */}
      <div className={`flex items-center justify-between px-3.5 py-2 ${color.header}`}>
        <span className={`text-[12px] font-bold uppercase tracking-wider ${color.headerText}`}>
          {groupLabel}
        </span>
        <div className="flex items-center gap-2">
          {hasAnyPriority && (
            <span className="flex items-center gap-1 text-[11px] font-semibold bg-white/30 text-white px-2 py-0.5 rounded-full">
              <Flag className="h-3 w-3" fill="currentColor" /> Priority
            </span>
          )}
          {totalItems > 0 && (
            <span className="text-[11px] font-semibold bg-white/25 text-white px-2 py-0.5 rounded-full">
              {totalItems}
            </span>
          )}
        </div>
      </div>

      {/* Sortable sub-sections */}
      <div className="bg-white">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={orderedSections.map(s => s.key)} strategy={verticalListSortingStrategy}>
            <Accordion type="multiple" value={openSections} onValueChange={setOpenSections}>
              {orderedSections.map(sec => (
                <SortableRow
                  key={sec.key}
                  sec={sec}
                  items={grouped[sec.key] ?? []}
                  color={color}
                  readOnly={readOnly}
                  meetingId={meetingId}
                  openSections={openSections}
                  onItemsChanged={onItemsChanged}
                />
              ))}
            </Accordion>
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}
