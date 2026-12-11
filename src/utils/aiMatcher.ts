import {
  ProjectPublic,
  ProjectPrivateDetails,
  StudentProfile,
  AIStudentRecommendation,
  AIProjectRecommendation,
} from '../types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const KEYWORD_DICTIONARY: { keyword: string; skill: string; role?: string }[] = [
  { keyword: 'python', skill: 'Python', role: 'Backend Developer' },
  { keyword: 'react', skill: 'React', role: 'Frontend Developer' },
  { keyword: 'typescript', skill: 'TypeScript', role: 'Frontend Developer' },
  { keyword: 'frontend', skill: 'React', role: 'Frontend Developer' },
  { keyword: 'ui', skill: 'UI/UX Design', role: 'UI/UX Designer' },
  { keyword: 'ux', skill: 'UI/UX Design', role: 'UI/UX Designer' },
  { keyword: 'figma', skill: 'Figma', role: 'UI/UX Designer' },
  { keyword: 'backend', skill: 'Backend Development', role: 'Backend Developer' },
  { keyword: 'fastapi', skill: 'FastAPI', role: 'Backend Developer' },
  { keyword: 'node', skill: 'Node.js', role: 'Backend Developer' },
  { keyword: 'postgres', skill: 'PostgreSQL', role: 'Backend Developer' },
  { keyword: 'machine learning', skill: 'Machine Learning', role: 'ML Engineer' },
  { keyword: 'ai', skill: 'Machine Learning', role: 'ML Engineer' },
  { keyword: 'pytorch', skill: 'PyTorch', role: 'ML Engineer' },
  { keyword: 'data', skill: 'Data Analysis', role: 'Data Analyst' },
  { keyword: 'biomarker', skill: 'Healthcare Knowledge', role: 'Domain Specialist' },
  { keyword: 'clinical', skill: 'Healthcare Knowledge', role: 'Domain Specialist' },
  { keyword: 'health', skill: 'Healthcare Knowledge', role: 'Domain Specialist' },
  { keyword: 'medical', skill: 'Healthcare Knowledge', role: 'Domain Specialist' },
  { keyword: 'iot', skill: 'IoT & Embedded', role: 'IoT Engineer' },
  { keyword: 'embedded', skill: 'IoT & Embedded', role: 'IoT Engineer' },
  { keyword: 'firmware', skill: 'C++', role: 'IoT Engineer' },
  { keyword: 'security', skill: 'Cybersecurity', role: 'Security Engineer' },
  { keyword: 'cryptographic', skill: 'Cybersecurity', role: 'Security Engineer' },
  { keyword: 'visualization', skill: 'Data Visualization', role: 'Frontend Developer' },
];

export function extractProjectRequirements(
  project: ProjectPublic,
  privateDetails?: ProjectPrivateDetails
): { extractedSkills: string[]; extractedRoles: string[] } {
  const combinedText = `${project.title} ${project.shortOverview} ${project.domain} ${
    privateDetails?.fullDescription || ''
  } ${privateDetails?.problemStatement || ''}`.toLowerCase();

  const skillSet = new Set<string>(project.requiredSkills.map((s) => s.trim()));
  const roleSet = new Set<string>(project.requiredRoles.map((r) => r.trim()));

  for (const entry of KEYWORD_DICTIONARY) {
    if (combinedText.includes(entry.keyword)) {
      skillSet.add(entry.skill);
      if (entry.role) roleSet.add(entry.role);
    }
  }

  return {
    extractedSkills: Array.from(skillSet),
    extractedRoles: Array.from(roleSet),
  };
}

export async function getRecommendedStudentsForProject(
  project: ProjectPublic,
  privateDetails: ProjectPrivateDetails | undefined,
  allStudents: StudentProfile[],
  existingMemberIds: string[]
): Promise<{ recommendations: AIStudentRecommendation[]; engine: 'gemini-server' | 'local-engine' }> {
  const candidates = allStudents.filter(
    (s) => s.id !== project.leaderId && !existingMemberIds.includes(s.id)
  );

  // Determine skills already covered by current accepted team members
  const currentMembers = allStudents.filter((s) => existingMemberIds.includes(s.id));
  const coveredSkills = new Set<string>();
  currentMembers.forEach((m) =>
    m.skills.forEach((sk) => coveredSkills.add(sk.name.toLowerCase()))
  );

  const { extractedSkills, extractedRoles } = extractProjectRequirements(project, privateDetails);
  const missingSkills = extractedSkills.filter((sk) => !coveredSkills.has(sk.toLowerCase()));

  // Attempt secure server-side Gemini Edge Function if Supabase is configured
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('ai-match', {
        body: {
          project: {
            ...project,
            full_description: privateDetails?.fullDescription,
            problem_statement: privateDetails?.problemStatement,
          },
          candidates: candidates.map((c) => ({
            id: c.id,
            name: c.fullName,
            department: c.department,
            year: c.academicYear,
            skills: c.skills.map((s) => s.name),
            interests: c.interests,
            preferredRoles: c.preferredRoles,
            experienceCount: c.experience.length,
            projectsCount: c.previousProjects.length,
          })),
        },
      });

      if (!error && data && !data.fallback && Array.isArray(data.recommendations)) {
        const mapped: AIStudentRecommendation[] = data.recommendations
          .map((rec: any) => {
            const stu = candidates.find((c) => c.id === rec.studentId);
            if (!stu) return null;
            return {
              student: stu,
              compatibility: Math.min(99, Math.max(40, Number(rec.compatibility) || 75)),
              matchedSkills: rec.matchedSkills || [],
              complementarySkills: rec.complementarySkills || [],
              explanation:
                rec.explanation ||
                'Strong complementary skill alignment for open team positions.',
            };
          })
          .filter(Boolean) as AIStudentRecommendation[];

        if (mapped.length > 0) {
          return {
            recommendations: mapped.sort((a, b) => b.compatibility - a.compatibility),
            engine: 'gemini-server',
          };
        }
      }
    } catch {
      // Fall back seamlessly to local intelligent matcher
    }
  }

  // Local deterministic complementary-skill matching engine
  const scored: AIStudentRecommendation[] = candidates.map((stu) => {
    const stuSkillNames = stu.skills.map((s) => s.name);
    const stuSkillLower = new Set(stuSkillNames.map((s) => s.toLowerCase()));

    const matchedSkills = extractedSkills.filter((req) => stuSkillLower.has(req.toLowerCase()));
    const complementarySkills = missingSkills.filter((miss) =>
      stuSkillLower.has(miss.toLowerCase())
    );

    const roleOverlap = stu.preferredRoles.filter((r) =>
      extractedRoles.some((er) => er.toLowerCase() === r.toLowerCase())
    );

    const interestMatch = stu.interests.some(
      (i) =>
        project.domain.toLowerCase().includes(i.toLowerCase()) ||
        i.toLowerCase().includes(project.domain.toLowerCase().split(' ')[0])
    );

    // Weighted scoring prioritizing complementary gap-filling skills over redundant skills
    const baseScore =
      (matchedSkills.length / Math.max(1, extractedSkills.length)) * 42 +
      (complementarySkills.length / Math.max(1, missingSkills.length)) * 34 +
      (roleOverlap.length > 0 ? 12 : 4) +
      (interestMatch ? 8 : 0) +
      Math.min(8, (stu.experience.length + stu.previousProjects.length) * 3);

    const compatibility = Math.min(98, Math.max(45, Math.round(baseScore)));

    const reasons: string[] = [];
    if (complementarySkills.length > 0) {
      reasons.push(`Fills missing team skill gaps in ${complementarySkills.slice(0, 3).join(', ')}`);
    } else if (matchedSkills.length > 0) {
      reasons.push(`Brings strong ${matchedSkills.slice(0, 3).join(', ')} capabilities`);
    }
    if (roleOverlap.length > 0) {
      reasons.push(`targets ${roleOverlap[0]} role`);
    }
    if (interestMatch) {
      reasons.push(`aligned with ${project.domain}`);
    }
    if (stu.experience.length > 0) {
      reasons.push(`backed by ${stu.experience[0].title} experience`);
    }

    return {
      student: stu,
      compatibility,
      matchedSkills,
      complementarySkills,
      explanation:
        reasons.length > 0
          ? `${reasons.join('; ')}.`
          : `Cross-disciplinary ${stu.department} collaborator adding diverse perspective.`,
    };
  });

  return {
    recommendations: scored.sort((a, b) => b.compatibility - a.compatibility),
    engine: 'local-engine',
  };
}

export function getRecommendedProjectsForStudent(
  student: StudentProfile,
  projects: ProjectPublic[],
  appliedProjectIds: string[]
): AIProjectRecommendation[] {
  const stuSkills = new Set(student.skills.map((s) => s.name.toLowerCase()));

  return projects
    .filter(
      (p) =>
        p.leaderId !== student.id &&
        p.status !== 'Completed' &&
        p.availablePositions > 0 &&
        !appliedProjectIds.includes(p.id)
    )
    .map((proj) => {
      const matchedSkills = proj.requiredSkills.filter((req) =>
        stuSkills.has(req.toLowerCase())
      );
      const roleMatch = proj.requiredRoles.some((r) =>
        student.preferredRoles.some((pr) => pr.toLowerCase() === r.toLowerCase())
      );
      const domainMatch = student.interests.some((int) =>
        proj.domain.toLowerCase().includes(int.toLowerCase().split(' ')[0])
      );

      const raw =
        (matchedSkills.length / Math.max(1, proj.requiredSkills.length)) * 60 +
        (roleMatch ? 20 : 5) +
        (domainMatch ? 18 : 5);
      const compatibility = Math.min(97, Math.max(48, Math.round(raw)));

      const explanation =
        matchedSkills.length > 0
          ? `Matches your ${matchedSkills.slice(0, 3).join(', ')} skills${
              roleMatch ? ` with an open ${student.preferredRoles[0] || 'team'} role` : ''
            }.`
          : `Strong interdisciplinary fit in ${proj.domain} (${proj.availablePositions} open spots).`;

      return {
        project: proj,
        compatibility,
        matchedSkills,
        explanation,
      };
    })
    .sort((a, b) => b.compatibility - a.compatibility);
}
