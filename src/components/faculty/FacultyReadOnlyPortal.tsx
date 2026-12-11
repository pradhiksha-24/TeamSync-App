import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  Users,
  FolderKanban,
  FileCheck2,
  Search,
  Eye,
  Lock,
  LogOut,
  BarChart3,
  Award,
  X,
} from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { FacultyProfile, StudentProfile } from '../../types';

interface Props {
  facultyUser: FacultyProfile;
}

export const FacultyReadOnlyPortal: React.FC<Props> = ({ facultyUser }) => {
  const { students, projects, teams, applications, portfolioProjects, logout } = useTeamSync();

  const [tab, setTab] = useState<'dashboard' | 'students' | 'projects' | 'teams'>('dashboard');
  const [stuSearch, setStuSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(students.map((s) => s.department)))],
    [students]
  );

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (deptFilter !== 'All' && s.department !== deptFilter) return false;
      if (yearFilter !== 'All' && s.academicYear !== yearFilter) return false;
      if (stuSearch.trim()) {
        const q = stuSearch.toLowerCase();
        const hit =
          s.fullName.toLowerCase().includes(q) ||
          s.registrationNumber.toLowerCase().includes(q) ||
          s.skills.some((sk) => sk.name.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [students, deptFilter, yearFilter, stuSearch]);

  // Analytics Distributions
  const statusCounts = useMemo(() => {
    const map: Record<string, number> = {
      'Open for Applications': 0,
      'Team Formation': 0,
      'In Progress': 0,
      Completed: 0,
    };
    projects.forEach((p) => {
      map[p.status] = (map[p.status] || 0) + 1;
    });
    return map;
  }, [projects]);

  const domainCounts = useMemo(() => {
    const map: Record<string, number> = {};
    projects.forEach((p) => {
      map[p.domain] = (map[p.domain] || 0) + 1;
    });
    return Object.entries(map);
  }, [projects]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Faculty Navigation Bar */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800 px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center font-bold text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-white tracking-tight">TeamSync</span>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Faculty Oversight • Strictly Read-Only
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {facultyUser.fullName} • {facultyUser.designation} ({facultyUser.department})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {(
              [
                { id: 'dashboard', label: 'Analytics Dashboard' },
                { id: 'students', label: 'Student Directory' },
                { id: 'projects', label: 'Project Monitoring' },
                { id: 'teams', label: 'Team Monitoring' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}

            <button onClick={logout} className="btn-secondary text-xs py-2 px-3 ml-2">
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
        {/* Read-Only Security Notice */}
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-emerald-500/20 text-xs text-slate-300 flex items-center justify-between flex-wrap gap-2">
          <span className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Read-Only Governance Mode:</strong> Database RLS policies prevent faculty
              accounts from mutating student records, editing projects, reviewing applications, or
              accessing confidential project specifications and private team chats.
            </span>
          </span>
        </div>

        {/* 1. FACULTY DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-card p-5">
                <Users className="w-5 h-5 text-indigo-400" />
                <div className="text-2xl font-extrabold text-white mt-3">{students.length}</div>
                <div className="text-xs text-slate-400">Total Registered Students</div>
              </div>
              <div className="glass-card p-5">
                <FolderKanban className="w-5 h-5 text-cyan-400" />
                <div className="text-2xl font-extrabold text-white mt-3">{projects.length}</div>
                <div className="text-xs text-slate-400">Total Published Projects</div>
              </div>
              <div className="glass-card p-5">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div className="text-2xl font-extrabold text-white mt-3">{teams.length}</div>
                <div className="text-xs text-slate-400">Active Project Teams</div>
              </div>
              <div className="glass-card p-5">
                <FileCheck2 className="w-5 h-5 text-amber-400" />
                <div className="text-2xl font-extrabold text-white mt-3">{applications.length}</div>
                <div className="text-xs text-slate-400">Total Student Applications</div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="glass-card p-6 space-y-4">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  Project Status Distribution
                </h2>
                <div className="space-y-3">
                  {Object.entries(statusCounts).map(([status, count]) => {
                    const pct =
                      projects.length > 0 ? Math.round((count / projects.length) * 100) : 0;
                    return (
                      <div key={status} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300 font-medium">{status}</span>
                          <span className="text-white font-bold">
                            {count} ({pct}%)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="glass-card p-6 space-y-4">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-indigo-400" />
                  Projects by Domain
                </h2>
                <div className="space-y-3">
                  {domainCounts.map(([domain, count]) => {
                    const pct =
                      projects.length > 0 ? Math.round((count / projects.length) * 100) : 0;
                    return (
                      <div key={domain} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-300 font-medium">{domain}</span>
                          <span className="text-white font-bold">{count}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. STUDENT DIRECTORY (READ-ONLY) */}
        {tab === 'students' && (
          <div className="space-y-5">
            <div className="glass-card p-4 grid sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={stuSearch}
                  onChange={(e) => setStuSearch(e.target.value)}
                  placeholder="Search name, reg no, or skill..."
                  className="input-dark pl-10 text-xs"
                />
              </div>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="input-dark text-xs"
              >
                {departments.map((d) => (
                  <option key={d} value={d}>
                    Department: {d}
                  </option>
                ))}
              </select>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="input-dark text-xs"
              >
                <option value="All">Year: All</option>
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStudents.map((stu) => {
                const completedCount = portfolioProjects.filter(
                  (p) => p.studentId === stu.id
                ).length;
                return (
                  <div key={stu.id} className="glass-card p-5 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-bold text-white text-base">{stu.fullName}</h3>
                          <p className="text-xs text-slate-400">
                            {stu.registrationNumber} • {stu.academicYear}
                          </p>
                        </div>
                        {stu.cgpa && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300">
                            CGPA {stu.cgpa}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 mt-1">{stu.course}</p>
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {stu.skills.slice(0, 5).map((sk) => (
                          <span
                            key={sk.name}
                            className="text-[11px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300"
                          >
                            {sk.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-400">
                        Portfolio Projects: <strong className="text-white">{completedCount}</strong>
                      </span>
                      <button
                        onClick={() => setSelectedStudent(stu)}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect Profile
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. PROJECT MONITORING (PUBLIC SUMMARIES ONLY — PRIVATE DESCRIPTIONS BLOCKED) */}
        {tab === 'projects' && (
          <div className="grid md:grid-cols-2 gap-5">
            {projects.map((proj) => {
              const team = teams.find((t) => t.projectId === proj.id);
              const projApps = applications.filter((a) => a.projectId === proj.id);
              return (
                <div key={proj.id} className="glass-card p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                      {proj.domain}
                    </span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200">
                      {proj.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{proj.title}</h3>
                  <p className="text-xs text-slate-400">
                    Team Leader: <strong className="text-slate-200">{proj.leaderName}</strong> •{' '}
                    {proj.department}
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">{proj.shortOverview}</p>

                  <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                      <div className="font-bold text-white">
                        {team?.members.length || 1}/{proj.totalTeamSize}
                      </div>
                      <div className="text-[11px] text-slate-400">Team Size</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                      <div className="font-bold text-white">{projApps.length}</div>
                      <div className="text-[11px] text-slate-400">Applications</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800">
                      <div className="font-bold text-emerald-300">
                        {projApps.filter((a) => a.status === 'Accepted').length}
                      </div>
                      <div className="text-[11px] text-slate-400">Accepted</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 4. TEAM MONITORING & SKILL COVERAGE */}
        {tab === 'teams' && (
          <div className="grid md:grid-cols-2 gap-5">
            {teams.map((team) => {
              const proj = projects.find((p) => p.id === team.projectId);
              if (!proj) return null;

              const memberProfiles = team.members
                .map((m) => ({
                  member: m,
                  profile: students.find((s) => s.id === m.userId),
                }))
                .filter((x) => x.profile);

              const skillSet = new Set<string>();
              memberProfiles.forEach(({ profile }) =>
                profile?.skills.forEach((sk) => skillSet.add(sk.name.toLowerCase()))
              );
              const covered = proj.requiredSkills.filter((r) => skillSet.has(r.toLowerCase()));
              const coverage =
                proj.requiredSkills.length > 0
                  ? Math.round((covered.length / proj.requiredSkills.length) * 100)
                  : 100;

              return (
                <div key={team.id} className="glass-card p-6 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white">{team.name}</h3>
                      <p className="text-xs text-slate-400">Project: {proj.title}</p>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300">
                      {coverage}% Skill Coverage
                    </span>
                  </div>

                  <div className="space-y-2">
                    {memberProfiles.map(({ member, profile }) =>
                      profile ? (
                        <div
                          key={member.userId}
                          className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-semibold text-white">{profile.fullName}</span>
                            <span className="text-slate-400 ml-2">
                              ({profile.registrationNumber})
                            </span>
                          </div>
                          <span className="text-indigo-300 font-medium">{member.role}</span>
                        </div>
                      ) : null
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Read-Only Student Profile Inspector Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-semibold text-emerald-300">
                  Read-Only Student Academic Record
                </span>
                <h3 className="text-xl font-bold text-white mt-0.5">{selectedStudent.fullName}</h3>
                <p className="text-xs text-slate-400">
                  {selectedStudent.registrationNumber} • {selectedStudent.course} •{' '}
                  {selectedStudent.department}
                </p>
              </div>
              <button
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedStudent.bio}</p>

            <div>
              <h4 className="text-xs font-bold text-slate-200 mb-1.5">Qualifications</h4>
              {selectedStudent.qualifications.map((q) => (
                <div key={q.id} className="text-xs text-slate-300">
                  • {q.degree} — {q.institution} ({q.yearRange}) {q.score ? `[${q.score}]` : ''}
                </div>
              ))}
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-200 mb-1.5">Skills</h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedStudent.skills.map((s) => (
                  <span
                    key={s.name}
                    className="text-[11px] px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-slate-200"
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>

            {selectedStudent.certifications.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-200 mb-1">Certifications</h4>
                <ul className="list-disc pl-4 text-xs text-slate-300">
                  {selectedStudent.certifications.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {selectedStudent.achievements.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-200 mb-1">Achievements</h4>
                <ul className="list-disc pl-4 text-xs text-slate-300">
                  {selectedStudent.achievements.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold text-slate-200 mb-1.5 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-400" />
                Verified Completed Portfolio Projects
              </h4>
              {portfolioProjects.filter((p) => p.studentId === selectedStudent.id).length === 0 ? (
                <p className="text-xs text-slate-500">No completed portfolio projects yet.</p>
              ) : (
                <div className="space-y-2">
                  {portfolioProjects
                    .filter((p) => p.studentId === selectedStudent.id)
                    .map((pp) => (
                      <div
                        key={pp.id}
                        className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs"
                      >
                        <div className="font-bold text-white">{pp.projectTitle}</div>
                        <div className="text-indigo-300">{pp.individualRole}</div>
                        <p className="text-slate-300 mt-1">{pp.individualContribution}</p>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
