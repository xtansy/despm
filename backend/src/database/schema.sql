CREATE TABLE IF NOT EXISTS qualifications (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  position TEXT NOT NULL,
  capacity_hours_week INTEGER NOT NULL CHECK (capacity_hours_week > 0)
);

CREATE TABLE IF NOT EXISTS employee_qualifications (
  employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  qualification_id INTEGER NOT NULL REFERENCES qualifications(id) ON DELETE CASCADE,
  PRIMARY KEY (employee_id, qualification_id)
);

CREATE TABLE IF NOT EXISTS procedure_templates (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  qualification_id INTEGER NOT NULL REFERENCES qualifications(id),
  default_hours INTEGER NOT NULL,
  result TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  product TEXT NOT NULL,
  deadline TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  template_id INTEGER NOT NULL REFERENCES procedure_templates(id),
  name TEXT NOT NULL,
  qualification_id INTEGER NOT NULL REFERENCES qualifications(id),
  assignee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
  estimate_hours REAL NOT NULL CHECK (estimate_hours > 0),
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  start_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  return_count INTEGER NOT NULL DEFAULT 0,
  reschedule_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS task_dependencies (
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  depends_on_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, depends_on_id)
);

CREATE TABLE IF NOT EXISTS decisions (
  id INTEGER PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  author_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  made_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY,
  task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'INFO',
  at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
