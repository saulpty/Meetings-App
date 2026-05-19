'use client';

import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Separator } from '@/components/ui/separator';
import { Home, Clock, CheckSquare, Settings, Search, PanelLeftClose, PanelLeftOpen, Globe, FileText, ChevronDown } from 'lucide-react';
import { useSearch } from '@/lib/searchContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, exact: true },
  { to: '/past-meetings', label: 'Past Meetings', icon: Clock, exact: false },
  { to: '/tasks', label: 'All Tasks', icon: CheckSquare, exact: false },
  { to: '/settings', label: 'Settings', icon: Settings, exact: false },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchValue, setSearchValue] = useState('');
  const [scopeOpen, setScopeOpen] = useState(false);
  const navigate = useNavigate();
  const scopeRef = useRef<HTMLDivElement>(null);
  const { scope, setScope, broadcastPageSearch } = useSearch();

  // Close dropdown on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (scopeRef.current && !scopeRef.current.contains(e.target as Node)) {
        setScopeOpen(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, []);

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || !searchValue.trim()) return;
    if (scope === 'global') {
      navigate(`/search?q=${encodeURIComponent(searchValue.trim())}`);
    } else {
      broadcastPageSearch(searchValue.trim());
    }
  };

  const handleScopeSelect = (s: 'global' | 'page') => {
    setScope(s);
    setScopeOpen(false);
    // Clear in-page search when switching back to global
    if (s === 'global') broadcastPageSearch('');
  };

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ background: 'rgb(246 247 251)' }}>
      {/* Sidebar */}
      <aside className={`flex flex-col flex-shrink-0 bg-white border-r border-[rgb(226_228_240)] transition-all duration-200 ${sidebarOpen ? 'w-[200px]' : 'w-[52px]'}`}>
        <div className="flex items-center gap-2.5 px-3 py-3.5 border-b border-[rgb(226_228_240)] min-h-[56px]">
          <div className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center shadow-sm" style={{ background: 'linear-gradient(135deg, #C8102E 0%, #7c4dff 100%)' }}>
            <span className="text-white font-black text-[10px] tracking-tight">PS</span>
          </div>
          {sidebarOpen && (
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-foreground leading-tight truncate">Panama SYNC</p>
              <p className="text-[10px] text-muted-foreground truncate">GAFHSP Leadership</p>
            </div>
          )}
        </div>

        <nav className="flex-1 py-2 px-1.5 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-[rgb(124_77_255_/_0.10)] text-[#7c4dff] font-semibold'
                    : 'text-[rgb(107_108_126)] hover:bg-[rgb(246_247_251)] hover:text-foreground'
                }`
              }
            >
              <item.icon className="h-[15px] w-[15px] flex-shrink-0" />
              {sidebarOpen && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[rgb(226_228_240)] p-1.5">
          <button
            className="w-full flex items-center justify-center h-8 rounded-lg text-muted-foreground hover:bg-[rgb(246_247_251)] hover:text-foreground transition-colors"
            onClick={() => setSidebarOpen(p => !p)}
          >
            {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center gap-3 px-4 py-0 border-b border-[rgb(226_228_240)] bg-white min-h-[56px]">
          <div className="flex items-center gap-0 flex-1 bg-[rgb(246_247_251)] rounded-lg border border-[rgb(226_228_240)] overflow-hidden">
            {/* Scope toggle */}
            <div className="relative flex-shrink-0" ref={scopeRef}>
              <button
                onClick={() => setScopeOpen(p => !p)}
                className="flex items-center gap-1.5 px-3 py-2 border-r border-[rgb(226_228_240)] text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-white transition-colors h-full"
              >
                {scope === 'global'
                  ? <Globe className="h-3 w-3 text-[#7c4dff]" />
                  : <FileText className="h-3 w-3 text-[#7c4dff]" />
                }
                <span className="hidden sm:block">{scope === 'global' ? 'Global' : 'This Page'}</span>
                <ChevronDown className="h-3 w-3" />
              </button>
              {scopeOpen && (
                <div className="absolute left-0 top-full mt-1 w-40 bg-white border border-[rgb(226_228_240)] rounded-xl shadow-lg z-50 py-1 overflow-hidden">
                  <button
                    onClick={() => handleScopeSelect('global')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-[12px] hover:bg-[rgb(246_247_251)] transition-colors ${scope === 'global' ? 'text-[#7c4dff] font-semibold' : 'text-foreground'}`}
                  >
                    <Globe className="h-3.5 w-3.5 flex-shrink-0" />
                    Global search
                  </button>
                  <button
                    onClick={() => handleScopeSelect('page')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-[12px] hover:bg-[rgb(246_247_251)] transition-colors ${scope === 'page' ? 'text-[#7c4dff] font-semibold' : 'text-foreground'}`}
                  >
                    <FileText className="h-3.5 w-3.5 flex-shrink-0" />
                    This page
                  </button>
                </div>
              )}
            </div>

            {/* Search input */}
            <div className="flex items-center gap-2 flex-1 px-3 py-2">
              <Search className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              <input
                className="flex-1 text-[13px] bg-transparent border-none outline-none placeholder:text-muted-foreground text-foreground"
                placeholder={scope === 'global' ? 'Search meetings, tasks, comments… (Enter)' : 'Filter this page… (Enter)'}
                value={searchValue}
                onChange={e => setSearchValue(e.target.value)}
                onKeyDown={handleSearch}
              />
              {searchValue && (
                <button
                  onClick={() => { setSearchValue(''); if (scope === 'page') broadcastPageSearch(''); }}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[rgb(124_77_255_/_0.12)] flex items-center justify-center">
              <span className="text-[11px] font-bold text-[#7c4dff]">S</span>
            </div>
            {sidebarOpen && <span className="text-[12px] font-medium text-muted-foreground hidden sm:block">Saul</span>}
          </div>
        </header>

        <main className="flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
