'use client';

import '@/index.css';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import Layout from '@/components/Layout';
import Home from '@/app/pages/Home';
import PastMeetings from '@/app/pages/PastMeetings';
import PastMeetingDetail from '@/app/pages/PastMeetingDetail';
import AllTasks from '@/app/pages/AllTasks';
import Settings from '@/app/pages/Settings';
import Search from '@/app/pages/Search';
import { SearchProvider } from '@/lib/searchContext';

export default function App() {
  return (
    <BrowserRouter>
      <SearchProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="past-meetings" element={<PastMeetings />} />
            <Route path="past-meetings/:id" element={<PastMeetingDetail />} />
            <Route path="tasks" element={<AllTasks />} />
            <Route path="settings" element={<Settings />} />
            <Route path="search" element={<Search />} />
          </Route>
        </Routes>
        <Toaster />
      </SearchProvider>
    </BrowserRouter>
  );
}
