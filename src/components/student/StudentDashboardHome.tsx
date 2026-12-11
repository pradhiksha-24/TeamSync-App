import React from 'react';
import {
  FolderKanban,
  FileCheck2,
  Clock,
  Users,
  Sparkles,
  Bell,
  ArrowUpRight,
  PlusCircle,
  Compass,
  CheckCircle2,
  Award,
} from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { StudentProfile } from '../../types';
import {
  getRecommendedProjectsForStudent,
  getRecommendedStudentsForProject,
} from '../../utils/aiMatcher';

interface Props {
  student: StudentProfile;
  onNavigate: (tab: string) => void;
}

export const StudentDashboardHome: React.FC<Props> = ({ student, onNavigate }) => {
  const { projects, applications, teams, notifications, students, getPrivateProjectDetails } =
    useTeamSync();

  const availableProjects = projects.filter(
    (p) => p.status !== 'Completed' && p.availablePositions > 0
  );
  const myApplications = applications.filter((a) => a.applicantId === student.id);
  const pendingApps = myApplications.filter((a) => a.status === 'Pending');
  const acceptedApps = myApplications.filter((a) => a.status === 'Accepted');
  const myActiveTeams = teams.filter((t) => {
    const proj = projects.find((p) => p.id === t.projectId);
    return (
      proj &&
      proj.status !== 'Completed' &&
      t.members.some((m) => m.userId === student.id)
    );
  });
  const myNotifications = notifications.filter((n) => n.userId === student.id).slice(0, 5);

  const recommendedProjects = getRecommendedProjectsForStudent(
    student,
    projects,
    myApplications.filter((a) => a.status !== 'Withdrawn').map((a) => a.projectId)
  ).slice(0, 3);

  // If student leads an open project, also surface top complementary teammates
  const ledOpenProject = projects.find(
    (p) => p.leaderId === student.id && p.status !== 'Completed' && p.availablePositions > 0
  );
  const [recommendedTeammates, setRecommendedTeammates] = React.useState<any[]>([]);

  React.useEffect(() => {
    let active = true;
    if (!ledOpenProject) {
      setRecommendedTeammates([]);
      return;
    }
    const team = teams.find((t) => t.projectId === ledOpenProject.id);
    const memberIds = team ? team.members.map((m) => m.userId) : [student.id];
    getRecommendedStudentsForProject(
      ledOpenProject,
      getPrivateProjectDetails(ledOpenProject.id) || undefined,
      students,
      memberIds
    ).then((res) => {
      if (active) setRecommendedTeammates(res.recommendations.slice(0, 3));
    });
    return () => {
      active = false;
    };
  }, [ledOpenProject, teams, students, student.id, getPrivateProjectDetails]);

  const stats = [
    {
      label: 'Available Projects',
      value: availableProjects.length,
      icon: FolderKanban,
      accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
      action: () => onNavigate('explore'),
    },
    {
      label: 'My Applications',
      value: myApplications.length,
      icon: FileCheck2,
      accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
      action: () => onNavigate('my-applications'),
    },
    {
      label: 'Pending / Accepted',
      value: `${pendingApps.length} / ${acceptedApps.length}`,
      icon: Clock,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      action: () => onNavigate('my-applications'),
    },
    {
      label: 'Active Teams',
      value: myActiveTeams.length,
      icon: Users,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      action: () => onNavigate('my-teams'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-card p-6 bg-gradient-to-r from-indigo-950/60 via-slate-900 to-slate-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            {student.department} • {student.academicYear}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Welcome back, {student.fullName.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Discover interdisciplinary projects, collaborate with your team, or build your ATS resume.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button onClick={() => onNavigate('explore')} className="btn-secondary">
            <Compass className="w-4 h-4 text-cyan-400" />
            Explore Projects
          </button>
          <button onClick={() => onNavigate('create-project')} className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            Create Project
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <button
              key={st.label}
              onClick={st.action}
              className="glass-card p-5 text-left hover:border-slate-700 transition group"
            >
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl border ${st.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-white transition" />
              </div>
              <div className="mt-4">
                <div className="text-2xl font-extrabold text-white">{st.value}</div>
                <div className="text-xs font-medium text-slate-400 mt-0.5">{st.label}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recommended Projects */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h2 className="text-base font-bold text-white">AI-Recommended Projects for You</h2>
              </div>
              <button
                onClick={() => onNavigate('explore')}
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                View All →
              </button>
            </div>

            {recommendedProjects.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">
                You have applied to or joined all currently matching projects. Create a new project to lead a team!
              </p>
            ) : (
              <div className="space-y-3">
                {recommendedProjects.map(({ project, compatibility, matchedSkills, explanation }) => (
                  <div
                    key={project.id}
                    className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/90 hover:border-indigo-500/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                          {compatibility}% Match
                        </span>
                        <span className="text-xs text-slate-400">{project.domain}</span>
                      </div>
                      <h3 className="font-bold text-white text-sm">{project.title}</h3>
                      <p className="text-xs text-slate-400">{explanation}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {matchedSkills.map((sk) => (
                          <span
                            key={sk}
                            className="text-[11px] px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => onNavigate('explore')}
                      className="btn-primary shrink-0 text-xs py-2 px-3.5"
                    >
                      Inspect & Apply
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recommended Complementary Teammates (if leading an open project) */}
          {ledOpenProject && recommendedTeammates.length > 0 && (
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-cyan-400" />
                    <h2 className="text-base font-bold text-white">
                      Recommended Complementary Teammates
                    </h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    For your project: <span className="text-slate-200">{ledOpenProject.title}</span>
                  </p>
                </div>
                <button
                  onClick={() => onNavigate('my-teams')}
                  className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                >
                  Manage Team →
                </button>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {recommendedTeammates.map((rec) => (
                  <div
                    key={rec.student.id}
                    className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-white truncate">
                          {rec.student.fullName}
                        </span>
                        <span className="text-xs font-bold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full">
                          {rec.compatibility}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {rec.student.academicYear} • {rec.student.department.split('&')[0]}
                      </p>
                      <p className="text-xs text-slate-300 mt-2 line-clamp-2">{rec.explanation}</p>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-3">
                      {(rec.complementarySkills.length > 0
                        ? rec.complementarySkills
                        : rec.matchedSkills
                      )
                        .slice(0, 3)
                        .map((s: string) => (
                          <span
                            key={s}
                            className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                          >
                            {s}
                          </span>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Recent Notifications & Activity */}
        <div className="space-y-6">
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" />
                <h2 className="text-base font-bold text-white">Recent Notifications</h2>
              </div>
              <button
                onClick={() => onNavigate('notifications')}
                className="text-xs text-indigo-400 hover:text-indigo-300"
              >
                All
              </button>
            </div>
            {myNotifications.length === 0 ? (
              <p className="text-xs text-slate-400">No recent notifications.</p>
            ) : (
              <div className="space-y-3">
                {myNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-xl border text-xs ${
                      n.isRead
                        ? 'bg-slate-950/50 border-slate-800/70 text-slate-400'
                        : 'bg-indigo-950/30 border-indigo-500/30 text-slate-200'
                    }`}
                  >
                    <div className="font-semibold text-white">{n.title}</div>
                    <p className="mt-0.5 leading-relaxed">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card p-6">
            <h2 className="text-base font-bold text-white mb-3 flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-400" />
              Recent Activity
            </h2>
            <div className="space-y-3 text-xs">
              {myActiveTeams.map((t) => {
                const p = projects.find((pr) => pr.id === t.projectId);
                return (
                  <div key={t.id} className="flex items-start gap-2.5 text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      Active in <span className="font-semibold text-white">{p?.title}</span> (
                      {t.members.length}/{p?.totalTeamSize} members)
                    </div>
                  </div>
                );
              })}
              {myApplications.slice(0, 3).map((app) => {
                const p = projects.find((pr) => pr.id === app.projectId);
                return (
                  <div key={app.id} className="flex items-start gap-2.5 text-slate-300">
                    <FileCheck2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <div>
                      Application for <span className="font-semibold text-white">{p?.title}</span>:{' '}
                      <span className="text-indigo-300 font-medium">{app.status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
