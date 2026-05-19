'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLoadAction, useMutateAction } from '@uibakery/data';
import { Textarea } from '@/components/ui/textarea';
import { ChevronDown, ChevronUp, Sparkles, Save, FileText, Check, AlertCircle, Loader2, ChevronsUpDown, Pencil, Eye, Flag, Maximize2 } from 'lucide-react';
import getMeetingBriefAction from '@/actions/getMeetingBrief';
import saveMeetingBriefAction from '@/actions/saveMeetingBrief';
import generateBriefAIAction from '@/actions/generateBriefAI';
import getSettingsAction from '@/actions/getSettings';
import MeetingModeModal from '@/components/MeetingModeModal';
import { AgendaItem } from '@/components/AgendaSection';

type BriefRow = { id: number; brief: string; transcript: string; brief_generated_at?: string };

const SECTION_DEFS = [
  { key: 'headcount',              label: 'Headcount' },
  { key: 'available_seats',        label: 'Available Seats' },
  { key: 'new_hires',              label: 'New Hires' },
  { key: 'vacancies',              label: 'Vacancies' },
  { key: 'pto_leave',              label: 'PTO / Leave' },
  { key: 'milestones',             label: 'Milestones' },
  { key: 'personnel_active_cases', label: 'Active Cases' },
  { key: 'office_operations',      label: 'Office Operations' },
  { key: 'budget_spend',           label: 'Budget / Spend' },
  { key: 'hr_compliance',          label: 'HR & Compliance' },
  { key: 'quarterly_tim',          label: 'Quarterly — Tim' },
  { key: 'quarterly_saul',         label: 'Quarterly — Saul' },
  { key: 'quarterly_marcela',      label: 'Quarterly — Marcela' },
  { key: 'quarterly_arelis',       label: 'Quarterly — Arelis' },
];

// Map header keywords → color palette
const HEADER_COLORS: { match: string[]; bg: string; text: string; dot: string }[] = [
  { match: ['personnel', 'new hire', 'vacanc', 'pto', 'leave', 'milestone', 'active case', 'headcount', 'seat'],
    bg: 'bg-violet-100', text: 'text-violet-700', dot: 'bg-violet-500' },
  { match: ['office', 'operation', 'facility', 'it'],
    bg: 'bg-sky-100', text: 'text-sky-700', dot: 'bg-sky-500' },
  { match: ['budget', 'spend', 'financ', 'cost'],
    bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  { match: ['hr', 'compliance', 'human resource'],
    bg: 'bg-rose-100', text: 'text-rose-700', dot: 'bg-rose-500' },
  { match: ['quarterly', 'tim', 'saul', 'marcela', 'arelis', 'update'],
    bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-500' },
  { match: ['transcript', 'other', 'additional'],
    bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' },
];

function getHeaderColor(header: string) {
  const h = header.toLowerCase();
  for (const c of HEADER_COLORS) {
    if (c.match.some(m => h.includes(m))) return c;
  }
  return { bg: 'bg-[rgb(240_241_248)]', text: 'text-foreground', dot: 'bg-[#7c4dff]' };
}

type ParsedBlock =
  | { type: 'header'; text: string }
  | { type: 'bullet'; text: string; priority: boolean }
  | { type: 'text'; text: string; priority: boolean };

function parseBrief(raw: string): ParsedBlock[] {
  if (!raw.trim()) return [];
  const blocks: ParsedBlock[] = [];
  const lines = raw.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Headers: ### or ## or ALL CAPS standalone or **text**
    const isMarkdownHeader = /^#{1,3}\s+/.test(trimmed);
    const isAllCapsHeader = /^[A-Z][A-Z &\/\-]{3,}$/.test(trimmed.replace(/[*_]/g, ''));
    const isBoldHeader = /^\*\*[^*]+\*\*:?\s*$/.test(trimmed);

    if (isMarkdownHeader || isAllCapsHeader || isBoldHeader) {
      const text = trimmed.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '').replace(/:$/, '').trim();
      blocks.push({ type: 'header', text });
      continue;
    }

    // Bullets: -, *, •
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)/);
    if (bulletMatch) {
      const text = bulletMatch[1];
      const priority = /\[priority\]/i.test(text);
      blocks.push({ type: 'bullet', text: text.replace(/\[PRIORITY\]/gi, '').trim(), priority });
      continue;
    }

    // Numbered lists
    const numberedMatch = trimmed.match(/^\d+\.\s+(.+)/);
    if (numberedMatch) {
      const text = numberedMatch[1];
      const priority = /\[priority\]/i.test(text);
      blocks.push({ type: 'bullet', text: text.replace(/\[PRIORITY\]/gi, '').trim(), priority });
      continue;
    }

    // Plain text
    const priority = /\[priority\]/i.test(trimmed);
    blocks.push({ type: 'text', text: trimmed.replace(/\[PRIORITY\]/gi, '').trim(), priority });
  }

  return blocks;
}

function BriefRenderer({ content }: { content: string }) {
  if (!content.trim()) {
    return <p className="text-[13px] text-muted-foreground italic py-2">No brief yet — click Generate Brief to create one.</p>;
  }

  const blocks = parseBrief(content);
  const elements: React.ReactNode[] = [];
  let currentHeaderColor = getHeaderColor('');

  blocks.forEach((block, i) => {
    if (block.type === 'header') {
      currentHeaderColor = getHeaderColor(block.text);
      elements.push(
        <div key={i} className={`flex items-center gap-2 mt-4 first:mt-0 mb-2 px-2.5 py-1.5 rounded-lg ${currentHeaderColor.bg}`}>
          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${currentHeaderColor.dot}`} />
          <span className={`text-[11px] font-bold uppercase tracking-wider ${currentHeaderColor.text}`}>
            {block.text}
          </span>
        </div>
      );
    } else if (block.type === 'bullet') {
      elements.push(
        <div key={i} className={`flex items-start gap-2 py-1 pl-2 pr-1 rounded-md ${block.priority ? 'bg-orange-50' : ''}`}>
          <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-[7px] ${currentHeaderColor.dot}`} />
          <span className="text-[13px] text-foreground leading-relaxed flex-1">{block.text}</span>
          {block.priority && (
            <span className="flex items-center gap-0.5 text-[10px] font-semibold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-full flex-shrink-0 mt-0.5">
              <Flag className="h-2.5 w-2.5" fill="currentColor" /> Priority
            </span>
          )}
        </div>
      );
    } else {
      elements.push(
        <p key={i} className={`text-[13px] leading-relaxed py-0.5 px-2 ${block.priority ? 'text-orange-700 font-medium' : 'text-foreground'}`}>
          {block.text}
          {block.priority && <span className="ml-2 text-[10px] font-semibold text-orange-600 bg-orange-100 px-1.5 py-0.5 rounded-full">Priority</span>}
        </p>
      );
    }
  });

  return <div className="space-y-0.5">{elements}</div>;
}

type Props = {
  meetingId: number;
  allItems: AgendaItem[];
  readOnly?: boolean;
  onCollapseAll?: () => void;
  onExpandAll?: () => void;
};

function buildPrompt(allItems: AgendaItem[], transcript: string): string {
  const sections: string[] = [];
  for (const sec of SECTION_DEFS) {
    const items = allItems.filter(i => i.section === sec.key);
    if (items.length === 0) continue;
    const lines = items.map(i => `  - ${i.content}${i.is_priority ? ' [PRIORITY]' : ''}`).join('\n');
    sections.push(`### ${sec.label}\n${lines}`);
  }
  let prompt = `Below are the agenda notes for this week's GAFHSP leadership meeting. Please generate a clear spoken brief for each section.\n\n${sections.join('\n\n')}`;
  if (transcript.trim()) {
    prompt += `\n\n### MEETING TRANSCRIPT / ADDITIONAL NOTES\n${transcript.trim()}`;
  }
  return prompt;
}

export default function MeetingBriefPanel({ meetingId, allItems, readOnly = false, onCollapseAll, onExpandAll }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [brief, setBrief] = useState('');
  const [transcript, setTranscript] = useState('');
  const [editingBrief, setEditingBrief] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [briefGenAt, setBriefGenAt] = useState<string | null>(null);
  const [meetingMode, setMeetingMode] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [briefData, briefLoading] = useLoadAction(
    getMeetingBriefAction, [meetingId], { meetingId }, { enabled: !!meetingId },
  );
  const [settingsData] = useLoadAction(getSettingsAction, [], {});
  const [mutateSave] = useMutateAction(saveMeetingBriefAction);
  const [mutateGenerate] = useMutateAction(generateBriefAIAction);

  useEffect(() => {
    if (Array.isArray(briefData) && briefData[0]) {
      const row = briefData[0] as BriefRow;
      setBrief(row.brief ?? '');
      setTranscript(row.transcript ?? '');
      setBriefGenAt(row.brief_generated_at ?? null);
    }
  }, [briefData]);

  const handleSave = useCallback(async (b: string, t: string) => {
    if (!meetingId) return;
    setSaving(true);
    try {
      await mutateSave({ meetingId, brief: b, transcript: t });
      setSaved(true);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }, [meetingId, mutateSave]);

  const buildToneRules = (): string => {
    if (!Array.isArray(settingsData)) return '';
    const rows = settingsData as { setting_key: string; setting_value: string }[];
    const map: Record<string, string> = {};
    for (const r of rows) map[r.setting_key] = r.setting_value;
    const TONE_MAP: { key: string; label: string }[] = [
      { key: 'tone_headcount', label: 'HEADCOUNT' },
      { key: 'tone_available_seats', label: 'AVAILABLE SEATS' },
      { key: 'tone_new_hires', label: 'NEW HIRES' },
      { key: 'tone_vacancies', label: 'VACANCIES' },
      { key: 'tone_pto_leave', label: 'PTO / LEAVE' },
      { key: 'tone_milestones', label: 'MILESTONES' },
      { key: 'tone_active_cases', label: 'ACTIVE CASES' },
      { key: 'tone_office_operations', label: 'OFFICE OPERATIONS' },
      { key: 'tone_budget_spend', label: 'BUDGET & SPEND' },
      { key: 'tone_hr_compliance', label: 'HR & COMPLIANCE' },
      { key: 'tone_quarterly_updates', label: 'QUARTERLY UPDATES' },
      { key: 'tone_other_notes', label: 'OTHER NOTES' },
    ];
    return TONE_MAP.filter(t => map[t.key]).map(t => `- ${t.label}: ${map[t.key]}`).join('\n');
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const prompt = buildPrompt(allItems, transcript);
      const toneRules = buildToneRules();
      const result = await mutateGenerate({ prompt, toneRules }) as { choices?: { message?: { content?: string } }[] } | null;
      const content = result?.choices?.[0]?.message?.content ?? '';
      if (!content) throw new Error('Empty response from AI');
      setBrief(content);
      setEditingBrief(false);
      setBriefGenAt(new Date().toISOString());
      await handleSave(content, transcript);
    } catch (e) {
      console.error('Brief generation error', e);
      setGenError('Failed to generate brief. Check your OpenAI connection.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
    {meetingMode && (
      <MeetingModeModal
        title="Pre-Meeting Brief"
        brief={brief}
        generatedAt={briefGenAt}
        onClose={() => setMeetingMode(false)}
      />
    )}
    <div className="rounded-xl border border-[rgb(226_228_240)] overflow-hidden bg-white shadow-[0_1px_6px_rgba(0,0,0,0.08)]">
      {/* Header bar */}
      <div
        className="flex items-center justify-between px-3.5 py-2.5 cursor-pointer select-none"
        style={{ background: 'linear-gradient(135deg, #1e0a3c 0%, #7c4dff 100%)' }}
        onClick={() => setIsOpen(p => !p)}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-purple-200" />
          <span className="text-[13px] font-bold text-white tracking-wide">Pre-Meeting Brief</span>
          <span className="text-[11px] text-purple-200 font-normal">· spoken-ready summary</span>
          {briefGenAt && (
            <span className="text-[10px] text-purple-300 border border-purple-600 px-2 py-0.5 rounded-full">
              {new Date(briefGenAt).toLocaleDateString()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
          <button onClick={onCollapseAll} className="flex items-center gap-1 text-[11px] text-purple-200 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition-colors">
            <ChevronUp className="h-3.5 w-3.5" /> Collapse All
          </button>
          <button onClick={onExpandAll} className="flex items-center gap-1 text-[11px] text-purple-200 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition-colors">
            <ChevronDown className="h-3.5 w-3.5" /> Expand All
          </button>
          <div className="w-px h-4 bg-white/20 mx-1" />
          {brief && (
            <button
              onClick={e => { e.stopPropagation(); setMeetingMode(true); }}
              title="Meeting Mode — fullscreen reading view"
              className="flex items-center gap-1 text-[11px] text-purple-200 hover:text-white px-2 py-1 rounded-lg hover:bg-white/10 transition-colors"
            >
              <Maximize2 className="h-3.5 w-3.5" /> Meeting Mode
            </button>
          )}
          <ChevronsUpDown className="h-4 w-4 text-purple-300 ml-1" />
        </div>
      </div>

      {isOpen && (
        <div className="divide-y divide-[rgb(226_228_240)]">

          {/* Transcript section */}
          <div className="p-3.5 space-y-2">
            <div className="flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-[#7c4dff]" />
              <span className="text-[12px] font-semibold text-foreground">Transcript / Extra Notes</span>
              <span className="text-[11px] text-muted-foreground ml-1">(paste anything — AI will sort it)</span>
            </div>
            <Textarea
              className="min-h-[70px] text-[12px] resize-y border-[rgb(226_228_240)] focus-visible:ring-[#7c4dff] focus-visible:ring-1 bg-[rgb(246_247_251)] rounded-lg"
              placeholder="Paste a transcript, voice note, or raw notes here…"
              value={transcript}
              onChange={e => setTranscript(e.target.value)}
              readOnly={readOnly}
            />
          </div>

          {/* Generate + brief display */}
          <div className="p-3.5 space-y-3">
            {/* Toolbar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {!readOnly && (
                  <button
                    onClick={handleGenerate}
                    disabled={generating || briefLoading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white transition-all disabled:opacity-60"
                    style={{ background: generating ? '#a78bfa' : 'linear-gradient(135deg, #7c4dff 0%, #b388ff 100%)' }}
                  >
                    {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    {generating ? 'Generating…' : 'Generate Brief'}
                  </button>
                )}
                {genError && (
                  <span className="flex items-center gap-1 text-[11px] text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" /> {genError}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {/* View / Edit toggle */}
                {!readOnly && brief && (
                  <button
                    onClick={() => setEditingBrief(p => !p)}
                    className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-[#7c4dff] border border-[rgb(226_228_240)] hover:border-[#7c4dff] px-2 py-1 rounded-lg transition-colors"
                  >
                    {editingBrief ? <><Eye className="h-3 w-3" /> View</> : <><Pencil className="h-3 w-3" /> Edit</>}
                  </button>
                )}
                {/* Save button */}
                {!readOnly && (
                  <button
                    onClick={() => handleSave(brief, transcript)}
                    disabled={saving}
                    className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-[#7c4dff] border border-[rgb(226_228_240)] hover:border-[#7c4dff] px-2 py-1 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {saved ? <><Check className="h-3 w-3 text-green-500" /><span className="text-green-600">Saved</span></> :
                     saving ? <><Loader2 className="h-3 w-3 animate-spin" />Saving…</> :
                     <><Save className="h-3 w-3" />Save</>}
                  </button>
                )}
              </div>
            </div>

            {/* Brief: rich view OR edit textarea */}
            <div className="rounded-xl border border-[rgb(226_228_240)] overflow-hidden">
              {editingBrief && !readOnly ? (
                <Textarea
                  className="min-h-[220px] text-[13px] leading-relaxed resize-y border-0 rounded-none focus-visible:ring-0 bg-white font-sans p-3.5"
                  value={brief}
                  onChange={e => setBrief(e.target.value)}
                  placeholder="Type your brief here…"
                />
              ) : (
                <div className="p-3.5 bg-white min-h-[80px]">
                  <BriefRenderer content={brief} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
}
