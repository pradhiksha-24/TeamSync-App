export type UserRole = 'student' | 'faculty';

export type ProjectStatus =
  | 'Open for Applications'
  | 'Team Formation'
  | 'In Progress'
  | 'Completed';

export type ApplicationStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Withdrawn';

export type TaskStatus = 'To Do' | 'In Progress' | 'Completed';

export type ProfileVisibility = 'public' | 'students_only' | 'private';

export interface SkillItem {
  name: string;
  category: 'technical' | 'non_technical' | 'language' | 'framework';
  proficiency?: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface QualificationItem {
  id: string;
  degree: string;
  institution: string;
  yearRange: string;
  score?: string;
}

export interface ExperienceItem {
  id: string;
  title: string;
  organization: string;
  type: 'Internship' | 'Research' | 'Fellowship' | 'Part-Time';
  duration: string;
  description: string;
}

export interface PreviousProjectItem {
  id: string;
  title: string;
  role: string;
  technologies: string[];
  description: string;
  link?: string;
}

export interface PrivacySettings {
  profileVisibility: ProfileVisibility;
  showContact: boolean;
  showSocialLinks: boolean;
  showCgpa: boolean;
}

export interface StudentProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'student';
  avatarUrl?: string;
  registrationNumber: string;
  department: string;
  course: string;
  academicYear: string;
  cgpa?: string;
  bio: string;
  phone: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  skills: SkillItem[];
  qualifications: QualificationItem[];
  interests: string[];
  preferredRoles: string[];
  availability: string;
  certifications: string[];
  achievements: string[];
  experience: ExperienceItem[];
  previousProjects: PreviousProjectItem[];
  privacy: PrivacySettings;
  createdAt: string;
}

export interface FacultyProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'faculty';
  avatarUrl?: string;
  employeeId: string;
  department: string;
  designation: string;
  researchAreas: string[];
  createdAt: string;
}

export type AppUser = StudentProfile | FacultyProfile;

export interface ProjectPublic {
  id: string;
  leaderId: string;
  leaderName: string;
  leaderDepartment: string;
  title: string;
  shortOverview: string;
  domain: string;
  department: string;
  technologies: string[];
  requiredSkills: string[];
  requiredRoles: string[];
  totalTeamSize: number;
  availablePositions: number;
  deadline: string;
  imageUrl?: string;
  status: ProjectStatus;
  createdAt: string;
}

export interface ProjectPrivateDetails {
  projectId: string;
  fullDescription: string;
  problemStatement: string;
}

export interface Application {
  id: string;
  projectId: string;
  applicantId: string;
  introduction: string;
  motivation: string;
  relevantSkills: string[];
  previousExperience: string;
  preferredRole: string;
  status: ApplicationStatus;
  createdAt: string;
}

export interface TeamMember {
  userId: string;
  role: string;
  isLeader: boolean;
  joinedAt: string;
}

export interface Team {
  id: string;
  projectId: string;
  leaderId: string;
  name: string;
  members: TeamMember[];
  createdAt: string;
}

export interface TeamExitRequest {
  id: string;
  teamId: string;
  projectId: string;
  studentId: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Declined';
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  attachmentName?: string;
  attachmentUrl?: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  type: 'direct' | 'team_group';
  projectId?: string;
  title: string;
  participantIds: string[];
  unreadBy: Record<string, number>;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type:
    | 'application_received'
    | 'application_accepted'
    | 'application_rejected'
    | 'team_joined'
    | 'message_received'
    | 'team_announcement'
    | 'project_status'
    | 'exit_request';
  title: string;
  message: string;
  linkTab?: string;
  isRead: boolean;
  createdAt: string;
}

export interface WorkspaceTask {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: 'Low' | 'Medium' | 'High';
  assigneeId: string;
  dueDate: string;
  createdBy: string;
  createdAt: string;
}

export interface WorkspaceResource {
  id: string;
  projectId: string;
  addedBy: string;
  title: string;
  url: string;
  resourceType: 'GitHub' | 'Figma' | 'Docs' | 'Dataset' | 'Link';
  createdAt: string;
}

export interface PortfolioProject {
  id: string;
  studentId: string;
  projectId: string;
  projectTitle: string;
  projectOverview: string;
  individualRole: string;
  technologies: string[];
  individualContribution: string;
  teamMembers: { name: string; role: string }[];
  completionDate: string;
  repoOrLiveUrl: string;
}

export interface AIStudentRecommendation {
  student: StudentProfile;
  compatibility: number;
  matchedSkills: string[];
  complementarySkills: string[];
  explanation: string;
}

export interface AIProjectRecommendation {
  project: ProjectPublic;
  compatibility: number;
  matchedSkills: string[];
  explanation: string;
}
