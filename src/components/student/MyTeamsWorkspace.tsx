import React, { useState, useEffect } from 'react';
import {
  Users,
  Lock,
  CheckCircle2,
  Plus,
  Trash2,
  Sparkles,
  UserCheck,
  UserX,
  MessageSquare,
  Link2,
  LogOut,
  Edit3,
  BarChart3,
  Award,
  ExternalLink,
} from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import {
  ProjectStatus,
  StudentProfile,
  TaskStatus,
  AIStudentRecommendation,
} from '../../types';
import { getRecommendedStudentsForProject } from '../../utils/aiMatcher';

interface Props {
  student: StudentProfile;
  onNavigate: (tab: string) => void;
}

export const MyTeamsWorkspace: React.FC<Props> = ({ student, onNavigate }) => {
  const {
    projects,
    teams,
    students,
    applications,
    tasks,
    resources,
    exitRequests,
    getPrivateProjectDetails,
    updateProjectStatus,
    updateProject,
    decideApplication,
    removeTeamMember,
    requestTeamExit,
    decideExitRequest,
    createTask,
    updateTaskStatus,
    deleteTask,
    addWorkspaceResource,
    startDirectConversation,
  } = useTeamSync();

  // Only teams where student is Leader or Accepted Member
  const myTeams = teams.filter((t) => t.members.some((m) => m.userId === student.id));
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    myTeams[0]?.projectId || ''
  );
  const [workspaceTab, setWorkspaceTab] = useState<
    'overview' | 'tasks' | 'applicants' | 'ai-match' | 'settings'
  >('overview');

  useEffect(() => {
    if (!myTeams.some((t) => t.projectId === selectedProjectId) && myTeams[0]) {
      setSelectedProjectId(myTeams[0].projectId);
    }
  }, [myTeams, selectedProjectId]);

  const activeTeam = myTeams.find((t) => t.projectId === selectedProjectId);
  const activeProject = projects.find((p) => p.id === selectedProjectId);
  const privateDetails = selectedProjectId ? getPrivateProjectDetails(selectedProjectId) : null;
  const isLeader = activeProject?.leaderId === student.id;

  // Task Form State
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [taskAssignee, setTaskAssignee] = useState(student.id);
  const [taskDue, setTaskDue] = useState('2026-12-25');

  // Resource Form State
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resType, setResType] = useState<'GitHub' | 'Figma' | 'Docs' | 'Dataset' | 'Link'>(
    'GitHub'
  );

  // Exit Request State
  const [exitReason, setExitReason] = useState('');
  const [showExitForm, setShowExitForm] = useState(false);

  // Edit Project State (Leader)
  const [editOverview, setEditOverview] = useState('');
  const [editPrivateDesc, setEditPrivateDesc] = useState('');
  const [editProblem, setEditProblem] = useState('');
  const [editPositions, setEditPositions] = useState(1);

  useEffect(() => {
    if (activeProject) {
      setEditOverview(activeProject.shortOverview);
      setEditPositions(activeProject.availablePositions);
      setTaskAssignee(activeProject.leaderId);
    }
    if (privateDetails) {
      setEditPrivateDesc(privateDetails.fullDescription);
      setEditProblem(privateDetails.problemStatement);
    }
  }, [activeProject, privateDetails]);

  // AI Recommendations for active project
  const [aiRecs, setAiRecs] = useState<AIStudentRecommendation[]>([]);
  const [aiEngine, setAiEngine] = useState<'gemini-server' | 'local-engine'>('local-engine');

  useEffect(() => {
    let mounted = true;
    if (!activeProject || !activeTeam) return;
    getRecommendedStudentsForProject(
      activeProject,
      privateDetails || undefined,
      students,
      activeTeam.members.map((m) => m.userId)
    ).then((res) => {
      if (mounted) {
        setAiRecs(res.recommendations);
        setAiEngine(res.engine);
      }
    });
    return () => {
      mounted = false;
    };
  }, [activeProject, activeTeam, privateDetails, students]);

  if (myTeams.length === 0 || !activeProject || !activeTeam) {
    return (
      <div className="glass-card p-10 text-center space-y-3">
        <Users className="w-10 h-10 text-slate-600 mx-auto" />
        <h2 className="text-lg font-bold text-white">No Active Teams Yet</h2>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Create your own project to become a Team Leader or apply to open projects to unlock
          private team workspaces.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button onClick={() => onNavigate('explore')} className="btn-secondary">
            Explore Projects
          </button>
          <button onClick={() => onNavigate('create-project')} className="btn-primary">
            Create Project
          </button>
        </div>
      </div>
    );
  }

  // Skill-Gap Analysis Calculation
  const memberProfiles = activeTeam.members
    .map((m) => ({
      member: m,
      profile: students.find((s) => s.id === m.userId),
    }))
    .filter((x) => x.profile);

  const combinedMemberSkills = new Set<string>();
  memberProfiles.forEach(({ profile }) =>
    profile?.skills.forEach((sk) => combinedMemberSkills.add(sk.name.toLowerCase()))
  );

  const requiredSkills = activeProject.requiredSkills;
  const coveredSkills = requiredSkills.filter((req) =>
    combinedMemberSkills.has(req.toLowerCase())
  );
  const missingSkills = requiredSkills.filter(
    (req) => !combinedMemberSkills.has(req.toLowerCase())
  );
  const skillCoveragePct =
    requiredSkills.length > 0
      ? Math.round((coveredSkills.length / requiredSkills.length) * 100)
      : 100;

  const projectTasks = tasks.filter((t) => t.projectId === activeProject.id);
  const projectResources = resources.filter((r) => r.projectId === activeProject.id);
  const projectApps = applications.filter((a) => a.projectId === activeProject.id);
  const pendingApps = projectApps.filter((a) => a.status === 'Pending');
  const projectExitRequests = exitRequests.filter(
    (r) => r.projectId === activeProject.id && r.status === 'Pending'
  );

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    createTask({
      projectId: activeProject.id,
      title: taskTitle,
      description: taskDesc,
      priority: taskPriority,
      assigneeId: taskAssignee,
      dueDate: taskDue,
    });
    setTaskTitle('');
    setTaskDesc('');
  };

  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resUrl.trim()) return;
    addWorkspaceResource({
      projectId: activeProject.id,
      title: resTitle,
      url: resUrl,
      resourceType: resType,
    });
    setResTitle('');
    setResUrl('');
  };

  const handleDirectChat = (targetUserId: string) => {
    const res = startDirectConversation(targetUserId, activeProject.id);
    if (res.ok) onNavigate('inbox');
  };

  return (
    <div className="space-y-6">
      {/* Team Selector Pills */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {myTeams.map((t) => {
            const p = projects.find((pr) => pr.id === t.projectId);
            if (!p) return null;
            const active = p.id === activeProject.id;
            return (
              <button
                key={t.id}
                onClick={() => setSelectedProjectId(p.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-2 ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-600/20'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                {p.title}
                {p.leaderId === student.id && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30">Leader</span>
                )}
              </button>
            );
          })}
        </div>

        <button onClick={() => onNavigate('inbox')} className="btn-secondary text-xs py-2">
          <MessageSquare className="w-4 h-4 text-cyan-400" />
          Open Team Group Chat
        </button>
      </div>

      {/* Workspace Header & Status Controls */}
      <div className="glass-card p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30">
                <Lock className="w-3 h-3" /> Private Team Workspace
              </span>
              <span className="text-xs text-slate-400">{activeProject.domain}</span>
              <span className="text-xs text-slate-400">
                • {activeTeam.members.length}/{activeProject.totalTeamSize} Members
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white mt-2">{activeProject.title}</h1>
          </div>

          {/* Project Status Control (Team Leader Only) */}
          <div className="flex items-center gap-3 flex-wrap">
            {isLeader ? (
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-400 font-medium">Status:</label>
                <select
                  value={activeProject.status}
                  onChange={(e) =>
                    updateProjectStatus(activeProject.id, e.target.value as ProjectStatus)
                  }
                  className="input-dark text-xs py-2 w-48"
                >
                  <option value="Open for Applications">Open for Applications</option>
                  <option value="Team Formation">Team Formation</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed (Auto-Portfolio)</option>
                </select>
              </div>
            ) : (
              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 border border-slate-700">
                Status: {activeProject.status}
              </span>
            )}
          </div>
        </div>

        {activeProject.status === 'Completed' && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 text-xs flex items-center justify-between gap-2 flex-wrap">
            <span className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400 shrink-0" />
              Project Completed! Automatically added to the verified portfolio of all accepted team
              members.
            </span>
            <button
              onClick={() => onNavigate('profile')}
              className="underline font-semibold text-emerald-300"
            >
              View in My Portfolio →
            </button>
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t border-slate-800 overflow-x-auto">
          <button
            onClick={() => setWorkspaceTab('overview')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
              workspaceTab === 'overview'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Private Specs & Skill-Gap
          </button>
          <button
            onClick={() => setWorkspaceTab('tasks')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
              workspaceTab === 'tasks'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Tasks & Resources ({projectTasks.length})
          </button>
          {isLeader && (
            <>
              <button
                onClick={() => setWorkspaceTab('applicants')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                  workspaceTab === 'applicants'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Applicants & Exit Requests
                {pendingApps.length + projectExitRequests.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-indigo-600 text-white text-[10px]">
                    {pendingApps.length + projectExitRequests.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setWorkspaceTab('ai-match')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                  workspaceTab === 'ai-match'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                AI Teammate Matcher
              </button>
              <button
                onClick={() => setWorkspaceTab('settings')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                  workspaceTab === 'settings'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Edit Project
              </button>
            </>
          )}
        </div>
      </div>

      {/* TAB 1: PRIVATE SPECS, TEAM ROSTER & COMPACT SKILL-GAP ANALYSIS */}
      {workspaceTab === 'overview' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Confidential Details */}
            <div className="glass-card p-6 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-indigo-400" />
                Confidential Problem Statement & Architecture
              </h2>
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-1">
                  Problem Statement
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {privateDetails?.problemStatement || 'No private problem statement recorded.'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800">
                <div className="text-xs font-semibold text-cyan-300 uppercase tracking-wider mb-1">
                  Full Private Description
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {privateDetails?.fullDescription || activeProject.shortOverview}
                </p>
              </div>
            </div>

            {/* Accepted Team Members */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-white">Accepted Team Members</h2>
                {!isLeader && (
                  <button
                    onClick={() => setShowExitForm((v) => !v)}
                    className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Request to Leave Team
                  </button>
                )}
              </div>

              {showExitForm && !isLeader && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!exitReason.trim()) return;
                    requestTeamExit(activeProject.id, exitReason);
                    setExitReason('');
                    setShowExitForm(false);
                  }}
                  className="mb-4 p-4 rounded-xl bg-rose-950/20 border border-rose-500/30 space-y-2.5"
                >
                  <label className="block text-xs font-semibold text-rose-200">
                    Reason for Team Exit Request
                  </label>
                  <input
                    type="text"
                    required
                    value={exitReason}
                    onChange={(e) => setExitReason(e.target.value)}
                    placeholder="Briefly explain why you need to step down..."
                    className="input-dark text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowExitForm(false)}
                      className="btn-secondary text-xs py-1.5"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                    >
                      Submit Exit Request
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {memberProfiles.map(({ member, profile }) => {
                  if (!profile) return null;
                  return (
                    <div
                      key={member.userId}
                      className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3 flex-wrap"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{profile.fullName}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300">
                            {member.role}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {profile.department} • {profile.academicYear}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {profile.id !== student.id && (
                          <button
                            onClick={() => handleDirectChat(profile.id)}
                            className="btn-secondary text-xs py-1.5 px-3"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Message
                          </button>
                        )}
                        {isLeader && !member.isLeader && (
                          <button
                            onClick={() => removeTeamMember(activeProject.id, profile.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                            title="Remove member"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Compact Team Skill-Gap Analysis */}
          <div className="glass-card p-6 space-y-5 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-400" />
                Team Skill-Gap Analysis
              </h2>
              <span className="text-sm font-extrabold text-indigo-300">{skillCoveragePct}%</span>
            </div>

            <div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${skillCoveragePct}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400 mt-2">
                <span>Accepted: {activeTeam.members.length}</span>
                <span>Open Positions: {activeProject.availablePositions}</span>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-emerald-300 mb-1.5">
                Skills Covered ({coveredSkills.length}/{requiredSkills.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {coveredSkills.length === 0 ? (
                  <span className="text-xs text-slate-500">None yet</span>
                ) : (
                  coveredSkills.map((sk) => (
                    <span
                      key={sk}
                      className="text-xs px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                    >
                      ✓ {sk}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-amber-300 mb-1.5">
                Missing Skill Gaps ({missingSkills.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {missingSkills.length === 0 ? (
                  <span className="text-xs text-emerald-400">All required skills covered!</span>
                ) : (
                  missingSkills.map((sk) => (
                    <span
                      key={sk}
                      className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20"
                    >
                      {sk}
                    </span>
                  ))
                )}
              </div>
            </div>

            {missingSkills.length > 0 && aiRecs.length > 0 && (
              <div className="pt-3 border-t border-slate-800">
                <div className="text-xs font-semibold text-slate-300 mb-2">
                  Top Candidates to Fill Gaps
                </div>
                <div className="space-y-2">
                  {aiRecs.slice(0, 2).map((rec) => (
                    <div
                      key={rec.student.id}
                      className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
                    >
                      <div className="flex justify-between font-semibold text-white">
                        <span>{rec.student.fullName}</span>
                        <span className="text-cyan-300">{rec.compatibility}%</span>
                      </div>
                      <p className="text-slate-400 text-[11px] mt-0.5 line-clamp-2">
                        {rec.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TASKS & SHARED WORKSPACE RESOURCES */}
      {workspaceTab === 'tasks' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {isLeader && (
              <form onSubmit={handleAddTask} className="glass-card p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">Assign New Team Task</h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    placeholder="Task title..."
                    className="input-dark text-xs"
                  />
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    className="input-dark text-xs"
                  >
                    {memberProfiles.map(({ profile }) =>
                      profile ? (
                        <option key={profile.id} value={profile.id}>
                          Assign to: {profile.fullName}
                        </option>
                      ) : null
                    )}
                  </select>
                  <input
                    type="text"
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    placeholder="Deliverable details..."
                    className="input-dark text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={taskPriority}
                      onChange={(e) => setTaskPriority(e.target.value as any)}
                      className="input-dark text-xs"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                    <input
                      type="date"
                      value={taskDue}
                      onChange={(e) => setTaskDue(e.target.value)}
                      className="input-dark text-xs"
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn-primary text-xs py-2">
                    <Plus className="w-3.5 h-3.5" />
                    Create Task
                  </button>
                </div>
              </form>
            )}

            <div className="glass-card p-5 space-y-3">
              <h3 className="text-base font-bold text-white">Project Task Board</h3>
              {projectTasks.length === 0 ? (
                <p className="text-xs text-slate-400">No tasks created yet.</p>
              ) : (
                projectTasks.map((task) => {
                  const assignee = students.find((s) => s.id === task.assigneeId);
                  const canEditStatus = isLeader || task.assigneeId === student.id;
                  return (
                    <div
                      key={task.id}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-white">{task.title}</span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded font-semibold ${
                              task.priority === 'High'
                                ? 'bg-rose-500/15 text-rose-300'
                                : task.priority === 'Medium'
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {task.priority}
                          </span>
                        </div>
                        {task.description && (
                          <p className="text-xs text-slate-400 mt-1">{task.description}</p>
                        )}
                        <div className="text-[11px] text-slate-500 mt-1.5">
                          Assignee: <span className="text-slate-300">{assignee?.fullName}</span> •
                          Due {task.dueDate}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          disabled={!canEditStatus}
                          value={task.status}
                          onChange={(e) =>
                            updateTaskStatus(task.id, e.target.value as TaskStatus)
                          }
                          className="input-dark text-xs py-1.5 w-32"
                        >
                          <option value="To Do">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                        {isLeader && (
                          <button
                            onClick={() => deleteTask(task.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Shared Workspace Resources */}
          <div className="glass-card p-5 space-y-4 h-fit">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Link2 className="w-4 h-4 text-cyan-400" />
              Shared Resources
            </h3>

            <form onSubmit={handleAddResource} className="space-y-2.5">
              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Resource title (e.g., API Spec)"
                className="input-dark text-xs"
              />
              <input
                type="url"
                required
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                placeholder="https://..."
                className="input-dark text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value as any)}
                  className="input-dark text-xs"
                >
                  <option value="GitHub">GitHub</option>
                  <option value="Figma">Figma</option>
                  <option value="Docs">Docs</option>
                  <option value="Dataset">Dataset</option>
                  <option value="Link">Link</option>
                </select>
                <button type="submit" className="btn-primary text-xs py-2 shrink-0">
                  Add
                </button>
              </div>
            </form>

            <div className="space-y-2 pt-2">
              {projectResources.map((r) => (
                <a
                  key={r.id}
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block p-3 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-cyan-500/40 transition"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-white">
                    <span className="truncate">{r.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{r.resourceType}</div>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: APPLICANT REVIEW & COMPARISON (TEAM LEADER ONLY) */}
      {workspaceTab === 'applicants' && isLeader && (
        <div className="space-y-6">
          {projectExitRequests.length > 0 && (
            <div className="glass-card p-5 border-amber-500/30 space-y-3">
              <h3 className="text-sm font-bold text-amber-300">Pending Team Exit Requests</h3>
              {projectExitRequests.map((req) => {
                const stu = students.find((s) => s.id === req.studentId);
                return (
                  <div
                    key={req.id}
                    className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div className="text-xs">
                      <span className="font-bold text-white">{stu?.fullName}</span>: {req.reason}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => decideExitRequest(req.id, 'Approved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Approve Exit
                      </button>
                      <button
                        onClick={() => decideExitRequest(req.id, 'Declined')}
                        className="btn-secondary text-xs py-1.5"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">
                Applicant Review & Side-by-Side Comparison ({projectApps.length})
              </h2>
              <span className="text-xs text-slate-400">
                Open Positions: <strong className="text-white">{activeProject.availablePositions}</strong>
              </span>
            </div>

            {projectApps.length === 0 ? (
              <p className="text-xs text-slate-400">No applications received yet.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {projectApps.map((app) => {
                  const applicant = students.find((s) => s.id === app.applicantId);
                  if (!applicant) return null;
                  return (
                    <div
                      key={app.id}
                      className="p-5 rounded-xl bg-slate-950/80 border border-slate-800 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-base text-white">{applicant.fullName}</h3>
                            <p className="text-xs text-slate-400">
                              {applicant.course} • {applicant.academicYear}{' '}
                              {applicant.cgpa && applicant.privacy.showCgpa
                                ? `• CGPA ${applicant.cgpa}`
                                : ''}
                            </p>
                          </div>
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300">
                            {app.preferredRole}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">
                          <strong className="text-slate-400">Intro:</strong> {app.introduction}
                        </p>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          <strong className="text-slate-400">Motivation:</strong> {app.motivation}
                        </p>
                        {app.previousExperience && (
                          <p className="text-xs text-slate-400">
                            <strong className="text-slate-300">Experience:</strong>{' '}
                            {app.previousExperience}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {app.relevantSkills.map((sk) => (
                            <span
                              key={sk}
                              className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                        <button
                          onClick={() => handleDirectChat(applicant.id)}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Chat
                        </button>

                        {app.status === 'Pending' ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => decideApplication(app.id, 'Rejected')}
                              className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold"
                            >
                              Reject
                            </button>
                            <button
                              onClick={() => decideApplication(app.id, 'Accepted')}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Accept into Team
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-semibold text-slate-400">
                            Decision: {app.status}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: AI TEAMMATE MATCHER (TEAM LEADER) */}
      {workspaceTab === 'ai-match' && isLeader && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                AI Complementary Teammate Recommendations
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Analyzes your private problem statement and current team skill gaps to rank
                complementary students.
              </p>
            </div>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              Engine: {aiEngine === 'gemini-server' ? 'Gemini AI Server' : 'Smart Skill-Gap Matcher'}
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {aiRecs.map((rec) => (
              <div
                key={rec.student.id}
                className="p-5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-white text-base">{rec.student.fullName}</h3>
                    <p className="text-xs text-slate-400">
                      {rec.student.department} • {rec.student.academicYear}
                    </p>
                  </div>
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    {rec.compatibility}% Compatible
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{rec.explanation}</p>

                <div className="flex flex-wrap gap-1.5">
                  {rec.complementarySkills.map((sk) => (
                    <span
                      key={sk}
                      className="text-[11px] px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/20"
                    >
                      + {sk} (Fills Gap)
                    </span>
                  ))}
                  {rec.matchedSkills.map((sk) => (
                    <span
                      key={sk}
                      className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                <div className="pt-2 flex items-center justify-between text-xs text-slate-400">
                  <span>Preferred: {rec.student.preferredRoles.join(', ') || 'Flexible'}</span>
                  <button
                    onClick={() => handleDirectChat(rec.student.id)}
                    className="btn-primary text-xs py-1.5 px-3"
                  >
                    Invite / Message
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: EDIT PROJECT SETTINGS (TEAM LEADER ONLY) */}
      {workspaceTab === 'settings' && isLeader && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProject(
              activeProject.id,
              { shortOverview: editOverview, availablePositions: editPositions },
              { fullDescription: editPrivateDesc, problemStatement: editProblem }
            );
            setWorkspaceTab('overview');
          }}
          className="glass-card p-6 space-y-4 max-w-3xl"
        >
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-indigo-400" />
            Edit Project Specifications & Open Positions
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Public Overview
            </label>
            <textarea
              rows={2}
              value={editOverview}
              onChange={(e) => setEditOverview(e.target.value)}
              className="input-dark"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Private Problem Statement
            </label>
            <textarea
              rows={3}
              value={editProblem}
              onChange={(e) => setEditProblem(e.target.value)}
              className="input-dark"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Private Full Description
            </label>
            <textarea
              rows={3}
              value={editPrivateDesc}
              onChange={(e) => setEditPrivateDesc(e.target.value)}
              className="input-dark"
            />
          </div>
          <div className="w-48">
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Available Positions
            </label>
            <input
              type="number"
              min={0}
              max={10}
              value={editPositions}
              onChange={(e) => setEditPositions(Number(e.target.value))}
              className="input-dark"
            />
          </div>
          <button type="submit" className="btn-primary">
            <CheckCircle2 className="w-4 h-4" />
            Save Project Changes
          </button>
        </form>
      )}
    </div>
  );
};
