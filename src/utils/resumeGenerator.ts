import { jsPDF } from 'jspdf';

export interface ResumeData {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  course: string;
  academicYear: string;
  registrationNumber: string;
  cgpa: string;
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  summary: string;
  skills: string[];
  qualifications: { degree: string; institution: string; yearRange: string; score?: string }[];
  experience: { title: string; organization: string; duration: string; description: string }[];
  projects: {
    title: string;
    role: string;
    technologies: string[];
    contribution: string;
    completionDate?: string;
    link?: string;
  }[];
  certifications: string[];
  achievements: string[];
}

export type ResumeSectionKey =
  | 'summary'
  | 'education'
  | 'skills'
  | 'projects'
  | 'experience'
  | 'certifications'
  | 'achievements';

export type ResumeTemplate = 'executive' | 'modern-accent' | 'academic-minimal';

export function exportResumeToPDF(
  data: ResumeData,
  enabledSections: Record<ResumeSectionKey, boolean>,
  sectionOrder: ResumeSectionKey[],
  template: ResumeTemplate
) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const accentRGB: [number, number, number] =
    template === 'modern-accent'
      ? [67, 56, 202]
      : template === 'academic-minimal'
      ? [15, 23, 42]
      : [30, 41, 59];

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 44) {
      doc.addPage();
      y = 48;
    }
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(accentRGB[0], accentRGB[1], accentRGB[2]);
  doc.text(data.fullName.toUpperCase(), margin, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const subHeader = `${data.course} | ${data.department} (${data.academicYear}) • Reg: ${data.registrationNumber}`;
  doc.text(subHeader, margin, y);
  y += 14;

  const contacts = [
    data.email,
    data.phone,
    data.githubUrl,
    data.linkedinUrl,
    data.portfolioUrl,
  ]
    .filter(Boolean)
    .join('  |  ');
  const contactLines = doc.splitTextToSize(contacts, maxWidth);
  doc.text(contactLines, margin, y);
  y += contactLines.length * 12 + 4;

  doc.setDrawColor(accentRGB[0], accentRGB[1], accentRGB[2]);
  doc.setLineWidth(template === 'modern-accent' ? 1.5 : 0.8);
  doc.line(margin, y, pageWidth - margin, y);
  y += 16;

  const renderSectionHeader = (title: string) => {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(accentRGB[0], accentRGB[1], accentRGB[2]);
    doc.text(title.toUpperCase(), margin, y);
    y += 4;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 13;
  };

  const renderBodyText = (text: string, bold = false, size = 9.5) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(text, maxWidth);
    ensureSpace(lines.length * (size + 3) + 4);
    doc.text(lines, margin, y);
    y += lines.length * (size + 3) + 3;
  };

  for (const key of sectionOrder) {
    if (!enabledSections[key]) continue;

    if (key === 'summary' && data.summary.trim()) {
      renderSectionHeader('Professional Summary');
      renderBodyText(data.summary);
      y += 4;
    }

    if (key === 'education' && data.qualifications.length > 0) {
      renderSectionHeader('Education & Qualifications');
      for (const q of data.qualifications) {
        ensureSpace(28);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.8);
        doc.setTextColor(15, 23, 42);
        doc.text(q.degree, margin, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(71, 85, 105);
        const rightText = `${q.yearRange}${q.score ? `  |  ${q.score}` : ''}`;
        doc.text(rightText, pageWidth - margin, y, { align: 'right' });
        y += 12;

        doc.text(q.institution, margin, y);
        y += 14;
      }
      if (data.cgpa) {
        renderBodyText(`Current Cumulative GPA (CGPA): ${data.cgpa} / 10.0`, true, 9);
      }
      y += 4;
    }

    if (key === 'skills' && data.skills.length > 0) {
      renderSectionHeader('Technical & Core Skills');
      renderBodyText(data.skills.join('  •  '));
      y += 4;
    }

    if (key === 'projects' && data.projects.length > 0) {
      renderSectionHeader('Completed Projects & Team Contributions');
      for (const proj of data.projects) {
        ensureSpace(44);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(proj.title, margin, y);

        if (proj.completionDate) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.8);
          doc.setTextColor(100, 116, 139);
          doc.text(proj.completionDate, pageWidth - margin, y, { align: 'right' });
        }
        y += 12;

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(accentRGB[0], accentRGB[1], accentRGB[2]);
        const meta = `Role: ${proj.role}${
          proj.technologies.length ? `  |  Stack: ${proj.technologies.join(', ')}` : ''
        }`;
        doc.text(meta, margin, y);
        y += 12;

        if (proj.contribution) {
          renderBodyText(`• ${proj.contribution}`, false, 9.2);
        }
        if (proj.link) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(71, 85, 105);
          doc.text(`Repository / Link: ${proj.link}`, margin, y);
          y += 12;
        }
        y += 3;
      }
    }

    if (key === 'experience' && data.experience.length > 0) {
      renderSectionHeader('Internships & Research Experience');
      for (const exp of data.experience) {
        ensureSpace(36);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.8);
        doc.setTextColor(15, 23, 42);
        doc.text(`${exp.title} — ${exp.organization}`, margin, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.setTextColor(100, 116, 139);
        doc.text(exp.duration, pageWidth - margin, y, { align: 'right' });
        y += 12;

        renderBodyText(`• ${exp.description}`, false, 9.2);
        y += 2;
      }
    }

    if (key === 'certifications' && data.certifications.length > 0) {
      renderSectionHeader('Certifications');
      for (const cert of data.certifications) {
        renderBodyText(`• ${cert}`, false, 9.2);
      }
      y += 4;
    }

    if (key === 'achievements' && data.achievements.length > 0) {
      renderSectionHeader('Honors & Achievements');
      for (const ach of data.achievements) {
        renderBodyText(`• ${ach}`, false, 9.2);
      }
      y += 4;
    }
  }

  const safeFilename = `${data.fullName.replace(/[^a-zA-Z0-9]+/g, '_')}_TeamSync_Resume.pdf`;
  doc.save(safeFilename);
}
