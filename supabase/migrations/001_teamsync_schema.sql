-- ============================================================================
-- TeamSync PostgreSQL Schema & Strict Row Level Security (RLS)
-- Official Problem Statement: Team 35 - Project Teammate Matcher
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (Base Identity & Role)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'faculty')),
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. STUDENT PROFILES & PRIVACY CONTROLS
CREATE TABLE IF NOT EXISTS public.student_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  registration_number TEXT UNIQUE NOT NULL,
  department TEXT NOT NULL,
  course TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  cgpa NUMERIC(4,2),
  bio TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  github_url TEXT DEFAULT '',
  linkedin_url TEXT DEFAULT '',
  portfolio_url TEXT DEFAULT '',
  preferred_roles TEXT[] DEFAULT '{}',
  interests TEXT[] DEFAULT '{}',
  availability TEXT DEFAULT '10-15 hrs/week',
  achievements TEXT[] DEFAULT '{}',
  certifications TEXT[] DEFAULT '{}',
  experience JSONB DEFAULT '[]'::jsonb,
  previous_projects JSONB DEFAULT '[]'::jsonb,
  -- Privacy Settings
  profile_visibility TEXT NOT NULL DEFAULT 'public' CHECK (profile_visibility IN ('public', 'students_only', 'private')),
  show_contact BOOLEAN NOT NULL DEFAULT TRUE,
  show_social_links BOOLEAN NOT NULL DEFAULT TRUE,
  show_cgpa BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. FACULTY PROFILES (Provisioned strictly via backend/service role)
CREATE TABLE IF NOT EXISTS public.faculty_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  employee_id TEXT UNIQUE NOT NULL,
  department TEXT NOT NULL,
  designation TEXT NOT NULL,
  research_areas TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. SKILLS & STUDENT SKILLS
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('technical', 'non_technical', 'language', 'framework'))
);

CREATE TABLE IF NOT EXISTS public.student_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('technical', 'non_technical', 'language', 'framework')),
  proficiency TEXT DEFAULT 'Intermediate',
  UNIQUE(student_id, skill_name)
);

-- 5. QUALIFICATIONS
CREATE TABLE IF NOT EXISTS public.qualifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  degree TEXT NOT NULL,
  institution TEXT NOT NULL,
  year_range TEXT NOT NULL,
  score TEXT
);

-- 6. PROJECTS (Public metadata vs Private specification separation)
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  leader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  short_overview TEXT NOT NULL,
  domain TEXT NOT NULL,
  department TEXT NOT NULL,
  technologies TEXT[] DEFAULT '{}',
  required_skills TEXT[] DEFAULT '{}',
  required_roles TEXT[] DEFAULT '{}',
  total_team_size INT NOT NULL CHECK (total_team_size >= 2),
  available_positions INT NOT NULL CHECK (available_positions >= 0),
  deadline DATE,
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'Open for Applications'
    CHECK (status IN ('Open for Applications', 'Team Formation', 'In Progress', 'Completed')),
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Separate table for sensitive private project specs so RLS blocks public/faculty queries completely
CREATE TABLE IF NOT EXISTS public.project_private_details (
  project_id UUID PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  full_description TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.project_requirements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  role_name TEXT,
  is_mandatory BOOLEAN DEFAULT TRUE
);

-- 7. APPLICATIONS
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  applicant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  introduction TEXT NOT NULL,
  motivation TEXT NOT NULL,
  relevant_skills TEXT[] DEFAULT '{}',
  previous_experience TEXT DEFAULT '',
  preferred_role TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Accepted', 'Rejected', 'Withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, applicant_id)
);

-- 8. TEAMS & TEAM MEMBERS
CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID UNIQUE NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  leader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  is_leader BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(team_id, user_id)
);

-- 9. TEAM EXIT REQUESTS
CREATE TABLE IF NOT EXISTS public.team_exit_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. CONVERSATIONS & MESSAGES
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  type TEXT NOT NULL CHECK (type IN ('direct', 'team_group')),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.conversation_members (
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  unread_count INT NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  attachment_name TEXT,
  attachment_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. WORKSPACE TASKS & ASSIGNMENTS & SHARED RESOURCES
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'To Do' CHECK (status IN ('To Do', 'In Progress', 'Completed')),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
  due_date DATE,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.task_assignments (
  task_id UUID NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  assignee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (task_id, assignee_id)
);

CREATE TABLE IF NOT EXISTS public.workspace_resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  added_by UUID NOT NULL REFERENCES public.profiles(id),
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  resource_type TEXT DEFAULT 'Link',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. PORTFOLIO PROJECTS (Auto-generated on project completion)
CREATE TABLE IF NOT EXISTS public.portfolio_projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  project_title TEXT NOT NULL,
  project_overview TEXT NOT NULL,
  individual_role TEXT NOT NULL,
  technologies TEXT[] DEFAULT '{}',
  individual_contribution TEXT NOT NULL DEFAULT '',
  team_members JSONB DEFAULT '[]'::jsonb,
  completion_date DATE NOT NULL DEFAULT CURRENT_DATE,
  repo_or_live_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(student_id, project_id)
);

-- ============================================================================
-- HELPER SECURITY FUNCTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_faculty()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'faculty'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_student()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'student'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.is_project_member(p_project_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects WHERE id = p_project_id AND leader_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.team_members WHERE project_id = p_project_id AND user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Prevent self-registration as faculty at database trigger level
CREATE OR REPLACE FUNCTION public.enforce_student_signup_role()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role = 'faculty' AND current_setting('request.jwt.claim.role', true) <> 'service_role' THEN
    RAISE EXCEPTION 'Faculty accounts cannot be self-registered. Contact administration.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_enforce_student_role ON public.profiles;
CREATE TRIGGER trg_enforce_student_role
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_student_signup_role();

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qualifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_private_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_exit_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_projects ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES (Strictly enforcing Student & Read-Only Faculty boundaries)
-- ============================================================================

-- PROFILES
CREATE POLICY "Authenticated users can view basic profiles"
  ON public.profiles FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Users can insert own student profile"
  ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id AND role = 'student');
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- STUDENT PROFILES
CREATE POLICY "View student profiles respecting visibility or faculty"
  ON public.student_profiles FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_faculty()
    OR profile_visibility IN ('public', 'students_only')
  );
CREATE POLICY "Students insert own student_profile"
  ON public.student_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_student());
CREATE POLICY "Students update only own student_profile"
  ON public.student_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND public.is_student())
  WITH CHECK (auth.uid() = user_id AND public.is_student());

-- FACULTY PROFILES (Read-only for faculty/auth; no client insert/update/delete)
CREATE POLICY "Authenticated read faculty profiles"
  ON public.faculty_profiles FOR SELECT TO authenticated USING (TRUE);

-- STUDENT SKILLS & QUALIFICATIONS
CREATE POLICY "Read student skills"
  ON public.student_skills FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Students manage own skills"
  ON public.student_skills FOR ALL TO authenticated
  USING (auth.uid() = student_id AND public.is_student())
  WITH CHECK (auth.uid() = student_id AND public.is_student());

CREATE POLICY "Read qualifications"
  ON public.qualifications FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Students manage own qualifications"
  ON public.qualifications FOR ALL TO authenticated
  USING (auth.uid() = student_id AND public.is_student())
  WITH CHECK (auth.uid() = student_id AND public.is_student());

-- PROJECTS (Public Summaries)
CREATE POLICY "Authenticated read published projects"
  ON public.projects FOR SELECT TO authenticated
  USING (is_published = TRUE OR leader_id = auth.uid());
CREATE POLICY "Only students can create projects"
  ON public.projects FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = leader_id AND public.is_student());
CREATE POLICY "Only project leader can update project"
  ON public.projects FOR UPDATE TO authenticated
  USING (auth.uid() = leader_id AND public.is_student())
  WITH CHECK (auth.uid() = leader_id AND public.is_student());
CREATE POLICY "Only project leader can delete project"
  ON public.projects FOR DELETE TO authenticated
  USING (auth.uid() = leader_id AND public.is_student());

-- PROJECT PRIVATE DETAILS (Strictly ONLY Team Leader and Accepted Team Members — Faculty BLOCKED)
CREATE POLICY "Only accepted team members and leader read private project details"
  ON public.project_private_details FOR SELECT TO authenticated
  USING (public.is_project_member(project_id) AND NOT public.is_faculty());
CREATE POLICY "Only project leader manages private project details"
  ON public.project_private_details FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid())
    AND public.is_student()
  );

-- APPLICATIONS
CREATE POLICY "Applicants, project leaders, and read-only faculty view applications"
  ON public.applications FOR SELECT TO authenticated
  USING (
    applicant_id = auth.uid()
    OR public.is_faculty()
    OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid())
  );
CREATE POLICY "Students submit own applications"
  ON public.applications FOR INSERT TO authenticated
  WITH CHECK (applicant_id = auth.uid() AND public.is_student());
CREATE POLICY "Applicants withdraw or project leaders decide applications"
  ON public.applications FOR UPDATE TO authenticated
  USING (
    (applicant_id = auth.uid() AND public.is_student())
    OR (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid()) AND public.is_student())
  );

-- TEAMS & TEAM MEMBERS
CREATE POLICY "Authenticated read teams"
  ON public.teams FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Leaders create teams"
  ON public.teams FOR INSERT TO authenticated
  WITH CHECK (leader_id = auth.uid() AND public.is_student());

CREATE POLICY "Authenticated read team members"
  ON public.team_members FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Leaders manage team members"
  ON public.team_members FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid())
    AND public.is_student()
  );

-- TEAM EXIT REQUESTS
CREATE POLICY "Student or leader views exit requests"
  ON public.team_exit_requests FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid())
  );
CREATE POLICY "Team member creates exit request"
  ON public.team_exit_requests FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid() AND public.is_project_member(project_id) AND public.is_student());
CREATE POLICY "Leader updates exit request"
  ON public.team_exit_requests FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid())
    AND public.is_student()
  );

-- CONVERSATIONS & MESSAGES (Strictly participants only)
CREATE POLICY "Participants view conversations"
  ON public.conversations FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = id AND cm.user_id = auth.uid())
  );
CREATE POLICY "Students create conversations"
  ON public.conversations FOR INSERT TO authenticated
  WITH CHECK (public.is_student());

CREATE POLICY "Participants view conversation_members"
  ON public.conversation_members FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = conversation_id AND cm.user_id = auth.uid())
  );
CREATE POLICY "Students manage conversation_members"
  ON public.conversation_members FOR ALL TO authenticated
  USING (public.is_student());

CREATE POLICY "Participants read messages"
  ON public.messages FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = conversation_id AND cm.user_id = auth.uid())
  );
CREATE POLICY "Participants send messages"
  ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = conversation_id AND cm.user_id = auth.uid())
  );

-- NOTIFICATIONS
CREATE POLICY "Users read own notifications"
  ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Students insert notifications"
  ON public.notifications FOR INSERT TO authenticated WITH CHECK (public.is_student());

-- PRIVATE WORKSPACE TASKS & RESOURCES (Strictly accepted members + leader)
CREATE POLICY "Accepted team members access tasks"
  ON public.tasks FOR SELECT TO authenticated
  USING (public.is_project_member(project_id) AND NOT public.is_faculty());
CREATE POLICY "Team leader creates/deletes tasks"
  ON public.tasks FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid())
    AND public.is_student()
  );
CREATE POLICY "Team members update tasks"
  ON public.tasks FOR UPDATE TO authenticated
  USING (public.is_project_member(project_id) AND public.is_student());
CREATE POLICY "Team leader deletes tasks"
  ON public.tasks FOR DELETE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid())
    AND public.is_student()
  );

CREATE POLICY "Accepted members view task assignments"
  ON public.task_assignments FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.tasks t WHERE t.id = task_id AND public.is_project_member(t.project_id))
  );
CREATE POLICY "Leader manages task assignments"
  ON public.task_assignments FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks t
      JOIN public.projects p ON p.id = t.project_id
      WHERE t.id = task_id AND p.leader_id = auth.uid()
    ) AND public.is_student()
  );

CREATE POLICY "Accepted members access workspace resources"
  ON public.workspace_resources FOR ALL TO authenticated
  USING (public.is_project_member(project_id) AND public.is_student())
  WITH CHECK (public.is_project_member(project_id) AND public.is_student());

-- PORTFOLIO PROJECTS
CREATE POLICY "Authenticated view portfolios"
  ON public.portfolio_projects FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "Students edit only own portfolio contribution"
  ON public.portfolio_projects FOR UPDATE TO authenticated
  USING (student_id = auth.uid() AND public.is_student())
  WITH CHECK (student_id = auth.uid() AND public.is_student());
CREATE POLICY "Project leader inserts portfolio entries on completion"
  ON public.portfolio_projects FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.leader_id = auth.uid())
    AND public.is_student()
  );

-- Enable Realtime on messages, notifications, tasks
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
