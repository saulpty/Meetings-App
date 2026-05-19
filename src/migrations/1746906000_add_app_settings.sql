-- App settings: team members and AI tone config per section
CREATE TABLE app_settings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed team members as JSON
INSERT INTO app_settings (setting_key, setting_value) VALUES
  ('team_members', '[
    {"name":"Saul Fallembaum","role":"Admin / Managing Director"},
    {"name":"Tim Moore","role":"Director of Operations"},
    {"name":"Marcela Gordon","role":"HR Director"},
    {"name":"Arelis","role":"EVV Lead"},
    {"name":"Jesse","role":"Staff (pending)"}
  ]'),
  ('tone_headcount',           'Direct. State numbers and regions plainly. 1-2 sentences.'),
  ('tone_available_seats',     'Direct. State locations and seat counts. 1-2 sentences.'),
  ('tone_new_hires',           'Direct with context — include role and start date if available. 1-3 sentences.'),
  ('tone_vacancies',           'Direct. State role and status. 1-2 sentences.'),
  ('tone_pto_leave',           'Direct. If a lot of info, expand to list who is out and for how long.'),
  ('tone_milestones',          'Direct. State person and milestone. 1-2 sentences.'),
  ('tone_active_cases',        'Expand. Give context: situation, who is involved, current status, next steps. 3-5 sentences or bullet points for multiple cases.'),
  ('tone_office_operations',   'Expand. Describe the issue, what is being done, and any impact. 2-4 sentences.'),
  ('tone_budget_spend',        'Always clarify (1) what the need is, (2) solution or spend proposed, (3) current status (approved/pending/spent). 2-5 sentences or bullets.'),
  ('tone_hr_compliance',       'Direct and factual. 1-3 sentences.'),
  ('tone_quarterly_updates',   'Direct. If a lot of info for one person, use bullet points per accomplishment.'),
  ('tone_other_notes',         'Direct. Anything that does not fit above.');
