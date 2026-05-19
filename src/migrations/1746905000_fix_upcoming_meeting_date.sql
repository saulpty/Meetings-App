-- Fix the duplicate May 7th upcoming meeting — move it to May 14th
UPDATE meetings
SET meeting_date = '2026-05-14', updated_at = NOW()
WHERE id = 4 AND status = 'upcoming';
