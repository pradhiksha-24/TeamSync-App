import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AppUser,
  StudentProfile,
  FacultyProfile,
  ProjectPublic,
  ProjectPrivateDetails,
  ProjectStatus,
  Application,
  Team,
  TeamExitRequest,
  Conversation,
  Message,
  NotificationItem,
  WorkspaceTask,
  TaskStatus,
  WorkspaceResource,
  PortfolioProject,
  PrivacySettings,
} from '../types';
import {
  SEED_STUDENTS,
  SEED_FACULTY,
  SEED_PASSWORDS,
  SEED_PROJECTS,
  SEED_PRIVATE_DETAILS,
  SEED_APPLICATIONS,
  SEED_TEAMS,
  SEED_CONVERSATIONS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_TASKS,
  SEED_RESOURCES,
  SEED_PORTFOLIO_PROJECTS,
  SEED_EXIT_REQUESTS,
} from '../data/seedData';
import {
  isSupabaseConfigured,
  supabase,
  supabaseConfigurationError,
} from '../lib/supabase';

const STORAGE_KEY = 'teamsync_workspace_v1';
const SESSION_KEY = 'teamsync_session_user_id_v1';

interface RegisterStudentInput {
  fullName: string;
  email: string;
  password: string;
  registrationNumber: string;
  department: string;
  course: string;
  academicYear: string;
}

interface CreateProjectInput {
  title: string;
  shortOverview: string;
  fullDescription: string;
  problemStatement: string;
  domain: string;
  department: string;
  technologies: string[];
  requiredSkills: string[];
  requiredRoles: string[];
  totalTeamSize: number;
  availablePositions: number;
  deadline: string;
  imageUrl?: string;
}

interface TeamSyncContextValue {
  isCloudMode: boolean;
  supabaseConfigurationError: string | null;
  supabaseConnectionState: 'not-configured' | 'checking' | 'connected' | 'error';
  supabaseConnectionError: string;
  authError: string;
  currentUser: AppUser | null;
  students: StudentProfile[];
  faculty: FacultyProfile[];
  projects: ProjectPublic[];
  applications: Application[];
  teams: Team[];
  exitRequests: TeamExitRequest[];
  conversations: Conversation[];
  messages: Message[];
  notifications: NotificationItem[];
  tasks: WorkspaceTask[];
  resources: WorkspaceResource[];
  portfolioProjects: PortfolioProject[];

  // Auth
  login: (email: string, password: string, expectedRole: 'student' | 'faculty') => Promise<{ ok: boolean; error?: string }>;
  registerStudent: (input: RegisterStudentInput) => Promise<{ ok: boolean; error?: string; message?: string }>;
  requestPhoneOtp: (phone: string) => Promise<{ ok: boolean; error?: string }>;
  verifyPhoneOtp: (phone: string, token: string) => Promise<{ ok: boolean; error?: string }>;
  resetPassword: (email: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;

  // Secure Private Project Accessor (enforces accepted member or leader ONLY — blocks faculty & non-members)
  getPrivateProjectDetails: (projectId: string) => ProjectPrivateDetails | null;
  isAcceptedTeamMember: (projectId: string, userId?: string) => boolean;

  // Student Profile & Privacy
  updateStudentProfile: (updated: StudentProfile) => Promise<{ ok: boolean; error?: string }>;
  updatePrivacySettings: (privacy: PrivacySettings) => { ok: boolean; error?: string };

  // Projects
  createProject: (input: CreateProjectInput) => { ok: boolean; projectId?: string; error?: string };
  updateProject: (
    projectId: string,
    updates: Partial<ProjectPublic>,
    privateUpdates?: Partial<ProjectPrivateDetails>
  ) => { ok: boolean; error?: string };
  updateProjectStatus: (projectId: string, status: ProjectStatus) => { ok: boolean; error?: string };

  // Applications & Team Controls
  applyToProject: (input: {
    projectId: string;
    introduction: string;
    motivation: string;
    relevantSkills: string[];
    previousExperience: string;
    preferredRole: string;
  }) => { ok: boolean; error?: string };
  withdrawApplication: (applicationId: string) => { ok: boolean; error?: string };
  decideApplication: (
    applicationId: string,
    decision: 'Accepted' | 'Rejected'
  ) => { ok: boolean; error?: string };
  removeTeamMember: (projectId: string, memberUserId: string) => { ok: boolean; error?: string };
  requestTeamExit: (projectId: string, reason: string) => { ok: boolean; error?: string };
  decideExitRequest: (
    requestId: string,
    decision: 'Approved' | 'Declined'
  ) => { ok: boolean; error?: string };

  // Workspace Tasks & Resources
  createTask: (input: {
    projectId: string;
    title: string;
    description: string;
    priority: 'Low' | 'Medium' | 'High';
    assigneeId: string;
    dueDate: string;
  }) => { ok: boolean; error?: string };
  updateTaskStatus: (taskId: string, status: TaskStatus) => { ok: boolean; error?: string };
  deleteTask: (taskId: string) => { ok: boolean; error?: string };
  addWorkspaceResource: (input: {
    projectId: string;
    title: string;
    url: string;
    resourceType: WorkspaceResource['resourceType'];
  }) => { ok: boolean; error?: string };

  // Inbox & Messaging
  startDirectConversation: (targetUserId: string, projectId?: string) => { ok: boolean; conversationId?: string; error?: string };
  sendMessage: (
    conversationId: string,
    content: string,
    attachment?: { name: string; url: string }
  ) => { ok: boolean; error?: string };
  markConversationRead: (conversationId: string) => void;

  // Notifications
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;

  // Portfolio
  updatePortfolioContribution: (
    portfolioId: string,
    individualContribution: string,
    repoOrLiveUrl: string
  ) => { ok: boolean; error?: string };

  // Reset Demo Data
  resetDemoWorkspace: () => void;
}

const TeamSyncContext = createContext<TeamSyncContextValue | undefined>(undefined);

interface PersistedState {
  students: StudentProfile[];
  faculty: FacultyProfile[];
  passwords: Record<string, string>;
  projects: ProjectPublic[];
  privateDetails: Record<string, ProjectPrivateDetails>;
  applications: Application[];
  teams: Team[];
  exitRequests: TeamExitRequest[];
  conversations: Conversation[];
  messages: Message[];
  notifications: NotificationItem[];
  tasks: WorkspaceTask[];
  resources: WorkspaceResource[];
  portfolioProjects: PortfolioProject[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // Fallback to clean seed
  }
  return {
    students: SEED_STUDENTS,
    faculty: SEED_FACULTY,
    passwords: { ...SEED_PASSWORDS },
    projects: SEED_PROJECTS,
    privateDetails: { ...SEED_PRIVATE_DETAILS },
    applications: SEED_APPLICATIONS,
    teams: SEED_TEAMS,
    exitRequests: SEED_EXIT_REQUESTS,
    conversations: SEED_CONVERSATIONS,
    messages: SEED_MESSAGES,
    notifications: SEED_NOTIFICATIONS,
    tasks: SEED_TASKS,
    resources: SEED_RESOURCES,
    portfolioProjects: SEED_PORTFOLIO_PROJECTS,
  };
}

export const TeamSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [supabaseConnectionState, setSupabaseConnectionState] = useState<
    'not-configured' | 'checking' | 'connected' | 'error'
  >(isSupabaseConfigured ? 'checking' : 'not-configured');
  const [supabaseConnectionError, setSupabaseConnectionError] = useState('');
  const [authError, setAuthError] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    localStorage.getItem(SESSION_KEY)
  );

  const hydrateCloudUser = useCallback(
    async (user: {
      id: string;
      email?: string;
      phone?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      if (!supabase) return { ok: false as const, error: 'Supabase is not configured.' };

      const { data: existingProfile, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, avatar_url, created_at')
        .eq('id', user.id)
        .maybeSingle();
      if (profileError) return { ok: false as const, error: profileError.message };

      let profile = existingProfile;
      if (!profile) {
        const email = user.email || null;
        const fullName =
          String(user.user_metadata?.full_name || user.user_metadata?.name || '').trim() ||
          'Student';
        const { data: insertedProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            email,
            full_name: fullName,
            role: 'student',
            avatar_url: String(user.user_metadata?.avatar_url || user.user_metadata?.picture || '') || null,
          })
          .select('id, email, full_name, role, avatar_url, created_at')
          .single();
        if (insertError) return { ok: false as const, error: insertError.message };
        profile = insertedProfile;
      }

      if (profile.role === 'faculty') {
        const { data: facultyRow, error: facultyError } = await supabase
          .from('faculty_profiles')
          .select('employee_id, department, designation, research_areas, created_at')
          .eq('user_id', user.id)
          .maybeSingle();
        if (facultyError) return { ok: false as const, error: facultyError.message };
        if (!facultyRow) {
          return {
            ok: false as const,
            error: 'Your faculty profile is not provisioned. Contact university administration.',
          };
        }

        const faculty: FacultyProfile = {
          id: user.id,
          email: profile.email,
          fullName: profile.full_name,
          role: 'faculty',
          avatarUrl: profile.avatar_url || undefined,
          employeeId: facultyRow.employee_id,
          department: facultyRow.department,
          designation: facultyRow.designation,
          researchAreas: facultyRow.research_areas || [],
          createdAt: facultyRow.created_at || profile.created_at,
        };
        setState((prev) => ({
          ...prev,
          faculty: [...prev.faculty.filter((item) => item.id !== user.id), faculty],
        }));
        setCurrentUserId(user.id);
        return { ok: true as const, role: 'faculty' as const };
      }

      const { data: studentRow, error: studentError } = await supabase
        .from('student_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      if (studentError) return { ok: false as const, error: studentError.message };

      const { data: skillRows, error: skillsError } = await supabase
        .from('student_skills')
        .select('skill_name, category, proficiency')
        .eq('student_id', user.id);
      if (skillsError) return { ok: false as const, error: skillsError.message };

      const student: StudentProfile = {
        id: user.id,
        email: profile.email || user.email || '',
        fullName: profile.full_name || user.email?.split('@')[0] || 'Student',
        role: 'student',
        avatarUrl: profile.avatar_url || undefined,
        registrationNumber: studentRow?.registration_number || '',
        department: studentRow?.department || '',
        course: studentRow?.course || '',
        academicYear: studentRow?.academic_year || '',
        cgpa: studentRow?.cgpa == null ? '' : String(studentRow.cgpa),
        bio: studentRow?.bio || '',
        phone: studentRow?.phone || user.phone || '',
        githubUrl: studentRow?.github_url || '',
        linkedinUrl: studentRow?.linkedin_url || '',
        portfolioUrl: studentRow?.portfolio_url || '',
        skills: (skillRows || []).map(
          (skill: {
            skill_name: string;
            category: StudentProfile['skills'][number]['category'];
            proficiency?: StudentProfile['skills'][number]['proficiency'];
          }) => ({
            name: skill.skill_name,
            category: skill.category,
            proficiency: skill.proficiency,
          })
        ),
        qualifications: [],
        interests: studentRow?.interests || [],
        preferredRoles: studentRow?.preferred_roles || [],
        availability: studentRow?.availability || '10-15 hrs/week',
        certifications: studentRow?.certifications || [],
        achievements: studentRow?.achievements || [],
        experience: studentRow?.experience || [],
        previousProjects: studentRow?.previous_projects || [],
        privacy: {
          profileVisibility: studentRow?.profile_visibility || 'public',
          showContact: studentRow?.show_contact ?? true,
          showSocialLinks: studentRow?.show_social_links ?? true,
          showCgpa: studentRow?.show_cgpa ?? true,
        },
        createdAt: profile.created_at || new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        students: [...prev.students.filter((item) => item.id !== user.id), student],
      }));
      setCurrentUserId(user.id);
      return { ok: true as const, role: 'student' as const };
    },
    []
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setSupabaseConnectionState('not-configured');
      setSupabaseConnectionError('');
      return;
    }

    let active = true;
    setSupabaseConnectionState('checking');
    void supabase
      .from('profiles')
      .select('id')
      .limit(0)
      .then(({ error }) => {
        if (!active) return;
        if (error) {
          setSupabaseConnectionState('error');
          setSupabaseConnectionError(error.message);
          return;
        }
        setSupabaseConnectionError('');
        setSupabaseConnectionState('connected');
      }, (error: unknown) => {
        if (!active) return;
        setSupabaseConnectionState('error');
        setSupabaseConnectionError(
          error instanceof Error ? error.message : 'Could not connect to Supabase.'
        );
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    setCurrentUserId(null);
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setCurrentUserId(null);
        return;
      }
      setTimeout(() => {
        void hydrateCloudUser(session.user)
          .then((result) => {
            setAuthError(result.ok ? '' : result.error || 'Could not load your profile.');
            if (!result.ok) setCurrentUserId(null);
          })
          .catch((error: unknown) => {
            setAuthError(error instanceof Error ? error.message : 'Could not load your profile.');
            setCurrentUserId(null);
          });
      }, 0);
    });
    return () => subscription.unsubscribe();
  }, [hydrateCloudUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    if (currentUserId) {
      localStorage.setItem(SESSION_KEY, currentUserId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, [currentUserId]);

  // Optional Supabase Realtime listener when cloud keys are provided
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !currentUserId) return;
    const channel = supabase
      .channel('teamsync-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const row = payload.new as any;
          if (!row?.id) return;
          setState((prev) => {
            if (prev.messages.some((m) => m.id === row.id)) return prev;
            return {
              ...prev,
              messages: [
                ...prev.messages,
                {
                  id: row.id,
                  conversationId: row.conversation_id,
                  senderId: row.sender_id,
                  content: row.content,
                  attachmentName: row.attachment_name || undefined,
                  attachmentUrl: row.attachment_url || undefined,
                  createdAt: row.created_at,
                },
              ],
            };
          });
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [currentUserId]);

  const currentUser: AppUser | null =
    state.students.find((s) => s.id === currentUserId) ||
    state.faculty.find((f) => f.id === currentUserId) ||
    null;

  const pushNotification = useCallback(
    (
      prev: PersistedState,
      notif: Omit<NotificationItem, 'id' | 'isRead' | 'createdAt'>
    ): NotificationItem[] => [
      {
        ...notif,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      },
      ...prev.notifications,
    ],
    []
  );

  const isAcceptedTeamMember = useCallback(
    (projectId: string, userId?: string): boolean => {
      const uid = userId || currentUser?.id;
      if (!uid) return false;
      const proj = state.projects.find((p) => p.id === projectId);
      if (proj?.leaderId === uid) return true;
      const team = state.teams.find((t) => t.projectId === projectId);
      return Boolean(team?.members.some((m) => m.userId === uid));
    },
    [currentUser?.id, state.projects, state.teams]
  );

  // Strict privacy guard: Faculty and non-accepted users NEVER receive private details
  const getPrivateProjectDetails = useCallback(
    (projectId: string): ProjectPrivateDetails | null => {
      if (!currentUser || currentUser.role !== 'student') return null;
      if (!isAcceptedTeamMember(projectId, currentUser.id)) return null;
      return state.privateDetails[projectId] || null;
    },
    [currentUser, isAcceptedTeamMember, state.privateDetails]
  );

  const login = async (
    email: string,
    password: string,
    expectedRole: 'student' | 'faculty'
  ): Promise<{ ok: boolean; error?: string }> => {
    const normalized = email.trim().toLowerCase();

    if (isSupabaseConfigured && supabase) {
      setAuthError('');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalized,
        password,
      });
      if (error) return { ok: false, error: error.message };
      if (data.user) {
        const result = await hydrateCloudUser(data.user);
        if (!result.ok) return { ok: false, error: result.error };
        if (result.role !== expectedRole) {
          const { error: signOutError } = await supabase.auth.signOut();
          setCurrentUserId(null);
          if (signOutError) return { ok: false, error: signOutError.message };
          return {
            ok: false,
            error: `This account is registered as ${result.role}. Please use the ${result.role} portal.`,
          };
        }
        return { ok: true };
      }
      return { ok: false, error: 'Supabase authentication did not return a user.' };
    }

    if (expectedRole === 'student') {
      const stu = state.students.find((s) => s.email.toLowerCase() === normalized);
      if (!stu) {
        const isFac = state.faculty.some((f) => f.email.toLowerCase() === normalized);
        if (isFac) {
          return {
            ok: false,
            error: 'Faculty credentials detected. Switch to the Faculty Portal tab to sign in.',
          };
        }
        return { ok: false, error: 'No student account found with this university email.' };
      }
      if (state.passwords[normalized] && state.passwords[normalized] !== password) {
        return { ok: false, error: 'Incorrect password.' };
      }
      setCurrentUserId(stu.id);
      return { ok: true };
    } else {
      const fac = state.faculty.find((f) => f.email.toLowerCase() === normalized);
      if (!fac) {
        return {
          ok: false,
          error:
            'Unauthorized faculty email. Faculty accounts are strictly provisioned by university administration.',
        };
      }
      if (state.passwords[normalized] && state.passwords[normalized] !== password) {
        return { ok: false, error: 'Incorrect faculty password.' };
      }
      setCurrentUserId(fac.id);
      return { ok: true };
    }
  };

  const registerStudent = async (
    input: RegisterStudentInput
  ): Promise<{ ok: boolean; error?: string; message?: string }> => {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (!normalizedEmail.includes('@')) {
      return { ok: false, error: 'Please enter a valid university email address.' };
    }
    if (!input.fullName.trim() || !input.registrationNumber.trim()) {
      return { ok: false, error: 'Full name and registration number are required.' };
    }
    if (input.password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    if (!isSupabaseConfigured && (
      state.students.some((s) => s.email.toLowerCase() === normalizedEmail) ||
      state.faculty.some((f) => f.email.toLowerCase() === normalizedEmail)
    )) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    if (!isSupabaseConfigured && (
      state.students.some(
        (s) => s.registrationNumber.toLowerCase() === input.registrationNumber.trim().toLowerCase()
      )
    )) {
      return { ok: false, error: 'This registration number is already registered.' };
    }

    if (isSupabaseConfigured && supabase) {
      setAuthError('');
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: input.password,
        options: {
          data: {
            full_name: input.fullName.trim(),
            registration_number: input.registrationNumber.trim(),
            department: input.department,
            course: input.course,
            academic_year: input.academicYear,
          },
        },
      });
      if (error) return { ok: false, error: error.message };
      if (data.session && data.user) {
        const result = await hydrateCloudUser(data.user);
        if (!result.ok) return { ok: false, error: result.error };
        return { ok: true };
      }
      return {
        ok: true,
        message: 'Account created. Check your email to confirm it, then sign in.',
      };
    }

    const newStudent: StudentProfile = {
      id: `stu-${Date.now()}`,
      email: normalizedEmail,
      fullName: input.fullName.trim(),
      role: 'student',
      registrationNumber: input.registrationNumber.trim().toUpperCase(),
      department: input.department,
      course: input.course,
      academicYear: input.academicYear,
      cgpa: '',
      bio: '',
      phone: '',
      githubUrl: '',
      linkedinUrl: '',
      portfolioUrl: '',
      skills: [],
      qualifications: [
        {
          id: `qual-${Date.now()}`,
          degree: input.course,
          institution: 'University Campus',
          yearRange: 'Current',
        },
      ],
      interests: [],
      preferredRoles: [],
      availability: '10-15 hrs/week',
      certifications: [],
      achievements: [],
      experience: [],
      previousProjects: [],
      privacy: {
        profileVisibility: 'public',
        showContact: true,
        showSocialLinks: true,
        showCgpa: true,
      },
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      students: [...prev.students, newStudent],
      passwords: { ...prev.passwords, [normalizedEmail]: input.password },
    }));
    setCurrentUserId(newStudent.id);
    return { ok: true };
  };

  const requestPhoneOtp = async (phone: string): Promise<{ ok: boolean; error?: string }> => {
    const normalizedPhone = phone.trim();
    if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
      return { ok: false, error: 'Enter a valid phone number in E.164 format, including country code.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Phone sign-in requires Supabase configuration.' };
    }

    setAuthError('');
    const { error } = await supabase.auth.signInWithOtp({ phone: normalizedPhone });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const verifyPhoneOtp = async (
    phone: string,
    token: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const normalizedPhone = phone.trim();
    const normalizedToken = token.trim();
    if (!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)) {
      return { ok: false, error: 'Enter a valid phone number in E.164 format, including country code.' };
    }
    if (!/^\d{6}$/.test(normalizedToken)) {
      return { ok: false, error: 'Enter the 6-digit code sent to your phone.' };
    }
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Phone sign-in requires Supabase configuration.' };
    }

    setAuthError('');
    const { data, error } = await supabase.auth.verifyOtp({
      phone: normalizedPhone,
      token: normalizedToken,
      type: 'sms',
    });
    if (error) return { ok: false, error: error.message };
    if (!data.user) return { ok: false, error: 'Phone verification did not return an authenticated user.' };

    const result = await hydrateCloudUser(data.user);
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true };
  };

  const resetPassword = async (email: string): Promise<{ ok: boolean; message: string }> => {
    const normalized = email.trim().toLowerCase();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(normalized);
      if (error) return { ok: false, message: error.message };
      return {
        ok: true,
        message: 'If this email is registered, a Supabase password reset link has been dispatched.',
      };
    }
    const exists =
      state.students.some((s) => s.email.toLowerCase() === normalized) ||
      state.faculty.some((f) => f.email.toLowerCase() === normalized);
    if (!exists) {
      return { ok: false, message: 'No matching account found for that university email.' };
    }
    return {
      ok: true,
      message: 'Demo Mode: Password reset verified. Use Student@123 (or Faculty@123) to sign in.',
    };
  };

  const logout = async () => {
    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) setAuthError(error.message);
      }
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Sign out failed.');
    } finally {
      setCurrentUserId(null);
    }
  };

  const updateStudentProfile = async (
    updated: StudentProfile
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser || currentUser.role !== 'student' || currentUser.id !== updated.id) {
      return { ok: false, error: 'Unauthorized: You may only edit your own student profile.' };
    }
    if (
      !updated.registrationNumber.trim() ||
      !updated.department.trim() ||
      !updated.course.trim() ||
      !updated.academicYear.trim()
    ) {
      return {
        ok: false,
        error: 'Registration number, department, course, and academic year are required.',
      };
    }
    if (isSupabaseConfigured && supabase) {
      const { error: profileError } = await supabase.from('profiles').upsert(
        {
          id: updated.id,
          email: updated.email || null,
          full_name: updated.fullName.trim(),
          role: 'student',
          avatar_url: updated.avatarUrl || null,
        },
        { onConflict: 'id' }
      );
      if (profileError) return { ok: false, error: profileError.message };

      const { error: studentError } = await supabase.from('student_profiles').upsert(
        {
          user_id: updated.id,
          registration_number: updated.registrationNumber.trim().toUpperCase(),
          department: updated.department.trim(),
          course: updated.course.trim(),
          academic_year: updated.academicYear.trim(),
          cgpa: updated.cgpa ? Number(updated.cgpa) : null,
          bio: updated.bio,
          phone: updated.phone,
          github_url: updated.githubUrl,
          linkedin_url: updated.linkedinUrl,
          portfolio_url: updated.portfolioUrl,
          preferred_roles: updated.preferredRoles,
          interests: updated.interests,
          availability: updated.availability,
          achievements: updated.achievements,
          certifications: updated.certifications,
          experience: updated.experience,
          previous_projects: updated.previousProjects,
          profile_visibility: updated.privacy.profileVisibility,
          show_contact: updated.privacy.showContact,
          show_social_links: updated.privacy.showSocialLinks,
          show_cgpa: updated.privacy.showCgpa,
        },
        { onConflict: 'user_id' }
      );
      if (studentError) return { ok: false, error: studentError.message };

      const { data: existingSkills, error: existingSkillsError } = await supabase
        .from('student_skills')
        .select('skill_name')
        .eq('student_id', updated.id);
      if (existingSkillsError) return { ok: false, error: existingSkillsError.message };

      if (updated.skills.length > 0) {
        const { error: skillsError } = await supabase.from('student_skills').upsert(
          updated.skills.map((skill) => ({
            student_id: updated.id,
            skill_name: skill.name,
            category: skill.category,
            proficiency: skill.proficiency || 'Intermediate',
          })),
          { onConflict: 'student_id,skill_name' }
        );
        if (skillsError) return { ok: false, error: skillsError.message };
      }

      const currentSkillNames = new Set(updated.skills.map((skill) => skill.name));
      for (const skill of existingSkills || []) {
        if (!currentSkillNames.has(skill.skill_name)) {
          const { error: deleteSkillError } = await supabase
            .from('student_skills')
            .delete()
            .eq('student_id', updated.id)
            .eq('skill_name', skill.skill_name);
          if (deleteSkillError) return { ok: false, error: deleteSkillError.message };
        }
      }
    }
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === updated.id ? updated : s)),
    }));
    return { ok: true };
  };

  const updatePrivacySettings = (privacy: PrivacySettings): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Unauthorized.' };
    }
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === currentUser.id ? { ...s, privacy } : s)),
    }));
    return { ok: true };
  };

  const createProject = (
    input: CreateProjectInput
  ): { ok: boolean; projectId?: string; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Only registered students can create projects.' };
    }
    const projectId = `proj-${Date.now()}`;
    const teamId = `team-${Date.now()}`;
    const convId = `conv-team-${Date.now()}`;
    const now = new Date().toISOString();

    const newProject: ProjectPublic = {
      id: projectId,
      leaderId: currentUser.id,
      leaderName: currentUser.fullName,
      leaderDepartment: currentUser.department,
      title: input.title.trim(),
      shortOverview: input.shortOverview.trim(),
      domain: input.domain,
      department: input.department || currentUser.department,
      technologies: input.technologies,
      requiredSkills: input.requiredSkills,
      requiredRoles: input.requiredRoles,
      totalTeamSize: Math.max(2, input.totalTeamSize),
      availablePositions: Math.max(1, input.availablePositions),
      deadline: input.deadline,
      imageUrl: input.imageUrl,
      status: 'Open for Applications',
      createdAt: now,
    };

    const newPrivate: ProjectPrivateDetails = {
      projectId,
      fullDescription: input.fullDescription.trim(),
      problemStatement: input.problemStatement.trim(),
    };

    const newTeam: Team = {
      id: teamId,
      projectId,
      leaderId: currentUser.id,
      name: `${input.title.trim()} Team`,
      members: [{ userId: currentUser.id, role: 'Team Leader', isLeader: true, joinedAt: now }],
      createdAt: now,
    };

    const newConv: Conversation = {
      id: convId,
      type: 'team_group',
      projectId,
      title: `${input.title.trim()} — Team Chat`,
      participantIds: [currentUser.id],
      unreadBy: { [currentUser.id]: 0 },
      updatedAt: now,
    };

    const welcomeMsg: Message = {
      id: `msg-${Date.now()}`,
      conversationId: convId,
      senderId: currentUser.id,
      content: `Private team channel created for "${input.title.trim()}". Accepted members will join here automatically.`,
      createdAt: now,
    };

    setState((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      privateDetails: { ...prev.privateDetails, [projectId]: newPrivate },
      teams: [newTeam, ...prev.teams],
      conversations: [newConv, ...prev.conversations],
      messages: [...prev.messages, welcomeMsg],
    }));

    return { ok: true, projectId };
  };

  const updateProject = (
    projectId: string,
    updates: Partial<ProjectPublic>,
    privateUpdates?: Partial<ProjectPrivateDetails>
  ): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Unauthorized.' };
    }
    const existing = state.projects.find((p) => p.id === projectId);
    if (!existing || existing.leaderId !== currentUser.id) {
      return { ok: false, error: 'Only the project Team Leader can edit this project.' };
    }

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === projectId ? { ...p, ...updates } : p)),
      privateDetails: privateUpdates
        ? {
            ...prev.privateDetails,
            [projectId]: {
              ...(prev.privateDetails[projectId] || {
                projectId,
                fullDescription: '',
                problemStatement: '',
              }),
              ...privateUpdates,
            },
          }
        : prev.privateDetails,
    }));
    return { ok: true };
  };

  const updateProjectStatus = (
    projectId: string,
    status: ProjectStatus
  ): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Unauthorized.' };
    }
    const proj = state.projects.find((p) => p.id === projectId);
    if (!proj || proj.leaderId !== currentUser.id) {
      return { ok: false, error: 'Only the Team Leader can change project status.' };
    }

    setState((prev) => {
      const team = prev.teams.find((t) => t.projectId === projectId);
      const memberIds = team ? team.members.map((m) => m.userId) : [proj.leaderId];
      let nextNotifications = prev.notifications;

      for (const uid of memberIds) {
        if (uid !== currentUser.id) {
          nextNotifications = pushNotification(
            { ...prev, notifications: nextNotifications },
            {
              userId: uid,
              type: 'project_status',
              title: 'Project Status Updated',
              message: `"${proj.title}" moved to ${status}.`,
              linkTab: 'my-teams',
            }
          );
        }
      }

      // AUTOMATIC PORTFOLIO GENERATION when status changes to Completed
      let nextPortfolio = [...prev.portfolioProjects];
      if (status === 'Completed' && team) {
        const teamRoster = team.members.map((m) => {
          const s = prev.students.find((st) => st.id === m.userId);
          return { name: s?.fullName || 'Team Member', role: m.role };
        });

        for (const member of team.members) {
          const alreadyExists = nextPortfolio.some(
            (pp) => pp.studentId === member.userId && pp.projectId === projectId
          );
          if (!alreadyExists) {
            nextPortfolio.unshift({
              id: `port-${Date.now()}-${member.userId}`,
              studentId: member.userId,
              projectId,
              projectTitle: proj.title,
              projectOverview: proj.shortOverview,
              individualRole: member.role,
              technologies: proj.technologies,
              individualContribution: `Contributed as ${member.role} on ${proj.title}, collaborating across design, implementation, and delivery.`,
              teamMembers: teamRoster,
              completionDate: new Date().toISOString().slice(0, 10),
              repoOrLiveUrl:
                prev.resources.find((r) => r.projectId === projectId && r.resourceType === 'GitHub')
                  ?.url || '',
            });
          }
        }
      }

      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? {
                ...p,
                status,
                availablePositions: status === 'Completed' ? 0 : p.availablePositions,
              }
            : p
        ),
        portfolioProjects: nextPortfolio,
        notifications: nextNotifications,
      };
    });

    return { ok: true };
  };

  const applyToProject = (input: {
    projectId: string;
    introduction: string;
    motivation: string;
    relevantSkills: string[];
    previousExperience: string;
    preferredRole: string;
  }): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Only students can apply to projects.' };
    }
    const proj = state.projects.find((p) => p.id === input.projectId);
    if (!proj) return { ok: false, error: 'Project not found.' };
    if (proj.leaderId === currentUser.id) {
      return { ok: false, error: 'You are already the Team Leader of this project.' };
    }
    if (proj.availablePositions <= 0 || proj.status === 'Completed') {
      return { ok: false, error: 'This project has no open positions remaining.' };
    }
    const duplicate = state.applications.some(
      (a) =>
        a.projectId === input.projectId &&
        a.applicantId === currentUser.id &&
        a.status !== 'Withdrawn'
    );
    if (duplicate) {
      return { ok: false, error: 'You have already submitted an application to this project.' };
    }

    const newApp: Application = {
      id: `app-${Date.now()}`,
      projectId: input.projectId,
      applicantId: currentUser.id,
      introduction: input.introduction.trim(),
      motivation: input.motivation.trim(),
      relevantSkills: input.relevantSkills,
      previousExperience: input.previousExperience.trim(),
      preferredRole: input.preferredRole,
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      applications: [newApp, ...prev.applications],
      notifications: pushNotification(prev, {
        userId: proj.leaderId,
        type: 'application_received',
        title: 'New Project Application',
        message: `${currentUser.fullName} applied for ${input.preferredRole} in "${proj.title}".`,
        linkTab: 'my-teams',
      }),
    }));

    return { ok: true };
  };

  const withdrawApplication = (applicationId: string): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Unauthorized.' };
    }
    const app = state.applications.find((a) => a.id === applicationId);
    if (!app || app.applicantId !== currentUser.id) {
      return { ok: false, error: 'Application not found.' };
    }
    if (app.status !== 'Pending') {
      return { ok: false, error: 'Only pending applications can be withdrawn.' };
    }

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === applicationId ? { ...a, status: 'Withdrawn' } : a
      ),
    }));
    return { ok: true };
  };

  const decideApplication = (
    applicationId: string,
    decision: 'Accepted' | 'Rejected'
  ): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Unauthorized.' };
    }
    const app = state.applications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, error: 'Application not found.' };
    const proj = state.projects.find((p) => p.id === app.projectId);
    if (!proj || proj.leaderId !== currentUser.id) {
      return { ok: false, error: 'Only the Team Leader can review applications.' };
    }
    if (decision === 'Accepted' && proj.availablePositions <= 0) {
      return { ok: false, error: 'No available positions remaining. Increase team size first.' };
    }

    const applicant = state.students.find((s) => s.id === app.applicantId);

    setState((prev) => {
      const nextApplications = prev.applications.map((a) =>
        a.id === applicationId ? { ...a, status: decision } : a
      );

      if (decision === 'Rejected') {
        return {
          ...prev,
          applications: nextApplications,
          notifications: pushNotification(prev, {
            userId: app.applicantId,
            type: 'application_rejected',
            title: 'Application Update',
            message: `Your application to "${proj.title}" was not selected.`,
            linkTab: 'my-applications',
          }),
        };
      }

      // Accepted workflow: update positions, add to team, add to team group chat, notify student & existing members
      const nextPositions = Math.max(0, proj.availablePositions - 1);
      const nextProjects = prev.projects.map((p) =>
        p.id === proj.id
          ? {
              ...p,
              availablePositions: nextPositions,
              status:
                nextPositions === 0 && p.status === 'Open for Applications'
                  ? ('In Progress' as ProjectStatus)
                  : p.status === 'Open for Applications'
                  ? ('Team Formation' as ProjectStatus)
                  : p.status,
            }
          : p
      );

      const nextTeams = prev.teams.map((t) => {
        if (t.projectId !== proj.id) return t;
        if (t.members.some((m) => m.userId === app.applicantId)) return t;
        return {
          ...t,
          members: [
            ...t.members,
            {
              userId: app.applicantId,
              role: app.preferredRole,
              isLeader: false,
              joinedAt: new Date().toISOString(),
            },
          ],
        };
      });

      const nextConversations = prev.conversations.map((c) => {
        if (c.type !== 'team_group' || c.projectId !== proj.id) return c;
        if (c.participantIds.includes(app.applicantId)) return c;
        return {
          ...c,
          participantIds: [...c.participantIds, app.applicantId],
          unreadBy: { ...c.unreadBy, [app.applicantId]: 1 },
          updatedAt: new Date().toISOString(),
        };
      });

      const teamConv = prev.conversations.find(
        (c) => c.type === 'team_group' && c.projectId === proj.id
      );
      const nextMessages = teamConv
        ? [
            ...prev.messages,
            {
              id: `msg-${Date.now()}`,
              conversationId: teamConv.id,
              senderId: currentUser.id,
              content: `${applicant?.fullName || 'A new teammate'} joined the team as ${
                app.preferredRole
              }!`,
              createdAt: new Date().toISOString(),
            },
          ]
        : prev.messages;

      let nextNotifs = pushNotification(prev, {
        userId: app.applicantId,
        type: 'application_accepted',
        title: 'Application Accepted!',
        message: `Welcome to "${proj.title}" as ${app.preferredRole}! Private workspace and team group chat are now unlocked.`,
        linkTab: 'my-teams',
      });

      const teamObj = nextTeams.find((t) => t.projectId === proj.id);
      teamObj?.members.forEach((m) => {
        if (m.userId !== app.applicantId && m.userId !== currentUser.id) {
          nextNotifs = pushNotification(
            { ...prev, notifications: nextNotifs },
            {
              userId: m.userId,
              type: 'team_joined',
              title: 'New Team Member',
              message: `${applicant?.fullName || 'A teammate'} joined "${proj.title}" as ${
                app.preferredRole
              }.`,
              linkTab: 'my-teams',
            }
          );
        }
      });

      return {
        ...prev,
        applications: nextApplications,
        projects: nextProjects,
        teams: nextTeams,
        conversations: nextConversations,
        messages: nextMessages,
        notifications: nextNotifs,
      };
    });

    return { ok: true };
  };

  const removeTeamMember = (
    projectId: string,
    memberUserId: string
  ): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    const proj = state.projects.find((p) => p.id === projectId);
    if (!proj || proj.leaderId !== currentUser.id) {
      return { ok: false, error: 'Only the Team Leader can manage team composition.' };
    }
    if (memberUserId === proj.leaderId) {
      return { ok: false, error: 'Team Leader cannot be removed.' };
    }

    setState((prev) => ({
      ...prev,
      teams: prev.teams.map((t) =>
        t.projectId === projectId
          ? { ...t, members: t.members.filter((m) => m.userId !== memberUserId) }
          : t
      ),
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, availablePositions: p.availablePositions + 1 } : p
      ),
      conversations: prev.conversations.map((c) =>
        c.type === 'team_group' && c.projectId === projectId
          ? { ...c, participantIds: c.participantIds.filter((id) => id !== memberUserId) }
          : c
      ),
      notifications: pushNotification(prev, {
        userId: memberUserId,
        type: 'project_status',
        title: 'Removed from Team',
        message: `Your membership in "${proj.title}" was ended by the Team Leader.`,
        linkTab: 'explore',
      }),
    }));

    return { ok: true };
  };

  const requestTeamExit = (projectId: string, reason: string): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    const proj = state.projects.find((p) => p.id === projectId);
    const team = state.teams.find((t) => t.projectId === projectId);
    if (!proj || !team) return { ok: false, error: 'Team not found.' };
    if (proj.leaderId === currentUser.id) {
      return { ok: false, error: 'Team Leaders cannot submit a member exit request.' };
    }
    if (!team.members.some((m) => m.userId === currentUser.id)) {
      return { ok: false, error: 'You are not an active member of this team.' };
    }
    if (
      state.exitRequests.some(
        (r) => r.projectId === projectId && r.studentId === currentUser.id && r.status === 'Pending'
      )
    ) {
      return { ok: false, error: 'You already have a pending exit request for this team.' };
    }

    const req: TeamExitRequest = {
      id: `exit-${Date.now()}`,
      teamId: team.id,
      projectId,
      studentId: currentUser.id,
      reason: reason.trim(),
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      exitRequests: [req, ...prev.exitRequests],
      notifications: pushNotification(prev, {
        userId: proj.leaderId,
        type: 'exit_request',
        title: 'Team Exit Request',
        message: `${currentUser.fullName} requested to leave "${proj.title}".`,
        linkTab: 'my-teams',
      }),
    }));
    return { ok: true };
  };

  const decideExitRequest = (
    requestId: string,
    decision: 'Approved' | 'Declined'
  ): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    const req = state.exitRequests.find((r) => r.id === requestId);
    if (!req) return { ok: false, error: 'Request not found.' };
    const proj = state.projects.find((p) => p.id === req.projectId);
    if (!proj || proj.leaderId !== currentUser.id) {
      return { ok: false, error: 'Only the Team Leader can review exit requests.' };
    }

    setState((prev) => ({
      ...prev,
      exitRequests: prev.exitRequests.map((r) =>
        r.id === requestId ? { ...r, status: decision } : r
      ),
      teams:
        decision === 'Approved'
          ? prev.teams.map((t) =>
              t.projectId === req.projectId
                ? { ...t, members: t.members.filter((m) => m.userId !== req.studentId) }
                : t
            )
          : prev.teams,
      projects:
        decision === 'Approved'
          ? prev.projects.map((p) =>
              p.id === req.projectId ? { ...p, availablePositions: p.availablePositions + 1 } : p
            )
          : prev.projects,
      conversations:
        decision === 'Approved'
          ? prev.conversations.map((c) =>
              c.type === 'team_group' && c.projectId === req.projectId
                ? { ...c, participantIds: c.participantIds.filter((id) => id !== req.studentId) }
                : c
            )
          : prev.conversations,
      notifications: pushNotification(prev, {
        userId: req.studentId,
        type: 'exit_request',
        title: `Team Exit Request ${decision}`,
        message: `Your request to leave "${proj.title}" was ${decision.toLowerCase()}.`,
        linkTab: 'my-teams',
      }),
    }));
    return { ok: true };
  };

  const createTask = (input: {
    projectId: string;
    title: string;
    description: string;
    priority: 'Low' | 'Medium' | 'High';
    assigneeId: string;
    dueDate: string;
  }): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    const proj = state.projects.find((p) => p.id === input.projectId);
    if (!proj || proj.leaderId !== currentUser.id) {
      return { ok: false, error: 'Only the Team Leader can create and assign workspace tasks.' };
    }

    const newTask: WorkspaceTask = {
      id: `task-${Date.now()}`,
      projectId: input.projectId,
      title: input.title.trim(),
      description: input.description.trim(),
      status: 'To Do',
      priority: input.priority,
      assigneeId: input.assigneeId,
      dueDate: input.dueDate,
      createdBy: currentUser.id,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      notifications:
        input.assigneeId !== currentUser.id
          ? pushNotification(prev, {
              userId: input.assigneeId,
              type: 'team_announcement',
              title: 'New Task Assigned',
              message: `Assigned "${newTask.title}" in "${proj.title}".`,
              linkTab: 'my-teams',
            })
          : prev.notifications,
    }));
    return { ok: true };
  };

  const updateTaskStatus = (taskId: string, status: TaskStatus): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return { ok: false, error: 'Task not found.' };
    const proj = state.projects.find((p) => p.id === task.projectId);
    if (!proj) return { ok: false, error: 'Project not found.' };

    const isLeader = proj.leaderId === currentUser.id;
    const isAssignee = task.assigneeId === currentUser.id;
    if (!isLeader && !isAssignee) {
      return { ok: false, error: 'Members can only update tasks assigned to them.' };
    }

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
    }));
    return { ok: true };
  };

  const deleteTask = (taskId: string): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return { ok: false, error: 'Task not found.' };
    const proj = state.projects.find((p) => p.id === task.projectId);
    if (!proj || proj.leaderId !== currentUser.id) {
      return { ok: false, error: 'Only the Team Leader can delete tasks.' };
    }
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    return { ok: true };
  };

  const addWorkspaceResource = (input: {
    projectId: string;
    title: string;
    url: string;
    resourceType: WorkspaceResource['resourceType'];
  }): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    if (!isAcceptedTeamMember(input.projectId, currentUser.id)) {
      return { ok: false, error: 'Only accepted team members can share workspace resources.' };
    }
    const res: WorkspaceResource = {
      id: `res-${Date.now()}`,
      projectId: input.projectId,
      addedBy: currentUser.id,
      title: input.title.trim(),
      url: input.url.trim(),
      resourceType: input.resourceType,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, resources: [res, ...prev.resources] }));
    return { ok: true };
  };

  const startDirectConversation = (
    targetUserId: string,
    projectId?: string
  ): { ok: boolean; conversationId?: string; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') {
      return { ok: false, error: 'Only students can initiate direct messages.' };
    }
    if (targetUserId === currentUser.id) {
      return { ok: false, error: 'Cannot message yourself.' };
    }
    const target = state.students.find((s) => s.id === targetUserId);
    if (!target) return { ok: false, error: 'Recipient not found.' };

    // Permission check: either fellow accepted teammate OR applicant <-> project leader
    const sharesTeam = state.teams.some(
      (t) =>
        t.members.some((m) => m.userId === currentUser.id) &&
        t.members.some((m) => m.userId === targetUserId)
    );
    const isLeaderApplicantPair = state.projects.some(
      (p) =>
        (p.leaderId === currentUser.id &&
          state.applications.some((a) => a.projectId === p.id && a.applicantId === targetUserId)) ||
        (p.leaderId === targetUserId &&
          (state.applications.some((a) => a.projectId === p.id && a.applicantId === currentUser.id) ||
            p.status !== 'Completed'))
    );

    if (!sharesTeam && !isLeaderApplicantPair) {
      return {
        ok: false,
        error: 'Direct messaging is permitted only between teammates, applicants, and Team Leaders.',
      };
    }

    const existing = state.conversations.find(
      (c) =>
        c.type === 'direct' &&
        c.participantIds.includes(currentUser.id) &&
        c.participantIds.includes(targetUserId)
    );
    if (existing) {
      return { ok: true, conversationId: existing.id };
    }

    const convId = `conv-dir-${Date.now()}`;
    const newConv: Conversation = {
      id: convId,
      type: 'direct',
      projectId,
      title: target.fullName,
      participantIds: [currentUser.id, targetUserId],
      unreadBy: { [currentUser.id]: 0, [targetUserId]: 0 },
      updatedAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      conversations: [newConv, ...prev.conversations],
    }));

    return { ok: true, conversationId: convId };
  };

  const sendMessage = (
    conversationId: string,
    content: string,
    attachment?: { name: string; url: string }
  ): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    const conv = state.conversations.find((c) => c.id === conversationId);
    if (!conv || !conv.participantIds.includes(currentUser.id)) {
      return { ok: false, error: 'Access denied: You are not a participant in this conversation.' };
    }
    if (!content.trim() && !attachment) return { ok: false, error: 'Message cannot be empty.' };

    const now = new Date().toISOString();
    const msg: Message = {
      id: `msg-${Date.now()}`,
      conversationId,
      senderId: currentUser.id,
      content: content.trim(),
      attachmentName: attachment?.name,
      attachmentUrl: attachment?.url,
      createdAt: now,
    };

    setState((prev) => {
      let nextNotifs = prev.notifications;
      const nextUnread = { ...conv.unreadBy };
      for (const pid of conv.participantIds) {
        if (pid !== currentUser.id) {
          nextUnread[pid] = (nextUnread[pid] || 0) + 1;
          nextNotifs = pushNotification(
            { ...prev, notifications: nextNotifs },
            {
              userId: pid,
              type: 'message_received',
              title: `New message from ${currentUser.fullName}`,
              message: content.trim().slice(0, 75) || `Shared attachment: ${attachment?.name}`,
              linkTab: 'inbox',
            }
          );
        }
      }

      return {
        ...prev,
        messages: [...prev.messages, msg],
        conversations: prev.conversations.map((c) =>
          c.id === conversationId ? { ...c, unreadBy: nextUnread, updatedAt: now } : c
        ),
        notifications: nextNotifs,
      };
    });

    return { ok: true };
  };

  const markConversationRead = (conversationId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? { ...c, unreadBy: { ...c.unreadBy, [currentUser.id]: 0 } }
          : c
      ),
    }));
  };

  const markNotificationRead = (notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, isRead: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id ? { ...n, isRead: true } : n
      ),
    }));
  };

  const updatePortfolioContribution = (
    portfolioId: string,
    individualContribution: string,
    repoOrLiveUrl: string
  ): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'student') return { ok: false, error: 'Unauthorized.' };
    const item = state.portfolioProjects.find((p) => p.id === portfolioId);
    if (!item || item.studentId !== currentUser.id) {
      return { ok: false, error: 'You can only edit your own portfolio entry.' };
    }
    setState((prev) => ({
      ...prev,
      portfolioProjects: prev.portfolioProjects.map((p) =>
        p.id === portfolioId
          ? { ...p, individualContribution: individualContribution.trim(), repoOrLiveUrl: repoOrLiveUrl.trim() }
          : p
      ),
    }));
    return { ok: true };
  };

  const resetDemoWorkspace = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(loadInitialState());
  };

  return (
    <TeamSyncContext.Provider
      value={{
        isCloudMode: isSupabaseConfigured,
        supabaseConfigurationError,
        supabaseConnectionState,
        supabaseConnectionError,
        authError,
        currentUser,
        students: state.students,
        faculty: state.faculty,
        projects: state.projects,
        applications: state.applications,
        teams: state.teams,
        exitRequests: state.exitRequests,
        conversations: state.conversations,
        messages: state.messages,
        notifications: state.notifications,
        tasks: state.tasks,
        resources: state.resources,
        portfolioProjects: state.portfolioProjects,
        login,
        registerStudent,
        requestPhoneOtp,
        verifyPhoneOtp,
        resetPassword,
        logout,
        getPrivateProjectDetails,
        isAcceptedTeamMember,
        updateStudentProfile,
        updatePrivacySettings,
        createProject,
        updateProject,
        updateProjectStatus,
        applyToProject,
        withdrawApplication,
        decideApplication,
        removeTeamMember,
        requestTeamExit,
        decideExitRequest,
        createTask,
        updateTaskStatus,
        deleteTask,
        addWorkspaceResource,
        startDirectConversation,
        sendMessage,
        markConversationRead,
        markNotificationRead,
        markAllNotificationsRead,
        updatePortfolioContribution,
        resetDemoWorkspace,
      }}
    >
      {children}
    </TeamSyncContext.Provider>
  );
};

export function useTeamSync() {
  const ctx = useContext(TeamSyncContext);
  if (!ctx) throw new Error('useTeamSync must be used within TeamSyncProvider');
  return ctx;
}
