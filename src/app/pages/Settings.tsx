'use client';

import React, { useEffect, useState } from 'react';
import { useLoadAction, useMutateAction } from '@uibakery/data';
import { Separator } from '@/components/ui/separator';
import { Toaster } from '@/components/ui/toaster';
import { useToast } from '@/hooks/use-toast';
import { Users, Palette, Info, SlidersHorizontal, Plus, Trash2, Check, X, Loader2, Pencil } from 'lucide-react';
import getSettingsAction from '@/actions/getSettings';
import upsertSettingAction from '@/actions/upsertSetting';

type TeamMember = { name: string; role: string };

const TONE_SECTIONS = [
  { key: 'tone_headcount',         label: 'Headcount' },
  { key: 'tone_available_seats',   label: 'Available Seats' },
  { key: 'tone_new_hires',         label: 'New Hires' },
  { key: 'tone_vacancies',         label: 'Vacancies' },
  { key: 'tone_pto_leave',         label: 'PTO / Leave' },
  { key: 'tone_milestones',        label: 'Milestones' },
  { key: 'tone_active_cases',      label: 'Active Cases' },
  { key: 'tone_office_operations', label: 'Office Operations' },
  { key: 'tone_budget_spend',      label: 'Budget / Spend' },
  { key: 'tone_hr_compliance',     label: 'HR & Compliance' },
  { key: 'tone_quarterly_updates', label: 'Quarterly Updates' },
  { key: 'tone_other_notes',       label: 'Other Notes' },
];

export default function Settings() {
  const { toast } = useToast();
  const [settingsData, settingsLoading, , reloadSettings] = useLoadAction(getSettingsAction, [], {});
  const [upsert, upserting] = useMutateAction(upsertSettingAction);

  // -- Team state --
  const [teamMembers, setTeamMembers]     = useState<TeamMember[]>([]);
  const [editingIdx, setEditingIdx]       = useState<number | null>(null);
  const [editName, setEditName]           = useState('');
  const [editRole, setEditRole]           = useState('');
  const [addingMember, setAddingMember]   = useState(false);
  const [newName, setNewName]             = useState('');
  const [newRole, setNewRole]             = useState('');
  const [savingTeam, setSavingTeam]       = useState(false);

  // -- Tone state --
  const [tones, setTones]                 = useState<Record<string, string>>({});
  const [editingTone, setEditingTone]     = useState<string | null>(null);
  const [toneValue, setToneValue]         = useState('');
  const [savingTone, setSavingTone]       = useState(false);

  // Parse settings on load
  useEffect(() => {
    if (!Array.isArray(settingsData)) return;
    const rows = settingsData as { setting_key: string; setting_value: string }[];
    const map: Record<string, string> = {};
    for (const r of rows) map[r.setting_key] = r.setting_value;

    // Team
    if (map['team_members']) {
      try { setTeamMembers(JSON.parse(map['team_members'])); } catch { /* ignore */ }
    }
    // Tones
    const t: Record<string, string> = {};
    for (const s of TONE_SECTIONS) {
      if (map[s.key]) t[s.key] = map[s.key];
    }
    setTones(t);
  }, [settingsData]);

  // ---- Team handlers ----
  const startEditMember = (idx: number) => {
    setEditingIdx(idx);
    setEditName(teamMembers[idx].name);
    setEditRole(teamMembers[idx].role);
  };
  const cancelEditMember = () => setEditingIdx(null);
  const saveEditMember = async () => {
    if (!editName.trim()) return;
    const updated = teamMembers.map((m, i) =>
      i === editingIdx ? { name: editName.trim(), role: editRole.trim() } : m
    );
    await saveTeam(updated);
    setEditingIdx(null);
  };
  const deleteMember = async (idx: number) => {
    const updated = teamMembers.filter((_, i) => i !== idx);
    await saveTeam(updated);
  };
  const addMember = async () => {
    if (!newName.trim()) return;
    const updated = [...teamMembers, { name: newName.trim(), role: newRole.trim() }];
    await saveTeam(updated);
    setNewName(''); setNewRole(''); setAddingMember(false);
  };
  const saveTeam = async (members: TeamMember[]) => {
    setSavingTeam(true);
    try {
      await upsert({ key: 'team_members', value: JSON.stringify(members) });
      setTeamMembers(members);
      toast({ title: 'Team saved', description: 'Team members updated.' });
    } catch (e) {
      console.error('saveTeam error', e);
      toast({ title: 'Error', description: 'Could not save team.', variant: 'destructive' });
    } finally {
      setSavingTeam(false);
    }
  };

  // ---- Tone handlers ----
  const startEditTone = (key: string) => {
    setEditingTone(key);
    setToneValue(tones[key] ?? '');
  };
  const cancelEditTone = () => setEditingTone(null);
  const saveTone = async () => {
    if (!editingTone) return;
    setSavingTone(true);
    try {
      await upsert({ key: editingTone, value: toneValue.trim() });
      setTones(prev => ({ ...prev, [editingTone]: toneValue.trim() }));
      toast({ title: 'Tone saved', description: 'AI tone instruction updated.' });
      setEditingTone(null);
    } catch (e) {
      console.error('saveTone error', e);
      toast({ title: 'Error', description: 'Could not save tone.', variant: 'destructive' });
    } finally {
      setSavingTone(false);
    }
  };

  if (settingsLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-5 w-5 animate-spin text-[#7c4dff]" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto">
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-foreground mb-1">Settings</h1>
      <p className="text-sm text-muted-foreground mb-6">App preferences, team, and AI configuration.</p>

      {/* Brand */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-3">
          <Palette className="h-4 w-4 text-[#7c4dff]" />
          <h2 className="text-base font-semibold text-foreground">Brand</h2>
        </div>
        <div className="bg-[rgb(246_247_251)] rounded-xl p-4 border border-[rgb(226_228_240)]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex-shrink-0" style={{ background: 'linear-gradient(135deg, #C8102E 0%, #7c4dff 100%)' }} />
            <div>
              <p className="text-sm font-medium">Panama SYNC</p>
              <p className="text-xs text-muted-foreground">GAFHSP Leadership · Every Thursday</p>
            </div>
          </div>
        </div>
      </section>

      <Separator className="my-6" />

      {/* Team */}
      <section className="mb-8">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#7c4dff]" />
            <h2 className="text-base font-semibold text-foreground">Team</h2>
          </div>
          <button
            onClick={() => { setAddingMember(true); setNewName(''); setNewRole(''); }}
            disabled={savingTeam}
            className="flex items-center gap-1 text-[11px] font-medium text-[#7c4dff] hover:bg-[rgb(124_77_255_/_0.08)] px-2.5 py-1 rounded-lg border border-[#7c4dff]/30 transition-colors"
          >
            <Plus className="h-3 w-3" /> Add member
          </button>
        </div>

        <div className="rounded-xl border border-[rgb(226_228_240)] overflow-hidden bg-white">
          {teamMembers.map((u, i) => (
            <div key={i} className={`${i !== 0 ? 'border-t border-[rgb(226_228_240)]' : ''}`}>
              {editingIdx === i ? (
                <div className="flex items-center gap-2 px-4 py-3">
                  <div className="w-8 h-8 rounded-full bg-[rgb(124_77_255_/_0.12)] flex-shrink-0 flex items-center justify-center text-xs font-bold text-[#7c4dff]">
                    {(editName || u.name).charAt(0)}
                  </div>
                  <div className="flex-1 flex flex-col gap-1.5">
                    <input
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      placeholder="Full name"
                      className="text-sm border border-[rgb(226_228_240)] rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-[#7c4dff] w-full"
                    />
                    <input
                      value={editRole}
                      onChange={e => setEditRole(e.target.value)}
                      placeholder="Role / title"
                      className="text-xs border border-[rgb(226_228_240)] rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-[#7c4dff] w-full text-muted-foreground"
                    />
                  </div>
                  <button onClick={saveEditMember} disabled={savingTeam} className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 disabled:opacity-50">
                    {savingTeam ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  </button>
                  <button onClick={cancelEditMember} className="p-1.5 rounded-lg text-muted-foreground hover:bg-gray-100">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-4 py-3 group">
                  <div className="w-8 h-8 rounded-full bg-[rgb(124_77_255_/_0.12)] flex-shrink-0 flex items-center justify-center text-xs font-bold text-[#7c4dff]">
                    {u.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.role}</p>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => startEditMember(i)} className="p-1.5 rounded-lg text-muted-foreground hover:text-[#7c4dff] hover:bg-[rgb(124_77_255_/_0.08)] transition-colors">
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button onClick={() => deleteMember(i)} disabled={savingTeam} className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {addingMember && (
            <div className="flex items-center gap-2 px-4 py-3 border-t border-[rgb(226_228_240)] bg-[rgb(246_247_251)]">
              <div className="w-8 h-8 rounded-full bg-[rgb(124_77_255_/_0.12)] flex-shrink-0 flex items-center justify-center text-xs font-bold text-[#7c4dff]">
                {newName.charAt(0) || '+'}
              </div>
              <div className="flex-1 flex flex-col gap-1.5">
                <input
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="Full name"
                  autoFocus
                  className="text-sm border border-[rgb(226_228_240)] rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-[#7c4dff] w-full"
                />
                <input
                  value={newRole}
                  onChange={e => setNewRole(e.target.value)}
                  placeholder="Role / title"
                  className="text-xs border border-[rgb(226_228_240)] rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-[#7c4dff] w-full text-muted-foreground"
                />
              </div>
              <button onClick={addMember} disabled={savingTeam || !newName.trim()} className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 disabled:opacity-50">
                {savingTeam ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              </button>
              <button onClick={() => setAddingMember(false)} className="p-1.5 rounded-lg text-muted-foreground hover:bg-gray-100">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>

      <Separator className="my-6" />

      {/* AI Tone Config */}
      <section className="mb-8">
        <div className="flex items-center gap-2 mb-1">
          <SlidersHorizontal className="h-4 w-4 text-[#7c4dff]" />
          <h2 className="text-base font-semibold text-foreground">AI Brief Tone — Per Section</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Controls how the AI writes each section of the pre-meeting and post-meeting briefs. Be specific about length, style, and what to include.
        </p>
        <div className="rounded-xl border border-[rgb(226_228_240)] overflow-hidden bg-white">
          {TONE_SECTIONS.map((s, i) => (
            <div key={s.key} className={`${i !== 0 ? 'border-t border-[rgb(226_228_240)]' : ''}`}>
              {editingTone === s.key ? (
                <div className="px-4 py-3 flex flex-col gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7c4dff]">{s.label}</p>
                  <textarea
                    value={toneValue}
                    onChange={e => setToneValue(e.target.value)}
                    rows={3}
                    className="text-sm border border-[rgb(226_228_240)] rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#7c4dff] w-full resize-none leading-relaxed"
                  />
                  <div className="flex gap-2 justify-end">
                    <button onClick={cancelEditTone} className="text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-lg border border-[rgb(226_228_240)] hover:bg-[rgb(246_247_251)] transition-colors">
                      Cancel
                    </button>
                    <button
                      onClick={saveTone}
                      disabled={savingTone}
                      className="flex items-center gap-1.5 text-xs font-medium text-white px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                      style={{ background: 'linear-gradient(135deg, #0c2340 0%, #1565c0 100%)' }}
                    >
                      {savingTone ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 px-4 py-3 group">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7c4dff] mb-0.5">{s.label}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">{tones[s.key] ?? '—'}</p>
                  </div>
                  <button
                    onClick={() => startEditTone(s.key)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-[#7c4dff] hover:bg-[rgb(124_77_255_/_0.08)] transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0 mt-0.5"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <Separator className="my-6" />

      {/* About */}
      <section>
        <div className="flex items-center gap-2 mb-3">
          <Info className="h-4 w-4 text-[#7c4dff]" />
          <h2 className="text-base font-semibold text-foreground">About</h2>
        </div>
        <div className="bg-[rgb(246_247_251)] rounded-xl p-4 border border-[rgb(226_228_240)] text-sm text-muted-foreground space-y-1">
          <p><strong className="text-foreground">App:</strong> Panama SYNC</p>
          <p><strong className="text-foreground">Organization:</strong> GAF Healthcare Services Panama (GAFHSP)</p>
          <p><strong className="text-foreground">Version:</strong> 1.0.0</p>
          <p><strong className="text-foreground">Meeting cadence:</strong> Every Thursday</p>
        </div>
      </section>

      <Toaster />
    </div>
    </div>
  );
}
