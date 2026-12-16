import React from 'react';
import {
  DEFAULT_SECTION_ORDER,
  ResumeData,
  ResumeSectionKey,
  SECTION_LABELS,
  TemplateId,
} from '../../types/resume';

interface ResumePreviewProps {
  resume: ResumeData;
  previewRef?: React.RefObject<HTMLDivElement | null>;
}

const TEMPLATE_STYLES: Record<
  TemplateId,
  {
    accent: string;
    headerBg: string;
    headerText: string;
    headerSub: string;
    fontClass: string;
    layout: 'single' | 'sidebar-left' | 'header-banner' | 'minimal' | 'technical';
  }
> = {
  modern: {
    accent: '#4f46e5',
    headerBg: '#f8fafc',
    headerText: '#0f172a',
    headerSub: '#475569',
    fontClass: "font-['Plus_Jakarta_Sans',sans-serif]",
    layout: 'single',
  },
  minimalist: {
    accent: '#0f172a',
    headerBg: '#ffffff',
    headerText: '#0f172a',
    headerSub: '#64748b',
    fontClass: "font-['Plus_Jakarta_Sans',sans-serif]",
    layout: 'minimal',
  },
  corporate: {
    accent: '#1e3a8a',
    headerBg: '#1e3a8a',
    headerText: '#ffffff',
    headerSub: '#dbeafe',
    fontClass: "font-['Plus_Jakarta_Sans',sans-serif]",
    layout: 'header-banner',
  },
  ats: {
    accent: '#111827',
    headerBg: '#ffffff',
    headerText: '#111827',
    headerSub: '#374151',
    fontClass: 'font-sans',
    layout: 'single',
  },
  creative: {
    accent: '#6d28d9',
    headerBg: '#f5f3ff',
    headerText: '#1e1b4b',
    headerSub: '#5b21b6',
    fontClass: "font-['Plus_Jakarta_Sans',sans-serif]",
    layout: 'sidebar-left',
  },
  graduate: {
    accent: '#0d9488',
    headerBg: '#f0fdfa',
    headerText: '#134e4a',
    headerSub: '#0f766e',
    fontClass: "font-['Plus_Jakarta_Sans',sans-serif]",
    layout: 'single',
  },
  experienced: {
    accent: '#334155',
    headerBg: '#0f172a',
    headerText: '#ffffff',
    headerSub: '#cbd5e1',
    fontClass: "font-['Plus_Jakarta_Sans',sans-serif]",
    layout: 'header-banner',
  },
  technical: {
    accent: '#0284c7',
    headerBg: '#f0f9ff',
    headerText: '#0c4a6e',
    headerSub: '#0369a1',
    fontClass: "font-['Plus_Jakarta_Sans',sans-serif]",
    layout: 'technical',
  },
};

export const ResumePreview: React.FC<ResumePreviewProps> = ({ resume, previewRef }) => {
  const style = TEMPLATE_STYLES[resume.templateId] || TEMPLATE_STYLES.modern;
  const hiddenSet = new Set(resume.hiddenSections || []);
  const order = (resume.sectionOrder && resume.sectionOrder.length > 0
    ? resume.sectionOrder
    : DEFAULT_SECTION_ORDER
  ).filter((sec) => !hiddenSet.has(sec));

  const p = resume.personalInfo;
  const contactItems = [
    p.email,
    p.phone,
    p.location,
    p.linkedin,
    p.github,
    p.website,
  ].filter((v) => Boolean(v && v.trim()));

  const hasContentForSection = (key: ResumeSectionKey): boolean => {
    switch (key) {
      case 'summary':
        return Boolean(resume.summary?.trim());
      case 'experience':
        return resume.experience.length > 0;
      case 'education':
        return resume.education.length > 0;
      case 'technicalSkills':
        return resume.technicalSkills.length > 0;
      case 'softSkills':
        return resume.softSkills.length > 0;
      case 'projects':
        return resume.projects.length > 0;
      case 'certifications':
        return resume.certifications.length > 0;
      case 'achievements':
        return resume.achievements.length > 0;
      case 'languages':
        return resume.languages.length > 0;
      case 'additional':
        return resume.additional.length > 0;
      default:
        return false;
    }
  };

  const renderSectionHeading = (title: string) => {
    if (style.layout === 'minimal') {
      return (
        <h2
          className="text-[11px] font-bold uppercase tracking-[0.16em] pb-1 mb-2 border-b"
          style={{ color: '#0f172a', borderColor: '#e2e8f0' }}
        >
          {title}
        </h2>
      );
    }
    if (resume.templateId === 'ats') {
      return (
        <h2
          className="text-[12px] font-bold uppercase tracking-wider pb-0.5 mb-2 border-b-2"
          style={{ color: '#111827', borderColor: '#111827' }}
        >
          {title}
        </h2>
      );
    }
    return (
      <h2
        className="text-[12px] font-extrabold uppercase tracking-wider pb-1 mb-2.5 border-b"
        style={{ color: style.accent, borderColor: `${style.accent}35` }}
      >
        {title}
      </h2>
    );
  };

  const renderSectionBody = (key: ResumeSectionKey) => {
    if (!hasContentForSection(key)) return null;

    switch (key) {
      case 'summary':
        return (
          <section key={key} data-pdf-block="true" className="mb-4">
            {renderSectionHeading(SECTION_LABELS.summary)}
            <p className="text-[11.5px] leading-[1.55] text-[#334155] whitespace-pre-line">
              {resume.summary}
            </p>
          </section>
        );

      case 'experience':
        return (
          <section key={key} className="mb-4">
            <div data-pdf-block="true">{renderSectionHeading(SECTION_LABELS.experience)}</div>
            <div className="space-y-3">
              {resume.experience.map((exp) => (
                <div key={exp.id} data-pdf-block="true" className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-[12.5px] font-bold text-[#0f172a]">{exp.role || 'Role'}</span>
                      {exp.company && (
                        <span className="text-[12px] font-semibold text-[#475569]">
                          {' '}
                          — {exp.company}
                        </span>
                      )}
                      {exp.location && (
                        <span className="text-[11px] text-[#64748b]"> ({exp.location})</span>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-[#64748b] shrink-0">
                      {exp.startDate}
                      {exp.current ? ' – Present' : exp.endDate ? ` – ${exp.endDate}` : ''}
                    </span>
                  </div>
                  {exp.highlights.length > 0 && (
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] leading-[1.5] text-[#334155]">
                      {exp.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        );

      case 'projects':
        return (
          <section key={key} className="mb-4">
            <div data-pdf-block="true">{renderSectionHeading(SECTION_LABELS.projects)}</div>
            <div className="space-y-2.5">
              {resume.projects.map((proj) => (
                <div key={proj.id} data-pdf-block="true" className="space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-[12px] font-bold text-[#0f172a]">
                      {proj.name}
                      {proj.link && (
                        <span className="ml-2 text-[10.5px] font-normal text-[#64748b]">
                          ({proj.link})
                        </span>
                      )}
                    </div>
                    {proj.technologies.length > 0 && (
                      <div
                        className={`text-[10.5px] font-semibold shrink-0 ${
                          style.layout === 'technical' ? "font-['JetBrains_Mono',monospace]" : ''
                        }`}
                        style={{ color: style.accent }}
                      >
                        {proj.technologies.join(' • ')}
                      </div>
                    )}
                  </div>
                  {proj.description && (
                    <p className="text-[11px] leading-[1.5] text-[#334155]">{proj.description}</p>
                  )}
                  {proj.impact && (
                    <p className="text-[10.5px] font-medium text-[#1e293b]">
                      <span className="font-bold">Impact:</span> {proj.impact}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );

      case 'education':
        return (
          <section key={key} className="mb-4">
            <div data-pdf-block="true">{renderSectionHeading(SECTION_LABELS.education)}</div>
            <div className="space-y-2">
              {resume.education.map((edu) => (
                <div key={edu.id} data-pdf-block="true">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="text-[12px] font-bold text-[#0f172a]">{edu.degree}</span>
                      {edu.institution && (
                        <span className="text-[11.5px] text-[#475569]"> — {edu.institution}</span>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-[#64748b] shrink-0">
                      {edu.year}
                    </span>
                  </div>
                  {(edu.gpa || edu.details) && (
                    <p className="text-[10.5px] text-[#475569] mt-0.5">
                      {edu.gpa ? `GPA: ${edu.gpa}` : ''}
                      {edu.gpa && edu.details ? ' • ' : ''}
                      {edu.details}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        );

      case 'technicalSkills':
        return (
          <section key={key} data-pdf-block="true" className="mb-4">
            {renderSectionHeading(SECTION_LABELS.technicalSkills)}
            {resume.templateId === 'ats' || style.layout === 'minimal' ? (
              <p className="text-[11px] leading-[1.55] text-[#334155]">
                {resume.technicalSkills.join('  •  ')}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {resume.technicalSkills.map((skill, idx) => (
                  <span
                    key={`${skill}-${idx}`}
                    className={`px-2 py-0.5 rounded text-[10.5px] font-semibold border ${
                      style.layout === 'technical' ? "font-['JetBrains_Mono',monospace]" : ''
                    }`}
                    style={{
                      backgroundColor: `${style.accent}0f`,
                      borderColor: `${style.accent}30`,
                      color: '#0f172a',
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </section>
        );

      case 'softSkills':
        return (
          <section key={key} data-pdf-block="true" className="mb-4">
            {renderSectionHeading(SECTION_LABELS.softSkills)}
            <p className="text-[11px] leading-[1.55] text-[#334155]">
              {resume.softSkills.join('  •  ')}
            </p>
          </section>
        );

      case 'certifications':
        return (
          <section key={key} data-pdf-block="true" className="mb-4">
            {renderSectionHeading(SECTION_LABELS.certifications)}
            <div className="space-y-1">
              {resume.certifications.map((cert) => (
                <div key={cert.id} className="flex items-baseline justify-between text-[11px] text-[#334155]">
                  <span>
                    <strong className="text-[#0f172a]">{cert.name}</strong>
                    {cert.issuer ? ` — ${cert.issuer}` : ''}
                    {cert.credentialId ? ` (ID: ${cert.credentialId})` : ''}
                  </span>
                  <span className="text-[#64748b] shrink-0">{cert.date}</span>
                </div>
              ))}
            </div>
          </section>
        );

      case 'achievements':
        return (
          <section key={key} data-pdf-block="true" className="mb-4">
            {renderSectionHeading(SECTION_LABELS.achievements)}
            <ul className="space-y-1 text-[11px] text-[#334155]">
              {resume.achievements.map((ach) => (
                <li key={ach.id}>
                  <strong className="text-[#0f172a]">{ach.title}</strong>
                  {ach.issuer ? ` (${ach.issuer}` : ''}
                  {ach.date ? `${ach.issuer ? ', ' : ' ('}${ach.date})` : ach.issuer ? ')' : ''}
                  {ach.description ? `: ${ach.description}` : ''}
                </li>
              ))}
            </ul>
          </section>
        );

      case 'languages':
        return (
          <section key={key} data-pdf-block="true" className="mb-4">
            {renderSectionHeading(SECTION_LABELS.languages)}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[#334155]">
              {resume.languages.map((lang) => (
                <span key={lang.id}>
                  <strong className="text-[#0f172a]">{lang.name}</strong> ({lang.proficiency})
                </span>
              ))}
            </div>
          </section>
        );

      case 'additional':
        return (
          <section key={key} data-pdf-block="true" className="mb-4">
            {renderSectionHeading(SECTION_LABELS.additional)}
            <div className="space-y-1 text-[11px] text-[#334155]">
              {resume.additional.map((item) => (
                <p key={item.id}>
                  <strong className="text-[#0f172a]">{item.label}:</strong> {item.details}
                </p>
              ))}
            </div>
          </section>
        );
    }
  };

  // Creative Sidebar-Left Layout
  if (style.layout === 'sidebar-left') {
    const sidebarKeys: ResumeSectionKey[] = ['technicalSkills', 'softSkills', 'languages', 'certifications'];
    const mainKeys = order.filter((k) => !sidebarKeys.includes(k));
    const orderedSidebar = order.filter((k) => sidebarKeys.includes(k));

    return (
      <div
        ref={previewRef}
        className={`w-[794px] min-h-[1123px] bg-white text-[#0f172a] ${style.fontClass} grid grid-cols-12 shadow-sm`}
      >
        <aside
          className="col-span-4 p-7 space-y-5 border-r"
          style={{ backgroundColor: style.headerBg, borderColor: '#e2e8f0' }}
        >
          <div data-pdf-block="true" className="space-y-2 pb-4 border-b border-[#ddd6fe]">
            <h1 className="text-[21px] font-extrabold leading-tight" style={{ color: style.headerText }}>
              {p.fullName || 'Your Full Name'}
            </h1>
            {p.headline && (
              <p className="text-[11.5px] font-semibold leading-snug" style={{ color: style.accent }}>
                {p.headline}
              </p>
            )}
            <div className="pt-2 space-y-1 text-[10.5px] text-[#475569] break-words">
              {contactItems.map((c, i) => (
                <div key={i}>{c}</div>
              ))}
            </div>
          </div>
          {orderedSidebar.map((k) => renderSectionBody(k))}
        </aside>

        <main className="col-span-8 p-8">
          {mainKeys.map((k) => renderSectionBody(k))}
        </main>
      </div>
    );
  }

  // Standard, Header-Banner, Minimal, Technical, ATS, Graduate, Experienced
  const isBanner = style.layout === 'header-banner';
  return (
    <div
      ref={previewRef}
      className={`w-[794px] min-h-[1123px] bg-white text-[#0f172a] ${style.fontClass} shadow-sm`}
    >
      {/* Header */}
      <header
        data-pdf-block="true"
        className={isBanner ? 'px-9 py-7' : 'px-9 pt-8 pb-5 border-b'}
        style={{
          backgroundColor: style.headerBg,
          borderColor: isBanner ? 'transparent' : '#e2e8f0',
        }}
      >
        <h1
          className={`font-extrabold tracking-tight ${
            style.layout === 'minimal' ? 'text-[24px]' : 'text-[26px]'
          }`}
          style={{ color: style.headerText }}
        >
          {p.fullName || 'Your Full Name'}
        </h1>
        {p.headline && (
          <p className="text-[12.5px] font-semibold mt-1" style={{ color: style.headerSub }}>
            {p.headline}
          </p>
        )}
        {contactItems.length > 0 && (
          <div
            className="flex flex-wrap gap-x-3 gap-y-1 mt-2.5 text-[10.5px] font-medium"
            style={{ color: isBanner ? '#e2e8f0' : '#475569' }}
          >
            {contactItems.map((item, idx) => (
              <span key={idx}>
                {idx > 0 ? '•  ' : ''}
                {item}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <div className="px-9 py-6">
        {order.map((key) => renderSectionBody(key))}
      </div>
    </div>
  );
};
