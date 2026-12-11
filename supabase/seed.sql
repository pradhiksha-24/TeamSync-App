BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM (VALUES
      ('aarav.sharma@example.edu'),
      ('priya.nair@example.edu'),
      ('rohan.verma@example.edu'),
      ('ananya.rao@example.edu')
    ) AS expected(email)
    WHERE NOT EXISTS (
      SELECT 1
      FROM auth.users AS auth_user
      WHERE LOWER(auth_user.email) = expected.email
    )
  ) THEN
    RAISE EXCEPTION
      'Create all four sample student accounts in Supabase Authentication before running this seed.';
  END IF;
END;
$$;

INSERT INTO public.profiles (id, email, full_name, role)
SELECT auth_user.id, sample.email, sample.full_name, 'student'
FROM (VALUES
  ('aarav.sharma@example.edu', 'Aarav Sharma'),
  ('priya.nair@example.edu', 'Priya Nair'),
  ('rohan.verma@example.edu', 'Rohan Verma'),
  ('ananya.rao@example.edu', 'Ananya Rao')
) AS sample(email, full_name)
JOIN auth.users AS auth_user ON LOWER(auth_user.email) = sample.email
ON CONFLICT (id) DO UPDATE
SET email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = 'student';

INSERT INTO public.student_profiles (
  user_id,
  registration_number,
  department,
  course,
  academic_year,
  availability
)
SELECT auth_user.id, sample.registration_number, sample.department, sample.course, sample.academic_year, '10-15 hrs/week'
FROM (VALUES
  ('aarav.sharma@example.edu', '26CSE1001', 'Computer Science & Engineering', 'B.Tech CSE', '3rd Year'),
  ('priya.nair@example.edu', '26CSE1002', 'Computer Science & Engineering', 'B.Tech CSE', '3rd Year'),
  ('rohan.verma@example.edu', '26CSE1003', 'Computer Science & Engineering', 'B.Tech CSE', '3rd Year'),
  ('ananya.rao@example.edu', '26CSE1004', 'Computer Science & Engineering', 'B.Tech CSE', '3rd Year')
) AS sample(email, registration_number, department, course, academic_year)
JOIN auth.users AS auth_user ON LOWER(auth_user.email) = sample.email
ON CONFLICT (user_id) DO UPDATE
SET registration_number = EXCLUDED.registration_number,
    department = EXCLUDED.department,
    course = EXCLUDED.course,
    academic_year = EXCLUDED.academic_year,
    availability = EXCLUDED.availability;

INSERT INTO public.skills (name, category)
VALUES
  ('React', 'framework'),
  ('SQL', 'technical'),
  ('Python', 'language'),
  ('JavaScript', 'language')
ON CONFLICT (name) DO UPDATE SET category = EXCLUDED.category;

INSERT INTO public.student_skills (student_id, skill_name, category, proficiency)
SELECT auth_user.id, sample.skill_name, sample.category, sample.proficiency
FROM (VALUES
  ('aarav.sharma@example.edu', 'React', 'framework', 'Advanced'),
  ('aarav.sharma@example.edu', 'Python', 'language', 'Advanced'),
  ('priya.nair@example.edu', 'SQL', 'technical', 'Intermediate'),
  ('priya.nair@example.edu', 'JavaScript', 'language', 'Advanced'),
  ('rohan.verma@example.edu', 'Python', 'language', 'Advanced'),
  ('rohan.verma@example.edu', 'SQL', 'technical', 'Intermediate'),
  ('ananya.rao@example.edu', 'JavaScript', 'language', 'Advanced'),
  ('ananya.rao@example.edu', 'React', 'framework', 'Intermediate')
) AS sample(email, skill_name, category, proficiency)
JOIN auth.users AS auth_user ON LOWER(auth_user.email) = sample.email
ON CONFLICT (student_id, skill_name) DO UPDATE
SET category = EXCLUDED.category,
    proficiency = EXCLUDED.proficiency;

INSERT INTO public.projects (
  id,
  leader_id,
  title,
  short_overview,
  domain,
  department,
  total_team_size,
  available_positions,
  deadline,
  status
)
SELECT sample.project_id::uuid, auth_user.id, sample.title, sample.overview, sample.track, 'B.Tech CSE', 4, 3, sample.due_date::date, sample.project_status
FROM (VALUES
  ('00000000-0000-4000-8000-000000000101', 'aarav.sharma@example.edu', 'React Campus Projects Dashboard', 'Build a dashboard for discovering student projects.', 'Frontend Engineering', '2027-02-10', 'Open for Applications'),
  ('00000000-0000-4000-8000-000000000102', 'priya.nair@example.edu', 'SQL Student Insights', 'Create relational reports for course and student progress.', 'Data Analytics', '2027-02-14', 'In Progress'),
  ('00000000-0000-4000-8000-000000000103', 'rohan.verma@example.edu', 'Python Assignment Matcher', 'Prototype a Python service that recommends assignments.', 'AI & Data Science', '2027-02-18', 'Team Formation'),
  ('00000000-0000-4000-8000-000000000104', 'ananya.rao@example.edu', 'JavaScript Collaboration Board', 'Create a collaborative assignment tracking board.', 'Full-Stack Development', '2027-02-21', 'Completed')
) AS sample(project_id, email, title, overview, track, due_date, project_status)
JOIN auth.users AS auth_user ON LOWER(auth_user.email) = sample.email
ON CONFLICT (id) DO UPDATE
SET leader_id = EXCLUDED.leader_id,
    title = EXCLUDED.title,
    short_overview = EXCLUDED.short_overview,
    domain = EXCLUDED.domain,
    department = EXCLUDED.department,
    deadline = EXCLUDED.deadline,
    status = EXCLUDED.status;

INSERT INTO public.tasks (
  id,
  project_id,
  title,
  description,
  status,
  priority,
  due_date,
  created_by
)
SELECT sample.task_id::uuid, sample.project_id::uuid, sample.assignment_title, sample.description, sample.task_status, sample.priority, sample.due_date::date, auth_user.id
FROM (VALUES
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000101', 'Build project discovery cards', 'Track: Frontend Engineering | Course: B.Tech CSE', 'To Do', 'High', '2027-02-10', 'aarav.sharma@example.edu'),
  ('00000000-0000-4000-8000-000000000202', '00000000-0000-4000-8000-000000000102', 'Write course progress queries', 'Track: Data Analytics | Course: B.Tech CSE', 'In Progress', 'Medium', '2027-02-14', 'priya.nair@example.edu'),
  ('00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000103', 'Implement recommendation scoring', 'Track: AI & Data Science | Course: B.Tech CSE', 'To Do', 'High', '2027-02-18', 'rohan.verma@example.edu'),
  ('00000000-0000-4000-8000-000000000204', '00000000-0000-4000-8000-000000000104', 'Deliver collaboration board', 'Track: Full-Stack Development | Course: B.Tech CSE', 'Completed', 'Low', '2027-02-21', 'ananya.rao@example.edu')
) AS sample(task_id, project_id, assignment_title, description, task_status, priority, due_date, email)
JOIN auth.users AS auth_user ON LOWER(auth_user.email) = sample.email
ON CONFLICT (id) DO UPDATE
SET project_id = EXCLUDED.project_id,
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    status = EXCLUDED.status,
    priority = EXCLUDED.priority,
    due_date = EXCLUDED.due_date,
    created_by = EXCLUDED.created_by;

INSERT INTO public.task_assignments (task_id, assignee_id)
SELECT sample.task_id::uuid, auth_user.id
FROM (VALUES
  ('00000000-0000-4000-8000-000000000201', 'aarav.sharma@example.edu'),
  ('00000000-0000-4000-8000-000000000202', 'priya.nair@example.edu'),
  ('00000000-0000-4000-8000-000000000203', 'rohan.verma@example.edu'),
  ('00000000-0000-4000-8000-000000000204', 'ananya.rao@example.edu')
) AS sample(task_id, email)
JOIN auth.users AS auth_user ON LOWER(auth_user.email) = sample.email
ON CONFLICT (task_id, assignee_id) DO NOTHING;

COMMIT;
