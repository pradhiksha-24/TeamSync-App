import React, { useState } from 'react';
import {
  User,
  Award,
  FileText,
  Download,
  Plus,
  Trash2,
  CheckCircle2,
  Github,
  Linkedin,
  Globe,
  Edit3,
  ArrowUp,
  ArrowDown,
  X,
  Sparkles,
} from 'lucide-react';
import { useTeamSync } from '../../context/TeamSyncContext';
import { StudentProfile, SkillItem } from '../../types';
import {
  ResumeData,
  ResumeSectionKey,
  ResumeTemplate,
  exportResumeToPDF,
} from '../../utils/resumeGenerator';

interface Props {
  student: StudentProfile;
}

export const ProfilePortfolioResume: React.FC<Props> = ({ student }) => {
  const { updateStudentProfile, portfolioProjects, updatePortfolioContribution } = useTeamSync();

  const [form, setForm] = useState<StudentProfile>(student);
  const [savedToast, setSavedToast] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Skill adder
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCat, setNewSkillCat] = useState<SkillItem['category']>('technical');

  // Cert & Achievement adders
  const [newCert, setNewCert] = useState('');
  const [newAch, setNewAch] = useState('');

  // Experience adder
  const [expTitle, setExpTitle] = useState('');
  const [expOrg, setExpOrg] = useState('');
  const [expDur, setExpDur] = useState('');
  const [expDesc, setExpDesc] = useState('');

  // Portfolio contribution inline edit
  const [editingPortId, setEditingPortId] = useState<string | null>(null);
  const [portContrib, setPortContrib] = useState('');
  const [portLink, setPortLink] = useState('');

  // Resume Builder Modal
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [resumeTemplate, setResumeTemplate] = useState<ResumeTemplate>('modern-accent');
  const [sectionOrder, setSectionOrder] = useState<ResumeSectionKey[]>([
    'summary',
    'education',
    'skills',
    'projects',
    'experience',
    'certifications',
    'achievements',
  ]);
  const [enabledSections, setEnabledSections] = useState<Record<ResumeSectionKey, boolean>>({
    summary: true,
    education: true,
    skills: true,
    projects: true,
    experience: true,
    certifications: true,
    achievements: true,
  });

  const myPortfolio = portfolioProjects.filter((p) => p.studentId === student.id);

  const [resumeDraft, setResumeDraft] = useState<ResumeData>({
    fullName: student.fullName,
    email: student.email,
    phone: student.phone,
    department: student.department,
    course: student.course,
    academicYear: student.academicYear,
    registrationNumber: student.registrationNumber,
    cgpa: student.cgpa || '',
    githubUrl: student.githubUrl,
    linkedinUrl: student.linkedinUrl,
    portfolioUrl: student.portfolioUrl,
    summary: student.bio,
    skills: student.skills.map((s) => s.name),
    qualifications: student.qualifications,
    experience: student.experience,
    projects: [
      ...myPortfolio.map((mp) => ({
        title: mp.projectTitle,
        role: mp.individualRole,
        technologies: mp.technologies,
        contribution: mp.individualContribution,
        completionDate: mp.completionDate,
        link: mp.repoOrLiveUrl,
      })),
      ...student.previousProjects.map((pp) => ({
        title: pp.title,
        role: pp.role,
        technologies: pp.technologies,
        contribution: pp.description,
        link: pp.link,
      })),
    ],
    certifications: student.certifications,
    achievements: student.achievements,
  });

  const openResumeBuilder = () => {
    setResumeDraft({
      fullName: form.fullName,
      email: form.email,
      phone: form.phone,
      department: form.department,
      course: form.course,
      academicYear: form.academicYear,
      registrationNumber: form.registrationNumber,
      cgpa: form.cgpa || '',
      githubUrl: form.githubUrl,
      linkedinUrl: form.linkedinUrl,
      portfolioUrl: form.portfolioUrl,
      summary: form.bio,
      skills: form.skills.map((s) => s.name),
      qualifications: form.qualifications,
      experience: form.experience,
      projects: [
        ...myPortfolio.map((mp) => ({
          title: mp.projectTitle,
          role: mp.individualRole,
          technologies: mp.technologies,
          contribution: mp.individualContribution,
          completionDate: mp.completionDate,
          link: mp.repoOrLiveUrl,
        })),
        ...form.previousProjects.map((pp) => ({
          title: pp.title,
          role: pp.role,
          technologies: pp.technologies,
          contribution: pp.description,
          link: pp.link,
        })),
      ],
      certifications: form.certifications,
      achievements: form.achievements,
    });
    setShowResumeModal(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    try {
      const result = await updateStudentProfile(form);
      if (!result.ok) {
        setSaveError(result.error || 'Could not save your profile.');
        return;
      }
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save your profile.');
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= sectionOrder.length) return;
    const copy = [...sectionOrder];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    setSectionOrder(copy);
  };

  return (
    <div className="space-y-6">
      {/* Top Portfolio & Resume Banner */}
      <div className="glass-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 flex items-center justify-center text-2xl font-extrabold text-white shadow-lg">
            {form.fullName.charAt(0)}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{form.fullName}</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              {form.registrationNumber} • {form.course} • {form.department} ({form.academicYear})
            </p>
            <div className="flex items-center gap-3 mt-2 text-xs text-indigo-300">
              {form.githubUrl && (
                <a href={form.githubUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:underline">
                  <Github className="w-3.5 h-3.5" /> GitHub
                </a>
              )}
              {form.linkedinUrl && (
                <a href={form.linkedinUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:underline">
                  <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                </a>
              )}
              {form.portfolioUrl && (
                <a href={form.portfolioUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:underline">
                  <Globe className="w-3.5 h-3.5" /> Portfolio
                </a>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openResumeBuilder}
          className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/25 flex items-center gap-2 transition"
        >
          <FileText className="w-4 h-4" />
          GENERATE RESUME (ATS PDF)
        </button>
      </div>

      {/* Verified Completed Projects Portfolio (Auto-populated on Project Completion) */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-400" />
              Verified TeamSync Project Portfolio ({myPortfolio.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Automatically populated when a Team Leader marks your project as Completed. You can
              customize your personal contribution summary below.
            </p>
          </div>
        </div>

        {myPortfolio.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">
            No completed TeamSync projects yet. Once your team completes a project, it appears here
            automatically.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {myPortfolio.map((item) => (
              <div
                key={item.id}
                className="p-5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded">
                      Completed {item.completionDate}
                    </span>
                    <h3 className="text-base font-bold text-white mt-1.5">{item.projectTitle}</h3>
                    <p className="text-xs text-indigo-300 font-medium">Role: {item.individualRole}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPortId(item.id);
                      setPortContrib(item.individualContribution);
                      setPortLink(item.repoOrLiveUrl);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                    title="Edit personal contribution"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>

                {editingPortId === item.id ? (
                  <div className="space-y-2.5 pt-1">
                    <textarea
                      rows={3}
                      value={portContrib}
                      onChange={(e) => setPortContrib(e.target.value)}
                      className="input-dark text-xs"
                    />
                    <input
                      type="url"
                      value={portLink}
                      onChange={(e) => setPortLink(e.target.value)}
                      placeholder="GitHub or Live Demo URL"
                      className="input-dark text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPortId(null)}
                        className="btn-secondary text-xs py-1"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updatePortfolioContribution(item.id, portContrib, portLink);
                          setEditingPortId(null);
                        }}
                        className="btn-primary text-xs py-1"
                      >
                        Save Contribution
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {item.individualContribution}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.technologies.map((t) => (
                        <span
                          key={t}
                          className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Team: {item.teamMembers.map((tm) => `${tm.name} (${tm.role})`).join(', ')}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Editable Profile Details Form */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        {(!form.registrationNumber || !form.department || !form.course || !form.academicYear) && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            Complete your student details below to finish setting up your account.
          </div>
        )}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-400" />
              Academic & Personal Profile
            </h2>
            {savedToast && (
              <span className="text-xs text-emerald-300 flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Profile Saved
              </span>
            )}
          </div>
          {saveError && <p role="alert" className="text-xs text-rose-300">{saveError}</p>}

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Registration Number *</label>
              <input
                type="text"
                required
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Department *</label>
              <input
                type="text"
                required
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Course / Degree *</label>
              <input
                type="text"
                required
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Academic Year *</label>
              <input
                type="text"
                required
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                placeholder="e.g., 3rd Year"
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">CGPA (Optional)</label>
              <input
                type="text"
                value={form.cgpa || ''}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                placeholder="e.g., 9.15"
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Availability</label>
              <input
                type="text"
                value={form.availability}
                onChange={(e) => setForm({ ...form, availability: e.target.value })}
                className="input-dark text-xs"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Professional Bio / Summary
              </label>
              <textarea
                rows={2}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                className="input-dark text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">GitHub URL</label>
              <input
                type="url"
                value={form.githubUrl}
                onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">LinkedIn URL</label>
              <input
                type="url"
                value={form.linkedinUrl}
                onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Portfolio URL</label>
              <input
                type="url"
                value={form.portfolioUrl}
                onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Preferred Roles (comma-separated)
              </label>
              <input
                type="text"
                value={form.preferredRoles.join(', ')}
                onChange={(e) =>
                  setForm({
                    ...form,
                    preferredRoles: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="input-dark text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Domains & Interests (comma-separated)
              </label>
              <input
                type="text"
                value={form.interests.join(', ')}
                onChange={(e) =>
                  setForm({
                    ...form,
                    interests: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="input-dark text-xs"
              />
            </div>
          </div>
        </div>

        {/* Skills Matrix */}
        <div className="glass-card p-6 space-y-4">
          <h2 className="text-base font-bold text-white">
            Technical, Non-Technical, Languages & Frameworks
          </h2>
          <div className="flex flex-wrap gap-2">
            {form.skills.map((sk) => (
              <span
                key={sk.name}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200"
              >
                <span className="text-[10px] uppercase text-indigo-400 font-bold">
                  {sk.category.replace('_', ' ')}
                </span>
                {sk.name}
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      skills: form.skills.filter((s) => s.name !== sk.name),
                    })
                  }
                  className="text-slate-500 hover:text-rose-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <input
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="Add skill (e.g., PyTorch, Public Speaking)"
              className="input-dark text-xs max-w-xs"
            />
            <select
              value={newSkillCat}
              onChange={(e) => setNewSkillCat(e.target.value as any)}
              className="input-dark text-xs w-44"
            >
              <option value="technical">Technical Skill</option>
              <option value="language">Programming Language</option>
              <option value="framework">Framework / Tool</option>
              <option value="non_technical">Non-Technical Skill</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!newSkillName.trim()) return;
                if (
                  form.skills.some(
                    (s) => s.name.toLowerCase() === newSkillName.trim().toLowerCase()
                  )
                )
                  return;
                setForm({
                  ...form,
                  skills: [
                    ...form.skills,
                    { name: newSkillName.trim(), category: newSkillCat, proficiency: 'Advanced' },
                  ],
                });
                setNewSkillName('');
              }}
              className="btn-secondary text-xs py-2"
            >
              <Plus className="w-3.5 h-3.5" /> Add Skill
            </button>
          </div>
        </div>

        {/* Experience, Certifications & Achievements */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="glass-card p-6 space-y-3">
            <h3 className="text-sm font-bold text-white">Internships & Research Experience</h3>
            {form.experience.map((exp) => (
              <div
                key={exp.id}
                className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs flex justify-between gap-2"
              >
                <div>
                  <div className="font-bold text-white">
                    {exp.title} — {exp.organization}
                  </div>
                  <div className="text-slate-400">{exp.duration}</div>
                  <p className="text-slate-300 mt-1">{exp.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      experience: form.experience.filter((e) => e.id !== exp.id),
                    })
                  }
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Role title"
                className="input-dark text-xs"
              />
              <input
                type="text"
                value={expOrg}
                onChange={(e) => setExpOrg(e.target.value)}
                placeholder="Lab / Company"
                className="input-dark text-xs"
              />
              <input
                type="text"
                value={expDur}
                onChange={(e) => setExpDur(e.target.value)}
                placeholder="Duration (e.g., Summer 2026)"
                className="input-dark text-xs"
              />
              <input
                type="text"
                value={expDesc}
                onChange={(e) => setExpDesc(e.target.value)}
                placeholder="Key outcome"
                className="input-dark text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!expTitle.trim() || !expOrg.trim()) return;
                setForm({
                  ...form,
                  experience: [
                    ...form.experience,
                    {
                      id: `exp-${Date.now()}`,
                      title: expTitle.trim(),
                      organization: expOrg.trim(),
                      type: 'Internship',
                      duration: expDur.trim() || '2026',
                      description: expDesc.trim(),
                    },
                  ],
                });
                setExpTitle('');
                setExpOrg('');
                setExpDur('');
                setExpDesc('');
              }}
              className="btn-secondary text-xs py-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Experience
            </button>
          </div>

          <div className="glass-card p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white mb-2">Certifications</h3>
              <ul className="space-y-1.5 text-xs text-slate-300 mb-2">
                {form.certifications.map((c, idx) => (
                  <li key={idx} className="flex items-center justify-between bg-slate-950/60 px-3 py-1.5 rounded-lg">
                    <span>{c}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          certifications: form.certifications.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCert}
                  onChange={(e) => setNewCert(e.target.value)}
                  placeholder="Add certification..."
                  className="input-dark text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newCert.trim()) return;
                    setForm({ ...form, certifications: [...form.certifications, newCert.trim()] });
                    setNewCert('');
                  }}
                  className="btn-secondary text-xs py-1.5"
                >
                  Add
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white mb-2">Achievements</h3>
              <ul className="space-y-1.5 text-xs text-slate-300 mb-2">
                {form.achievements.map((a, idx) => (
                  <li key={idx} className="flex items-center justify-between bg-slate-950/60 px-3 py-1.5 rounded-lg">
                    <span>{a}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          achievements: form.achievements.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newAch}
                  onChange={(e) => setNewAch(e.target.value)}
                  placeholder="Add hackathon win or honor..."
                  className="input-dark text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newAch.trim()) return;
                    setForm({ ...form, achievements: [...form.achievements, newAch.trim()] });
                    setNewAch('');
                  }}
                  className="btn-secondary text-xs py-1.5"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary px-6 py-3">
            <CheckCircle2 className="w-4 h-4" />
            Save Student Profile & Portfolio
          </button>
        </div>
      </form>

      {/* ATS RESUME BUILDER & LIVE PREVIEW MODAL */}
      {showResumeModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-card w-full max-w-6xl max-h-[92vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <h2 className="text-base font-bold text-white">
                  TeamSync ATS-Friendly Resume Builder
                </h2>
                <span className="text-[11px] text-slate-400">
                  (Edits here customize your PDF without overwriting your student profile)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportResumeToPDF(resumeDraft, enabledSections, sectionOrder, resumeTemplate)
                  }
                  className="btn-primary text-xs py-2"
                >
                  <Download className="w-4 h-4" />
                  Download ATS PDF
                </button>
                <button
                  type="button"
                  onClick={() => setShowResumeModal(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid lg:grid-cols-12 overflow-y-auto flex-1">
              {/* Left Editor & Section Reordering */}
              <div className="lg:col-span-5 p-5 border-b lg:border-b-0 lg:border-r border-slate-800 space-y-5 overflow-y-auto">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    ATS Template Style
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'modern-accent', label: 'Modern Indigo' },
                        { id: 'executive', label: 'Executive Slate' },
                        { id: 'academic-minimal', label: 'Academic CV' },
                      ] as { id: ResumeTemplate; label: string }[]
                    ).map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setResumeTemplate(tpl.id)}
                        className={`py-2 px-2 rounded-lg text-xs font-semibold border transition ${
                          resumeTemplate === tpl.id
                            ? 'bg-indigo-600/25 border-indigo-500 text-indigo-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Section Selection & Ordering
                  </label>
                  <div className="space-y-1.5">
                    {sectionOrder.map((sec, idx) => (
                      <div
                        key={sec}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                      >
                        <label className="flex items-center gap-2 capitalize text-slate-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={enabledSections[sec]}
                            onChange={(e) =>
                              setEnabledSections({
                                ...enabledSections,
                                [sec]: e.target.checked,
                              })
                            }
                          />
                          {sec}
                        </label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveSection(idx, -1)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveSection(idx, 1)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="block text-xs font-semibold text-slate-300">
                    Customize Resume Content
                  </label>
                  <textarea
                    rows={3}
                    value={resumeDraft.summary}
                    onChange={(e) => setResumeDraft({ ...resumeDraft, summary: e.target.value })}
                    placeholder="Professional Summary"
                    className="input-dark text-xs"
                  />
                  <input
                    type="text"
                    value={resumeDraft.skills.join(', ')}
                    onChange={(e) =>
                      setResumeDraft({
                        ...resumeDraft,
                        skills: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Comma-separated skills"
                    className="input-dark text-xs"
                  />
                </div>
              </div>

              {/* Right Live Paper Preview */}
              <div className="lg:col-span-7 p-6 bg-slate-950/90 overflow-y-auto">
                <div className="bg-white text-slate-900 rounded-xl shadow-2xl p-8 max-w-2xl mx-auto font-sans text-xs space-y-4">
                  <div
                    className={`border-b-2 pb-3 ${
                      resumeTemplate === 'modern-accent'
                        ? 'border-indigo-700'
                        : 'border-slate-800'
                    }`}
                  >
                    <h1
                      className={`text-xl font-extrabold uppercase tracking-tight ${
                        resumeTemplate === 'modern-accent'
                          ? 'text-indigo-800'
                          : 'text-slate-900'
                      }`}
                    >
                      {resumeDraft.fullName}
                    </h1>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {resumeDraft.course} | {resumeDraft.department} ({resumeDraft.academicYear}) •
                      Reg: {resumeDraft.registrationNumber}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {[
                        resumeDraft.email,
                        resumeDraft.phone,
                        resumeDraft.githubUrl,
                        resumeDraft.linkedinUrl,
                      ]
                        .filter(Boolean)
                        .join('  |  ')}
                    </p>
                  </div>

                  {sectionOrder.map((sec) => {
                    if (!enabledSections[sec]) return null;
                    if (sec === 'summary' && resumeDraft.summary) {
                      return (
                        <div key={sec}>
                          <h2 className="font-bold uppercase text-[11px] tracking-wider text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5">
                            Professional Summary
                          </h2>
                          <p className="text-[11px] text-slate-700 leading-relaxed">
                            {resumeDraft.summary}
                          </p>
                        </div>
                      );
                    }
                    if (sec === 'education' && resumeDraft.qualifications.length > 0) {
                      return (
                        <div key={sec}>
                          <h2 className="font-bold uppercase text-[11px] tracking-wider text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5">
                            Education & Qualifications
                          </h2>
                          {resumeDraft.qualifications.map((q, index) => (
                            <div key={`${q.degree}-${q.yearRange}-${index}`} className="flex justify-between text-[11px] mb-1">
                              <div>
                                <strong>{q.degree}</strong> — {q.institution}
                              </div>
                              <div className="text-slate-600">
                                {q.yearRange} {q.score ? `(${q.score})` : ''}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    if (sec === 'skills' && resumeDraft.skills.length > 0) {
                      return (
                        <div key={sec}>
                          <h2 className="font-bold uppercase text-[11px] tracking-wider text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5">
                            Technical & Core Skills
                          </h2>
                          <p className="text-[11px] text-slate-700">
                            {resumeDraft.skills.join('  •  ')}
                          </p>
                        </div>
                      );
                    }
                    if (sec === 'projects' && resumeDraft.projects.length > 0) {
                      return (
                        <div key={sec}>
                          <h2 className="font-bold uppercase text-[11px] tracking-wider text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5">
                            Completed Projects & Contributions
                          </h2>
                          <div className="space-y-2">
                            {resumeDraft.projects.map((p, i) => (
                              <div key={i} className="text-[11px]">
                                <div className="flex justify-between font-bold text-slate-900">
                                  <span>{p.title}</span>
                                  <span className="font-normal text-slate-500">
                                    {p.completionDate}
                                  </span>
                                </div>
                                <div className="italic text-indigo-700 text-[10.5px]">
                                  Role: {p.role} | Stack: {p.technologies.join(', ')}
                                </div>
                                <p className="text-slate-700 mt-0.5">• {p.contribution}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    if (sec === 'experience' && resumeDraft.experience.length > 0) {
                      return (
                        <div key={sec}>
                          <h2 className="font-bold uppercase text-[11px] tracking-wider text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5">
                            Internships & Research Experience
                          </h2>
                          {resumeDraft.experience.map((e, index) => (
                            <div key={`${e.title}-${e.duration}-${index}`} className="text-[11px] mb-1.5">
                              <div className="flex justify-between font-bold">
                                <span>
                                  {e.title} — {e.organization}
                                </span>
                                <span className="font-normal text-slate-500">{e.duration}</span>
                              </div>
                              <p className="text-slate-700">• {e.description}</p>
                            </div>
                          ))}
                        </div>
                      );
                    }
                    if (sec === 'certifications' && resumeDraft.certifications.length > 0) {
                      return (
                        <div key={sec}>
                          <h2 className="font-bold uppercase text-[11px] tracking-wider text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5">
                            Certifications
                          </h2>
                          <ul className="list-disc pl-4 text-[11px] text-slate-700">
                            {resumeDraft.certifications.map((c, idx) => (
                              <li key={idx}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    }
                    if (sec === 'achievements' && resumeDraft.achievements.length > 0) {
                      return (
                        <div key={sec}>
                          <h2 className="font-bold uppercase text-[11px] tracking-wider text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5">
                            Achievements
                          </h2>
                          <ul className="list-disc pl-4 text-[11px] text-slate-700">
                            {resumeDraft.achievements.map((a, idx) => (
                              <li key={idx}>{a}</li>
                            ))}
                          </ul>
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
