# Requirements

## Summary
Panama SYNC is an internal weekly leadership meeting management app for GAF Healthcare Services Panama (GAFHSP). It helps ~5 users (Saul, Tim, Marcela, Arelis, Jesse) prepare upcoming Thursday meeting briefs, review previous meeting notes and tasks, and track open action items across all meetings. The app auto-pulls live personnel and HR data from Monday.com boards and offers an AI-powered Avoma meeting notes parser that classifies discussion points into agenda sections and proposes tasks for user review. Data is stored in a hosted Postgres database (Panama SYNC DB). Design is clean and minimal with GAF red (#C8102E) as the primary brand color.

## Use cases

- App Shell & Home Screen (Split-Pane Layout)
  1) App loads with a left sidebar containing: Home, Past Meetings, All Tasks, Settings (admin-only)
  2) The default landing page shows a two-pane layout: left pane = Previous Meeting (read-only), right pane = Upcoming Meeting (editable)
  3) Left pane displays the most recent past meeting with: date header, collapsible agenda sections (collapsed by default), and its task list with checkboxes and comment threads
  4) Right pane displays the upcoming Thursday meeting brief with all agenda sections editable
  5) Auto-save triggers on blur or every 30 seconds; a small "Saved ✓" indicator appears after each save
  6) Navigation is instant with no login walls between sections

- Database Setup & Sample Data
  1) Create migration for tables: meetings, agenda_items, tasks, task_comments, avoma_raw_notes
  2) Seed sample data: 2 past meetings and 1 upcoming meeting (next Thursday), each with sample agenda items and tasks across all sections (≤100 records total)
  3) Roll "upcoming" → "past" logic: on load, if today is past last Thursday, auto-transition the upcoming meeting to past and create a new blank upcoming one

- Upcoming Meeting Brief (Editable Right Pane)
  1) Section 1a–1d: Personnel sections (New Hires, Vacancies, PTO, Milestones) are read-only with a "Refresh" button each — data pulled from Monday.com GraphQL API using the org-level Monday.com API datasource
  2) Milestone badges: auto-flag employees reaching 3mo (yellow), 6mo (orange), 1yr (red) milestones within the next 14 days
  3) Section 1e Active Cases: multi-row text boxes with placeholder "Name | Situation | Status | Date", "+ Add row" and delete per row; persists to agenda_items table
  4) Sections 2–4 (Office Operations, Budget/Spend, HR & Compliance): collapsible, multi-row free-text boxes, "+ Add row" per section; persists to agenda_items
  5) Section 5 Quarterly Priorities: four named sub-sections (Tim, Saul, Marcela, Arelis), each with multi-row free-text boxes and "+ Add row"; persists to agenda_items
  6) Section 6 Open Loops / Tasks: task list with Title, Owner dropdown (Tim/Saul/Marcela/Arelis/Jesse/Other), Due date (optional), Status checkbox, comment thread; "+ Add task" button; synced with global All Tasks view

- Avoma Notes AI Parser
  1) "Paste Avoma Notes" button opens a modal with a large textarea
  2) User pastes raw transcript/notes and clicks "Analyze with AI"
  3) App calls OPENAI datasource with the structured prompt that classifies notes into agenda sections and extracts tasks with suggested owners, returning structured JSON
  4) Review screen shows: each mapped note (excerpt, suggested section dropdown, include/exclude checkbox) and each suggested task (title editable, owner dropdown, include/exclude checkbox)
  5) User edits and clicks "Apply" — only checked items are saved into agenda_items and tasks tables for the current meeting
  6) Raw paste is stored in avoma_raw_notes table linked to the meeting

- Previous Meeting Review (Read-Only Left Pane)
  1) Show the most recent past meeting with its date as the header
  2) All agenda sections displayed as collapsible accordion panels (collapsed by default); content is read-only text
  3) Task list shown below with: title, owner badge, status checkbox (interactive — toggles done/open in DB), due date
  4) Each task has an expandable comment thread showing dated, author-attributed comments; "+ Add comment" input at the bottom saves to task_comments table

- Past Meetings List Page
  1) Sidebar nav item "Past Meetings" leads to a list of all prior meetings, most recent first
  2) Each row shows: meeting date, brief excerpt from Personnel section (first line), task completion ratio (e.g., "5/8 tasks done")
  3) Clicking a row opens full read-only view of that meeting brief with all sections and interactive tasks/comments (same layout as left pane on Home)

- All Tasks Page
  1) Sidebar nav item "All Tasks" shows every task across all meetings in a table
  2) Filterable by: Owner (dropdown), Status (open/done toggle), Originating meeting date (date range)
  3) Sortable by date and owner
  4) Each row: Task title, owner badge, status checkbox, originating meeting date (clickable link to that meeting), comment count
  5) Clicking a task row expands its comment thread inline

- Global Search
  1) Search bar always visible in the top bar
  2) Searches across all meeting agenda content (all sections, all dates), all tasks, and all comments using SQL ILIKE queries
  3) Results grouped by source type: Meeting Content / Task / Comment
  4) Clicking a result navigates to its location in the app

- Settings / Admin Page
  1) Sidebar nav item "Settings" visible to all users (admin features noted inline)
  2) Monday.com API key input: user can enter and save their Monday.com API token (stored in app state/local for demo; note where to wire it)
  3) Board ID inputs for the three Monday.com boards (Recruitment Status, Permissions and Requests, Panama Employee Directory)
  4) Brand color picker and logo upload placeholder (display only for v1)
  5) User management placeholder section listing: Saul, Tim, Marcela, Arelis, Jesse

## Plan

### App Shell & Home Screen (Split-Pane Layout)
1. [x] Create the database migration for all five tables: meetings (id, meeting_date, status, created_at, updated_at), agenda_items (id, meeting_id, section, content, order_index, created_at, updated_at), tasks (id, meeting_id, title, owner, due_date, status, created_at, updated_at), task_comments (id, task_id, author, comment_text, created_at), avoma_raw_notes (id, meeting_id, raw_content, created_at). File: migrations/<timestamp>_create_panama_sync_tables.sql
2. [x] Seed sample data: insert 2 past meetings (2 Thursdays ago and last Thursday) and 1 upcoming meeting (next Thursday), with sample agenda_items for sections personnel_active_cases, budget_spend, hr_compliance, quarterly_tim, quarterly_saul, and 4–6 sample tasks with comments spread across the meetings (≤100 rows total)
3. [x] Create SQL action getMeetings to fetch all meetings ordered by meeting_date DESC (datasourceName: 'Panama SYNC DB')
4. [x] Create SQL action getUpcomingMeeting to fetch the single meeting with status='upcoming'
5. [x] Create SQL action getPreviousMeeting to fetch the most recent meeting with status='past'
6. [x] Create SQL action rollMeetingStatus: update meeting status from 'upcoming' to 'past' where meeting_date < current date; then insert a new upcoming meeting for next Thursday if none exists
7. [x] Build app/app.tsx with react-router-dom: define routes for /, /past-meetings, /tasks, /settings. Wrap in a layout component containing the left sidebar and top bar
8. [x] Build components/Layout.tsx: left sidebar with GAF red (#C8102E) accent, nav items (Home, Past Meetings, All Tasks, Settings), collapsible on small screens. Top bar with app title "Panama SYNC" and global search input. Main content area renders <Outlet />
9. [x] Build app/pages/Home.tsx: two-column split layout (left 40% read-only previous meeting pane, right 60% editable upcoming meeting pane). On mount, call rollMeetingStatus action, then load upcoming and previous meetings
10. [x] Apply GAF brand styling globally: primary color #C8102E for buttons/headers/accents, white background, dark gray (#333) body text, rounded-lg cards with soft shadows, clean sans-serif typography via Tailwind config

### Upcoming Meeting Brief (Editable Right Pane)
1. [] Create SQL action getAgendaItems: SELECT * FROM agenda_items WHERE meeting_id = {{params.meetingId}} ORDER BY section, order_index
2. [] Create SQL action upsertAgendaItem: INSERT INTO agenda_items (meeting_id, section, content, order_index) VALUES (...) ON CONFLICT (id) DO UPDATE SET content=EXCLUDED.content, updated_at=NOW()
3. [] Create SQL action deleteAgendaItem: DELETE FROM agenda_items WHERE id = {{params.id}}
4. [] Create SQL action getTasks: SELECT * FROM tasks WHERE meeting_id = {{params.meetingId}} ORDER BY created_at
5. [] Create SQL action createTask: INSERT INTO tasks (meeting_id, title, owner, due_date, status) VALUES (...)
6. [] Create SQL action updateTaskStatus: UPDATE tasks SET status={{params.status}}, updated_at=NOW() WHERE id={{params.id}}
7. [] Create SQL action getTaskComments: SELECT * FROM task_comments WHERE task_id={{params.taskId}} ORDER BY created_at
8. [] Create SQL action createTaskComment: INSERT INTO task_comments (task_id, author, comment_text) VALUES (...)
9. [] Build components/UpcomingMeetingPane.tsx: renders all 6 agenda sections as collapsible accordion panels (Section 2 Office Operations collapsed by default, all others expanded). Section header in GAF red. "Upcoming Meeting: Thursday [date]" header at top
10. [] Build components/AgendaSection.tsx: generic editable section component — renders a list of text boxes (one per agenda_item row), each with a delete (×) button; "+ Add row" button appends a new empty row and calls upsertAgendaItem on blur; uses placeholder text per section type (e.g., Active Cases: "Name | Situation | Status | Date"). Auto-saves on blur with "Saved ✓" toast
11. [] Build components/MondayPersonnelSection.tsx: read-only panel for Personnel sections 1a–1d. Shows a table with last-refresh timestamp ("Last refreshed: X min ago") and a "Refresh" button. Uses Monday.com GraphQL datasource (org-level "Monday.com API") to query the three boards. On load, shows last cached data from component state; refresh fetches fresh data. Milestone badges: colored Tailwind badges (yellow/orange/red) next to employees reaching 3mo/6mo/1yr within 14 days, calculated from start date
12. [] Build components/TaskList.tsx (meeting-scoped): renders task rows with Title input, Owner dropdown (Tim/Saul/Marcela/Arelis/Jesse/Other), Due date input, Status checkbox. Each task has an expand-to-comments button. "+ Add task" button creates a new task row via createTask action. Checkbox calls updateTaskStatus action
13. [] Build components/CommentThread.tsx: expandable panel below a task row. Lists comments with author name, date, text. "+ Add comment" input at bottom calls createTaskComment and refreshes thread

### Avoma Notes AI Parser
1. [] Create HTTP action analyzeAvomaNotesAction: POST to OPENAI datasource with the structured Panama SYNC AI prompt embedding the user's pasted text in [USER PASTED CONTENT HERE]. Request body: { model: "gpt-4o", messages: [{role:"system", content: <prompt>}, {role:"user", content: {{params.notes}}}], response_format: { type: "json_object" } }
2. [] Create SQL action saveAvoma rawNotes: INSERT INTO avoma_raw_notes (meeting_id, raw_content) VALUES ({{params.meetingId}}, {{params.rawContent}})
3. [] Build components/AvomaModal.tsx: modal with a large textarea for pasting notes. "Analyze with AI" button triggers analyzeAvomaNotesAction with a loading spinner. On response, parse the JSON and transition to a review screen within the modal
4. [] Build the AvomaReviewScreen inside AvomaModal.tsx: two sections — "Mapped Notes" and "Suggested Tasks". Each mapped note row: excerpt (read-only), section dropdown (all 8 section options), include checkbox. Each task row: title (editable input), owner dropdown, include checkbox. "Apply" button at bottom
5. [] On "Apply": for each checked mapped note call upsertAgendaItem with the chosen section and excerpt as content; for each checked task call createTask; call saveAvomaRawNotes with the raw paste; close modal and refresh the upcoming meeting pane

### Previous Meeting Review (Read-Only Left Pane)
1. [] Build components/PreviousMeetingPane.tsx: header "Last Meeting: [date]". Renders all agenda sections as collapsible accordions (collapsed by default) with read-only text display of agenda_items content. Below the accordions, renders the task list using TaskList component in read-only-content mode (tasks still interactive for checkbox and comments)

### Past Meetings List Page
1. [] Create SQL action getAllPastMeetings: SELECT m.*, (SELECT content FROM agenda_items WHERE meeting_id=m.id AND section='personnel_active_cases' ORDER BY order_index LIMIT 1) as excerpt, COUNT(t.id) as total_tasks, COUNT(CASE WHEN t.status='done' THEN 1 END) as done_tasks FROM meetings m LEFT JOIN tasks t ON t.meeting_id=m.id WHERE m.status='past' GROUP BY m.id ORDER BY m.meeting_date DESC
2. [] Build app/pages/PastMeetings.tsx: list of meeting cards, each showing date, excerpt, completion ratio badge (e.g. "5/8 tasks done"). Clicking a card navigates to /past-meetings/:id
3. [] Build app/pages/PastMeetingDetail.tsx: full read-only view of a single past meeting — same layout as PreviousMeetingPane but full-width, loaded by meeting id from URL param

### All Tasks Page
1. [] Create SQL action getAllTasks: SELECT t.*, m.meeting_date, (SELECT COUNT(*) FROM task_comments WHERE task_id=t.id) as comment_count FROM tasks t JOIN meetings m ON m.id=t.meeting_id ORDER BY t.created_at DESC
2. [] Build app/pages/AllTasks.tsx: filterable/sortable table of all tasks. Filter controls: Owner dropdown, Status toggle (All/Open/Done), meeting date range inputs. Table columns: Task title, Owner badge, Status checkbox (calls updateTaskStatus), Meeting date (link to that meeting), Comment count. Clicking a row expands CommentThread inline below it

### Global Search
1. [] Create SQL action globalSearch: search across agenda_items (content ILIKE), tasks (title ILIKE), task_comments (comment_text ILIKE) joining with meeting dates; return results with a type field ('agenda'|'task'|'comment'), text snippet, meeting_id, meeting_date
2. [] Build components/SearchBar.tsx in the top bar: debounced input (300ms), calls globalSearch on change. Results dropdown grouped by type (Meeting Content / Task / Comment). Each result shows a snippet and meeting date. Clicking navigates to the relevant page/section

### Settings / Admin Page
1. [] Build app/pages/Settings.tsx: four sections — Monday.com Integration (API key input + three board ID inputs, Save button stores to localStorage for use in Monday actions), Brand (color picker display + logo upload placeholder), User Management (static list: Saul, Tim, Marcela, Arelis, Jesse with role labels), About (app version/info)
2. [] Wire Monday.com API key from Settings localStorage into MondayPersonnelSection.tsx Refresh action headers (read key at call time so changes take effect immediately without reload)
