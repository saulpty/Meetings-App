-- Panama SYNC: create core tables + seed sample data

CREATE TABLE meetings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  meeting_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'upcoming',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_meetings_status ON meetings (status);
CREATE INDEX idx_meetings_date ON meetings (meeting_date);

CREATE TABLE agenda_items (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  meeting_id BIGINT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  section TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_agenda_items_meeting_id ON agenda_items (meeting_id);
CREATE INDEX idx_agenda_items_section ON agenda_items (section);

CREATE TABLE tasks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  meeting_id BIGINT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  owner TEXT NOT NULL DEFAULT 'Other',
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tasks_meeting_id ON tasks (meeting_id);
CREATE INDEX idx_tasks_status ON tasks (status);
CREATE INDEX idx_tasks_owner ON tasks (owner);

CREATE TABLE task_comments (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  author TEXT NOT NULL DEFAULT 'Saul',
  comment_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_task_comments_task_id ON task_comments (task_id);

CREATE TABLE avoma_raw_notes (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  meeting_id BIGINT NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  raw_content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_avoma_raw_notes_meeting_id ON avoma_raw_notes (meeting_id);

-- ============================================================
-- Seed data: 2 past meetings + 1 upcoming
-- ============================================================

-- Past meeting 1 (2 Thursdays ago: 2026-04-23)
INSERT INTO meetings (meeting_date, status) VALUES ('2026-04-23', 'past');
-- Past meeting 2 (last Thursday: 2026-04-30)
INSERT INTO meetings (meeting_date, status) VALUES ('2026-04-30', 'past');
-- Upcoming meeting (next Thursday: 2026-05-07)
INSERT INTO meetings (meeting_date, status) VALUES ('2026-05-07', 'upcoming');

-- Agenda items for meeting 1 (id=1)
INSERT INTO agenda_items (meeting_id, section, content, order_index) VALUES
  (1, 'personnel_active_cases', 'Maria Gonzalez | Performance Issue | PIP initiated | 2026-04-15', 0),
  (1, 'personnel_active_cases', 'Carlos Ruiz | Promotion Review | Under evaluation | 2026-04-20', 1),
  (1, 'budget_spend', 'Q2 software licenses renewal — $4,200 pending approval', 0),
  (1, 'budget_spend', 'Office supplies reorder submitted to procurement', 1),
  (1, 'hr_compliance', 'Annual I-9 audit scheduled for May 15th', 0),
  (1, 'quarterly_tim', 'Finalize branch compliance training rollout by end of April', 0),
  (1, 'quarterly_saul', 'Review Panama headcount plan vs Q2 budget targets', 0),
  (1, 'quarterly_marcela', 'Update onboarding checklist to include new EVV module', 0);

-- Agenda items for meeting 2 (id=2)
INSERT INTO agenda_items (meeting_id, section, content, order_index) VALUES
  (2, 'personnel_active_cases', 'Maria Gonzalez | PIP progress check — meeting scheduled 5/5', 0),
  (2, 'office_operations', 'New router installed in Chiriqui office — IT confirmed stable', 0),
  (2, 'office_operations', 'AC repair in Panama City office still pending — follow up with facilities', 1),
  (2, 'budget_spend', 'Software licenses approved — processing payment this week', 0),
  (2, 'hr_compliance', 'Two employees missing updated emergency contact forms', 0),
  (2, 'quarterly_tim', 'Branch compliance training completed for Panama City — 3 branches remain', 0),
  (2, 'quarterly_saul', 'Q2 headcount plan finalized — presented to finance', 0),
  (2, 'quarterly_marcela', 'EVV onboarding checklist published to SharePoint', 0),
  (2, 'quarterly_arelis', 'EVV coordinators briefed on updated reporting requirements', 0);

-- Tasks for meeting 1
INSERT INTO tasks (meeting_id, title, owner, due_date, status) VALUES
  (1, 'Follow up with Maria Gonzalez PIP documentation', 'Marcela', '2026-04-30', 'done'),
  (1, 'Submit Q2 license renewal for approval', 'Tim', '2026-04-25', 'done'),
  (1, 'Schedule I-9 audit with compliance team', 'Saul', '2026-05-01', 'done'),
  (1, 'Send headcount vs budget comparison to finance', 'Saul', '2026-04-28', 'done');

-- Tasks for meeting 2
INSERT INTO tasks (meeting_id, title, owner, due_date, status) VALUES
  (2, 'Follow up with facilities on Chiriqui AC repair', 'Tim', '2026-05-07', 'open'),
  (2, 'Collect missing emergency contact forms from employees', 'Marcela', '2026-05-07', 'open'),
  (2, 'Complete EVV compliance training for remaining 3 branches', 'Tim', '2026-05-14', 'open'),
  (2, 'Update Arelis on new EVV reporting deadlines', 'Arelis', '2026-05-05', 'done');

-- Task comments
INSERT INTO task_comments (task_id, author, comment_text) VALUES
  (1, 'Marcela', 'PIP documentation packet sent to HR — awaiting manager signature.'),
  (1, 'Saul', 'Confirmed received. Tim to countersign by EOW.'),
  (5, 'Tim', 'Called facilities — they said parts on order, ETA next week.'),
  (6, 'Marcela', 'Sent reminder emails to both employees.'),
  (6, 'Marcela', 'One form received, still waiting on second employee.'),
  (7, 'Tim', 'Chiriqui training completed. Bocas del Toro and Colon scheduled for May 12.');

-- Upcoming meeting (id=3): start with a couple of active cases pre-filled
INSERT INTO agenda_items (meeting_id, section, content, order_index) VALUES
  (3, 'personnel_active_cases', 'Maria Gonzalez | PIP Week 3 check-in | On track | 2026-05-07', 0);
