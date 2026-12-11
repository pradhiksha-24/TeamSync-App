import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Users,
  Calendar,
  Sparkles,
  Send,
  X,
  CheckCircle2,
  Lock,
  Briefcase,
} from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { ProjectPublic, ProjectStatus, StudentProfile } from '../../types';

interface Props {
  student: StudentProfile;
  onNavigate: (tab: string) => void;
}

export const ExploreProjects: React.FC<Props> = ({ student, onNavigate }) => {
  const { projects, applications, applyToProject, isAcceptedTeamMember } = useTeamSync();

  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'All' | ProjectStatus>('All');

  const [applyingProject, setApplyingProject] = useState<ProjectPublic | null>(null);
  const [intro, setIntro] = useState('');
  const [motivation, setMotivation] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [prevExp, setPrevExp] = useState('');
  const [preferredRole, setPreferredRole] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const domains = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.domain)))],
    [projects]
  );
  const departments = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.department)))],
    [projects]
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          p.title.toLowerCase().includes(q) ||
          p.shortOverview.toLowerCase().includes(q) ||
          p.leaderName.toLowerCase().includes(q) ||
          p.requiredSkills.some((s) => s.toLowerCase().includes(q));
        if (!match) return false;
      }
      if (domainFilter !== 'All' && p.domain !== domainFilter) return false;
      if (deptFilter !== 'All' && p.department !== deptFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (onlyAvailable && p.availablePositions <= 0) return false;
      if (
        skillFilter.trim() &&
        !p.requiredSkills.some((s) => s.toLowerCase().includes(skillFilter.trim().toLowerCase()))
      ) {
        return false;
      }
      return true;
    });
  }, [projects, search, domainFilter, deptFilter, statusFilter, onlyAvailable, skillFilter]);

  const openApplyModal = (proj: ProjectPublic) => {
    setApplyingProject(proj);
    setIntro(student.bio || '');
    setMotivation('');
    setSelectedSkills(
      student.skills
        .map((s) => s.name)
        .filter((name) =>
          proj.requiredSkills.some((req) => req.toLowerCase() === name.toLowerCase())
        )
    );
    setPrevExp(
      student.experience.map((e) => `${e.title} at ${e.organization}`).join('; ') || ''
    );
    setPreferredRole(
      proj.requiredRoles.find((r) => r !== 'Team Leader') || proj.requiredRoles[0] || 'Contributor'
    );
    setFeedback(null);
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingProject) return;
    const res = applyToProject({
      projectId: applyingProject.id,
      introduction: intro,
      motivation,
      relevantSkills: selectedSkills.length > 0 ? selectedSkills : student.skills.map((s) => s.name),
      previousExperience: prevExp,
      preferredRole,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', msg: res.error || 'Could not submit application.' });
    } else {
      setFeedback({ type: 'ok', msg: 'Application submitted! The Team Leader has been notified.' });
      setTimeout(() => {
        setApplyingProject(null);
        setFeedback(null);
      }, 1100);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Explore Campus Projects</h1>
        <p className="text-sm text-slate-400 mt-1">
          Browse public project briefs. Full private specifications and problem statements remain
          protected until you are accepted into a team.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="glass-card p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by project title, overview, skill, or Team Leader..."
              className="input-dark pl-10"
            />
          </div>
          <div className="relative">
            <Filter className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              type="text"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              placeholder="Filter by required skill (e.g., React)"
              className="input-dark pl-10"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="input-dark text-xs"
          >
            {domains.map((d) => (
              <option key={d} value={d}>
                Domain: {d}
              </option>
            ))}
          </select>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="input-dark text-xs"
          >
            {departments.map((d) => (
              <option key={d} value={d}>
                Dept: {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="input-dark text-xs"
          >
            <option value="All">Status: All</option>
            <option value="Open for Applications">Open for Applications</option>
            <option value="Team Formation">Team Formation</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-300 cursor-pointer px-3 py-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500"
            />
            Open positions only
          </label>
        </div>
      </div>

      {/* Project Cards Grid (Strictly public metadata only) */}
      <div className="grid md:grid-cols-2 gap-5">
        {filtered.map((proj) => {
          const isLeader = proj.leaderId === student.id;
          const isMember = isAcceptedTeamMember(proj.id, student.id);
          const myApp = applications.find(
            (a) =>
              a.projectId === proj.id &&
              a.applicantId === student.id &&
              a.status !== 'Withdrawn'
          );

          const statusColor =
            proj.status === 'Open for Applications'
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : proj.status === 'Team Formation'
              ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
              : proj.status === 'In Progress'
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              : 'bg-slate-800 text-slate-300 border-slate-700';

          return (
            <div
              key={proj.id}
              className="glass-card p-6 flex flex-col justify-between hover:border-indigo-500/40 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                    {proj.domain}
                  </span>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${statusColor}`}>
                    {proj.status}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white leading-snug">{proj.title}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Team Leader: <span className="text-slate-200 font-medium">{proj.leaderName}</span> •{' '}
                  {proj.department}
                </p>

                <p className="text-sm text-slate-300 mt-3 leading-relaxed">{proj.shortOverview}</p>

                <div className="mt-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Required Skills
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {proj.requiredSkills.map((sk) => (
                      <span
                        key={sk}
                        className="text-xs px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-indigo-400" />
                    <strong className="text-white">{proj.availablePositions}</strong> /{' '}
                    {proj.totalTeamSize} spots open
                  </span>
                  {proj.deadline && (
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      Due {proj.deadline}
                    </span>
                  )}
                </div>

                {isLeader || isMember ? (
                  <button
                    onClick={() => onNavigate('my-teams')}
                    className="btn-secondary text-xs py-2 px-3.5 text-emerald-300 border-emerald-500/30"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Open Workspace
                  </button>
                ) : myApp ? (
                  <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/20">
                    Applied ({myApp.status})
                  </span>
                ) : proj.availablePositions > 0 && proj.status !== 'Completed' ? (
                  <button
                    onClick={() => openApplyModal(proj)}
                    className="btn-primary text-xs py-2 px-4"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Apply to Join
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Team Full
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Application Modal */}
      {applyingProject && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="text-xs font-semibold text-indigo-400">Project Application</span>
                <h3 className="text-lg font-bold text-white mt-0.5">{applyingProject.title}</h3>
              </div>
              <button
                onClick={() => setApplyingProject(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {feedback && (
              <div
                className={`mb-4 p-3 rounded-xl text-xs border ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {feedback.msg}
              </div>
            )}

            <form onSubmit={handleApplySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Preferred Team Role
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <select
                    value={preferredRole}
                    onChange={(e) => setPreferredRole(e.target.value)}
                    className="input-dark pl-10"
                  >
                    {applyingProject.requiredRoles
                      .filter((r) => r !== 'Team Leader')
                      .map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    <option value="Full-Stack Contributor">Full-Stack Contributor</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Short Introduction
                </label>
                <textarea
                  required
                  rows={2}
                  value={intro}
                  onChange={(e) => setIntro(e.target.value)}
                  placeholder="Introduce yourself, your year, and core strengths..."
                  className="input-dark"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Why are you interested in this project?
                </label>
                <textarea
                  required
                  rows={3}
                  value={motivation}
                  onChange={(e) => setMotivation(e.target.value)}
                  placeholder="Explain how your skills complement this project..."
                  className="input-dark"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Relevant Skills (Click to toggle)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    new Set([
                      ...applyingProject.requiredSkills,
                      ...student.skills.map((s) => s.name),
                    ])
                  ).map((sk) => {
                    const active = selectedSkills.includes(sk);
                    return (
                      <button
                        type="button"
                        key={sk}
                        onClick={() =>
                          setSelectedSkills((prev) =>
                            prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]
                          )
                        }
                        className={`text-xs px-2.5 py-1 rounded-lg border transition ${
                          active
                            ? 'bg-indigo-600/30 border-indigo-500 text-indigo-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {sk}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Previous Experience / Relevant Work
                </label>
                <input
                  type="text"
                  value={prevExp}
                  onChange={(e) => setPrevExp(e.target.value)}
                  placeholder="Hackathons, research labs, internships, or GitHub projects..."
                  className="input-dark"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyingProject(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <Sparkles className="w-4 h-4" />
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
