import React, { useState } from 'react';
import {
  PlusCircle,
  Lock,
  Globe,
  Sparkles,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { StudentProfile } from '../../types';

interface Props {
  student: StudentProfile;
  onCreated: () => void;
}

export const CreateProject: React.FC<Props> = ({ student, onCreated }) => {
  const { createProject } = useTeamSync();

  const [title, setTitle] = useState('');
  const [shortOverview, setShortOverview] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [domain, setDomain] = useState('Healthcare AI');
  const [department, setDepartment] = useState(student.department);
  const [technologiesText, setTechnologiesText] = useState('Python, React, TypeScript, PostgreSQL');
  const [skillsText, setSkillsText] = useState(
    'Python, Machine Learning, React, Backend Development, UI/UX Design'
  );
  const [rolesText, setRolesText] = useState(
    'Team Leader, Frontend Developer, Backend Developer, ML Engineer'
  );
  const [totalTeamSize, setTotalTeamSize] = useState(4);
  const [availablePositions, setAvailablePositions] = useState(3);
  const [deadline, setDeadline] = useState('2027-01-20');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');

  const parseCsv = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (availablePositions >= totalTeamSize) {
      setError('Available positions must be less than total team size (since you are Team Leader).');
      return;
    }

    const res = createProject({
      title,
      shortOverview,
      fullDescription,
      problemStatement,
      domain,
      department,
      technologies: parseCsv(technologiesText),
      requiredSkills: parseCsv(skillsText),
      requiredRoles: parseCsv(rolesText),
      totalTeamSize,
      availablePositions,
      deadline,
      imageUrl: imageUrl.trim() || undefined,
    });

    if (!res.ok) {
      setError(res.error || 'Failed to create project.');
      return;
    }
    onCreated();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Create New Project</h1>
          <p className="text-sm text-slate-400 mt-1">
            You automatically become the <strong className="text-indigo-300">Team Leader</strong>{' '}
            and gain a private workspace, group chat, and AI teammate matcher.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Public Listing Info */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-semibold uppercase tracking-wider">
            <Globe className="w-4 h-4" />
            Public Discovery Card Information (Visible to Campus)
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Project Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., NeuroPulse: Real-Time EEG Seizure Early Warning System"
                className="input-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Domain *</label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="input-dark"
              >
                <option>Healthcare AI</option>
                <option>CleanTech & Sustainability</option>
                <option>Cybersecurity & IoT</option>
                <option>EdTech & Research AI</option>
                <option>FinTech & Blockchain</option>
                <option>Robotics & Autonomous Systems</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Host Department *
              </label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="input-dark"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Short Public Overview (2–3 sentences shown on Explore cards) *
              </label>
              <textarea
                required
                rows={3}
                value={shortOverview}
                onChange={(e) => setShortOverview(e.target.value)}
                placeholder="Summarize the goal and target collaborators without revealing proprietary architecture..."
                className="input-dark"
              />
            </div>
          </div>
        </div>

        {/* Private Specification */}
        <div className="glass-card p-6 space-y-4 border-indigo-500/30">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-indigo-300 text-xs font-semibold uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              Confidential Project Specification (Strictly Private)
            </div>
            <span className="text-[11px] text-slate-400">
              Accessible only to you and accepted team members
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Detailed Problem Statement *
            </label>
            <textarea
              required
              rows={3}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              placeholder="Describe the core technical or clinical bottleneck being solved..."
              className="input-dark"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Full Private Project Description & Architecture *
            </label>
            <textarea
              required
              rows={4}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              placeholder="Detail datasets, methodology, system architecture, and milestones (used by AI Matcher to recommend complementary teammates)..."
              className="input-dark"
            />
          </div>
        </div>

        {/* Skills, Roles & Team Capacity */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            Team Requirements & Skill-Gap Blueprint
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Technologies & Stack (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={technologiesText}
                onChange={(e) => setTechnologiesText(e.target.value)}
                className="input-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Required Skills (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="input-dark"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Required Team Roles (comma-separated) *
              </label>
              <input
                type="text"
                required
                value={rolesText}
                onChange={(e) => setRolesText(e.target.value)}
                className="input-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Total Team Size (including you) *
              </label>
              <input
                type="number"
                min={2}
                max={12}
                required
                value={totalTeamSize}
                onChange={(e) => setTotalTeamSize(Number(e.target.value))}
                className="input-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Available Open Positions *
              </label>
              <input
                type="number"
                min={1}
                max={11}
                required
                value={availablePositions}
                onChange={(e) => setAvailablePositions(Number(e.target.value))}
                className="input-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Application Deadline *
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="input-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Optional Cover Image URL
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="input-dark"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button type="submit" className="btn-primary px-6 py-3">
              <PlusCircle className="w-4 h-4" />
              Publish Project & Launch Workspace
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
