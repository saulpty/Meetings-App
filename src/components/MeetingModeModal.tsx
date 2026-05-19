'use client';

import React from 'react';
import { X, Sparkles } from 'lucide-react';

type ParsedBlock =
  | { type: 'header'; text: string }
  | { type: 'bullet'; text: string; priority: boolean }
  | { type: 'text'; text: string; priority: boolean };

const HEADER_COLORS: { match: string[]; border: string; text: string; dot: string }[] = [
  { match: ['personnel', 'new hire', 'vacanc', 'pto', 'leave', 'milestone', 'active case', 'headcount', 'seat'],
    border: 'border-violet-400', text: 'text-violet-700', dot: 'bg-violet-500' },
  { match: ['office', 'operation', 'facility', 'it'],
    border: 'border-sky-400', text: 'text-sky-700', dot: 'bg-sky-500' },
  { match: ['budget', 'spend', 'financ', 'cost'],
    border: 'border-emerald-400', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  { match: ['hr', 'compliance', 'human resource'],
    border: 'border-rose-400', text: 'text-rose-700', dot: 'bg-rose-500' },
  { match: ['quarterly', 'tim', 'saul', 'marcela', 'arelis', 'update'],
    border: 'border-amber-400', text: 'text-amber-700', dot: 'bg-amber-500' },
  { match: ['transcript', 'other', 'additional', 'follow'],
    border: 'border-gray-300', text: 'text-gray-600', dot: 'bg-gray-400' },
];

function getColor(header: string) {
  const h = header.toLowerCase();
  for (const c of HEADER_COLORS) {
    if (c.match.some(m => h.includes(m))) return c;
  }
  return { border: 'border-[#7c4dff]', text: 'text-[#7c4dff]', dot: 'bg-[#7c4dff]' };
}

function parseBrief(raw: string): ParsedBlock[] {
  if (!raw.trim()) return [];
  const blocks: ParsedBlock[] = [];
  for (const line of raw.split('\n')) {
    const t = line.trim();
    if (!t) continue;
    if (/^#{1,3}\s+/.test(t) || /^[A-Z][A-Z &\/\-]{3,}$/.test(t.replace(/[*_]/g, '')) || /^\*\*[^*]+\*\*:?\s*$/.test(t)) {
      blocks.push({ type: 'header', text: t.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '').replace(/:$/, '').trim() });
      continue;
    }
    const bm = t.match(/^[-*•]\s+(.+)/) || t.match(/^\d+\.\s+(.+)/);
    if (bm) {
      const priority = /\[priority\]/i.test(bm[1]);
      blocks.push({ type: 'bullet', text: bm[1].replace(/\[PRIORITY\]/gi, '').trim(), priority });
      continue;
    }
    const priority = /\[priority\]/i.test(t);
    blocks.push({ type: 'text', text: t.replace(/\[PRIORITY\]/gi, '').trim(), priority });
  }
  return blocks;
}

type Props = {
  title: string;
  brief: string;
  generatedAt?: string | null;
  onClose: () => void;
};

export default function MeetingModeModal({ title, brief, generatedAt, onClose }: Props) {
  const blocks = parseBrief(brief);
  let currentColor = getColor('');

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#0f0720' }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-8 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Sparkles className="h-5 w-5 text-purple-300" />
          <div>
            <span className="text-white font-bold text-base tracking-wide">Meeting Mode</span>
            <span className="ml-3 text-purple-300 text-sm">{title}</span>
          </div>
          {generatedAt && (
            <span className="text-[11px] text-purple-400 border border-purple-700 px-2 py-0.5 rounded-full">
              Generated {new Date(generatedAt).toLocaleString()}
            </span>
          )}
        </div>
        <button
          onClick={onClose}
          className="flex items-center gap-2 text-purple-300 hover:text-white border border-purple-700 hover:border-white px-3 py-1.5 rounded-lg transition-colors text-sm"
        >
          <X className="h-4 w-4" /> Exit Meeting Mode
        </button>
      </div>

      {/* Brief content */}
      <div className="flex-1 overflow-y-auto px-8 py-8 max-w-3xl mx-auto w-full">
        {!brief.trim() ? (
          <p className="text-purple-400 text-xl italic text-center mt-20">No brief generated yet.</p>
        ) : (
          <div className="space-y-2">
            {blocks.map((block, i) => {
              if (block.type === 'header') {
                currentColor = getColor(block.text);
                return (
                  <div key={i} className={`flex items-center gap-3 mt-8 first:mt-0 pb-2 border-b-2 ${currentColor.border}`}>
                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${currentColor.dot}`} />
                    <span className={`text-[13px] font-black uppercase tracking-[0.18em] ${currentColor.text}`}>
                      {block.text}
                    </span>
                  </div>
                );
              }
              if (block.type === 'bullet') {
                return (
                  <div key={i} className={`flex items-start gap-3 py-1.5 px-2 rounded-lg ${block.priority ? 'bg-orange-950/40' : ''}`}>
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-[10px] ${currentColor.dot}`} />
                    <span className={`text-xl leading-relaxed flex-1 ${block.priority ? 'text-orange-200 font-medium' : 'text-white'}`}>
                      {block.text}
                    </span>
                    {block.priority && (
                      <span className="text-[11px] font-bold text-orange-400 bg-orange-900/50 border border-orange-700 px-2 py-0.5 rounded-full flex-shrink-0 mt-1">
                        PRIORITY
                      </span>
                    )}
                  </div>
                );
              }
              return (
                <p key={i} className={`text-xl leading-relaxed py-1 px-2 ${block.priority ? 'text-orange-200' : 'text-gray-200'}`}>
                  {block.text}
                  {block.priority && <span className="ml-2 text-[11px] font-bold text-orange-400 bg-orange-900/50 border border-orange-700 px-2 py-0.5 rounded-full">PRIORITY</span>}
                </p>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
