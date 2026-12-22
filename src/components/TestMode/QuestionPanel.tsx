import React, { useState, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { Question, ProgrammingLanguage, SolutionApproach } from '../../types';
import {
  Flag, ChevronRight, ChevronDown, FileText, Lightbulb,
  Copy, Check, Zap, TrendingUp, Star, BookOpen, Clock, Database
} from 'lucide-react';

interface QuestionPanelProps {
  question: Question;
  questionNumber: number;
}

// ──────────────────────────────────────────
// Approach badge configuration
// ──────────────────────────────────────────
const APPROACH_META: Record<string, {
  icon: React.ReactNode;
  label: string;
  color: string;
  bg: string;
  border: string;
  headerBg: string;
  badge: string;
}> = {
  'Brute Force': {
    icon: <Zap size={13} />,
    label: 'Brute Force',
    color: '#92400e',
    bg: '#fffbeb',
    border: '#fde68a',
    headerBg: '#fef3c7',
    badge: '#b45309'
  },
  Better: {
    icon: <TrendingUp size={13} />,
    label: 'Better',
    color: '#075985',
    bg: '#f0f9ff',
    border: '#bae6fd',
    headerBg: '#e0f2fe',
    badge: '#0369a1'
  },
  Optimal: {
    icon: <Star size={13} />,
    label: 'Optimal',
    color: '#064e3b',
    bg: '#f0fdf4',
    border: '#bbf7d0',
    headerBg: '#dcfce7',
    badge: '#065f46'
  }
};

function getApproachMeta(name: string) {
  return APPROACH_META[name] || {
    icon: <BookOpen size={13} />,
    label: name,
    color: '#4c1d95',
    bg: '#faf5ff',
    border: '#d8b4fe',
    headerBg: '#ede9fe',
    badge: '#6d28d9'
  };
}

// ──────────────────────────────────────────
// Helper: compute editor height from code
// ──────────────────────────────────────────
function getEditorHeight(code: string): number {
  const lineCount = (code || '').split('\n').length;
  // 19px per line + 24px padding, min 120, max 800
  return Math.min(Math.max(lineCount * 19 + 24, 120), 800);
}

// ──────────────────────────────────────────
// Approach card (expandable with full code)
// ──────────────────────────────────────────
interface ApproachCardProps {
  approach: SolutionApproach;
  index: number;
  total: number;
  defaultOpen?: boolean;
  onLoadToEditor?: (code: string, language: ProgrammingLanguage) => void;
}

export const ApproachCard: React.FC<ApproachCardProps> = ({ approach, index, total, defaultOpen = false, onLoadToEditor }) => {
  const [open, setOpen] = useState(defaultOpen);
  const [lang, setLang] = useState<ProgrammingLanguage>('python');
  const [copied, setCopied] = useState(false);

  const meta = getApproachMeta(approach.name);

  const codeForLang =
    approach.code[lang] ||
    approach.code.python ||
    approach.code.java ||
    approach.code.cpp ||
    approach.code.javascript ||
    '// Solution code coming soon';

  const availableLangs = (['python', 'java', 'cpp', 'javascript'] as const).filter(l => !!approach.code[l]);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(codeForLang);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [codeForLang]);

  const editorHeight = getEditorHeight(codeForLang);

  return (
    <div style={{
      border: `1.5px solid ${open ? meta.border : '#e2e8f0'}`,
      borderRadius: 10,
      overflow: 'hidden',
      background: open ? meta.bg : '#fafafa',
      transition: 'all 0.2s ease',
      boxShadow: open ? `0 2px 12px ${meta.border}60` : '0 1px 3px rgba(0,0,0,0.06)'
    }}>
      {/* ── Card Header ── */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 16px',
          background: open ? meta.headerBg : 'transparent',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
          borderBottom: open ? `1px solid ${meta.border}` : 'none',
          transition: 'background 0.2s ease'
        }}
      >
        {/* Approach number circle */}
        <div style={{
          width: 26,
          height: 26,
          borderRadius: '50%',
          background: open ? meta.badge : '#94a3b8',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 11,
          fontWeight: 800,
          flexShrink: 0
        }}>
          {index + 1}
        </div>

        {/* Approach badge pill */}
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '3px 10px',
          borderRadius: 20,
          background: open ? '#fff' : '#f1f5f9',
          border: `1px solid ${open ? meta.border : '#e2e8f0'}`,
          color: open ? meta.badge : '#475569',
          fontSize: 11.5,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: 0.4
        }}>
          {meta.icon}
          {approach.name}
        </span>

        {/* Full approach title */}
        <span style={{
          fontSize: 13.5,
          fontWeight: 600,
          color: open ? meta.color : '#334155',
          flex: 1
        }}>
          {approach.name === 'Brute Force'
            ? 'Naive / Brute Force Solution'
            : approach.name === 'Better'
            ? 'Optimised Intermediate Approach'
            : approach.name === 'Optimal'
            ? 'Optimal Algorithmic Solution'
            : approach.name}
        </span>

        {/* Complexity quick-view (when closed) */}
        {!open && (
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <span style={{ fontSize: 11, color: '#64748b', background: '#f1f5f9', padding: '2px 7px', borderRadius: 4, fontFamily: 'monospace', fontWeight: 600 }}>
              ⏱ {approach.timeComplexity}
            </span>
            <span style={{ fontSize: 11, color: '#64748b', background: '#f1f5f9', padding: '2px 7px', borderRadius: 4, fontFamily: 'monospace', fontWeight: 600 }}>
              💾 {approach.spaceComplexity}
            </span>
          </div>
        )}

        {/* Expand / Collapse icon */}
        <div style={{ flexShrink: 0, color: '#94a3b8', marginLeft: 4 }}>
          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </div>
      </button>

      {/* ── Card Body ── */}
      {open && (
        <div style={{ padding: '16px 16px 20px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Complexity cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{
              background: '#fff',
              border: `1px solid ${meta.border}`,
              borderRadius: 8,
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}>
              <Clock size={14} color={meta.badge} />
              <div>
                <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: 1 }}>Time Complexity</div>
                <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0284c7', fontSize: 14 }}>{approach.timeComplexity}</div>
              </div>
            </div>
            <div style={{
              background: '#fff',
              border: `1px solid ${meta.border}`,
              borderRadius: 8,
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}>
              <Database size={14} color={meta.badge} />
              <div>
                <div style={{ fontSize: 10, color: '#64748b', textTransform: 'uppercase', fontWeight: 700, marginBottom: 1 }}>Space Complexity</div>
                <div style={{ fontFamily: 'monospace', fontWeight: 800, color: '#059669', fontSize: 14 }}>{approach.spaceComplexity}</div>
              </div>
            </div>
          </div>

          {/* Intuition / Explanation */}
          {approach.explanation && (
            <div style={{
              background: '#fff',
              border: `1px solid ${meta.border}`,
              borderRadius: 8,
              padding: '12px 14px'
            }}>
              <div style={{
                fontSize: 12,
                fontWeight: 700,
                color: meta.badge,
                textTransform: 'uppercase',
                letterSpacing: 0.4,
                marginBottom: 8,
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}>
                <Lightbulb size={13} />
                Intuition &amp; Algorithm
              </div>
              <div style={{ fontSize: 13.5, lineHeight: 1.8, color: '#1e293b', whiteSpace: 'pre-line' }}>
                {approach.explanation}
              </div>
            </div>
          )}

          {/* Code Block */}
          <div style={{
            border: `1px solid ${meta.border}`,
            borderRadius: 8,
            overflow: 'hidden'
          }}>
            {/* Code toolbar */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: meta.headerBg,
              padding: '6px 10px',
              borderBottom: `1px solid ${meta.border}`
            }}>
              {/* Language selector tabs */}
              <div style={{ display: 'flex', gap: 3 }}>
                {availableLangs.map(l => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    style={{
                      background: lang === l ? '#fff' : 'transparent',
                      color: lang === l ? meta.color : '#64748b',
                      border: 'none',
                      fontWeight: lang === l ? 700 : 500,
                      padding: '4px 10px',
                      borderRadius: 5,
                      fontSize: 12,
                      cursor: 'pointer',
                      boxShadow: lang === l ? `0 1px 4px ${meta.border}` : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {l === 'python' ? 'Python' : l === 'java' ? 'Java' : l === 'cpp' ? 'C++' : 'JavaScript'}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {onLoadToEditor && (
                  <button
                    onClick={() => onLoadToEditor(codeForLang, lang)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 10px',
                      borderRadius: 5,
                      border: `1px solid ${meta.border}`,
                      background: meta.badge,
                      color: '#fff',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Load in Editor
                  </button>
                )}

                {/* Copy button */}
                <button
                  onClick={handleCopy}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '4px 10px',
                    borderRadius: 5,
                    border: `1px solid ${meta.border}`,
                    background: '#fff',
                    color: copied ? '#10b981' : meta.color,
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>
              </div>
            </div>

            {/* Full-height Monaco editor — auto-sized to code length */}
            <div style={{ height: editorHeight, background: '#fff' }}>
              <Editor
                height="100%"
                language={lang === 'cpp' ? 'cpp' : lang}
                value={codeForLang}
                theme="vs"
                options={{
                  readOnly: true,
                  domReadOnly: true,
                  minimap: { enabled: false },
                  fontSize: 13,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  wordWrap: 'off',
                  tabSize: 4,
                  folding: false,
                  renderLineHighlight: 'none',
                  scrollbar: {
                    verticalScrollbarSize: 6,
                    horizontalScrollbarSize: 6,
                    vertical: 'auto',
                    horizontal: 'auto'
                  },
                  overviewRulerLanes: 0,
                  hideCursorInOverviewRuler: true
                }}
              />
            </div>
          </div>

          {/* Navigation hint for multi-approach */}
          {total > 1 && (
            <div style={{
              fontSize: 11.5,
              color: '#94a3b8',
              textAlign: 'center',
              paddingTop: 4
            }}>
              Approach {index + 1} of {total} · Scroll down to see more approaches
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ──────────────────────────────────────────
// Main QuestionPanel component
// ──────────────────────────────────────────
export const QuestionPanel: React.FC<QuestionPanelProps> = ({ question, questionNumber }) => {
  const [activeMainTab, setActiveMainTab] = useState<'question' | 'solution'>('question');
  const [isFlagged, setIsFlagged] = useState<boolean>(false);
  const [openSections, setOpenSections] = useState<Set<string>>(new Set());

  // Build approaches list — prefer solutionApproaches, fall back to legacy solutions field
  const approaches: SolutionApproach[] = question.solutionApproaches?.length
    ? question.solutionApproaches
    : [
        {
          name: question.solutionMethodName || 'Optimal',
          timeComplexity: question.timeComplexity || 'O(N)',
          spaceComplexity: question.spaceComplexity || 'O(1)',
          explanation: question.editorial || 'No editorial explanation recorded.',
          code: question.solutions || {}
        }
      ];

  const toggleSection = (sectionKey: string) => {
    setOpenSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionKey)) {
        next.delete(sectionKey);
      } else {
        next.add(sectionKey);
      }
      return next;
    });
  };

  return (
    <div className="problem-panel">
      {/* ── Top Tab Bar ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--border-divider)',
        paddingBottom: 6,
        marginBottom: 16
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className={`console-tab-item ${activeMainTab === 'question' ? 'active' : ''}`}
            onClick={() => setActiveMainTab('question')}
            style={{ fontSize: 13, padding: '6px 14px' }}
          >
            <FileText size={14} style={{ display: 'inline', marginRight: 5 }} />
            Question
          </button>

          <button
            className={`console-tab-item ${activeMainTab === 'solution' ? 'active' : ''}`}
            onClick={() => setActiveMainTab('solution')}
            style={{ fontSize: 13, padding: '6px 14px' }}
          >
            <Lightbulb size={14} style={{ display: 'inline', marginRight: 5, color: '#f59e0b' }} />
            Solution
            {/* Badge showing approach count */}
            <span style={{
              marginLeft: 6,
              background: '#f59e0b',
              color: '#fff',
              borderRadius: 10,
              fontSize: 10,
              fontWeight: 800,
              padding: '1px 6px'
            }}>
              {approaches.length}
            </span>
          </button>
        </div>

        <button
          className={`flag-question-btn ${isFlagged ? 'flagged' : ''}`}
          onClick={() => setIsFlagged(!isFlagged)}
          title={isFlagged ? 'Remove flag' : 'Flag this question'}
        >
          <Flag size={13} fill={isFlagged ? '#ef4444' : 'none'} color={isFlagged ? '#ef4444' : '#64748b'} />
          <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
        </button>
      </div>

      {/* ─────────── VIEW 1: QUESTION TAB ─────────── */}
      {activeMainTab === 'question' && (
        <>
          {/* Breadcrumb */}
          <div className="wingspan-breadcrumb-bar" style={{ borderBottom: 'none', marginBottom: 6, paddingBottom: 0 }}>
            <div>
              <span style={{ color: '#475569' }}>Coding Hands-on</span>
              <span style={{ margin: '0 8px', color: '#94a3b8' }}>&gt;</span>
              <span style={{ color: '#0f172a', fontWeight: 700 }}>Question {questionNumber}</span>
            </div>
          </div>

          {/* Problem Title */}
          <div className="problem-header" style={{ marginBottom: 12 }}>
            <div className="problem-title-row">
              <div className="problem-title-text" style={{ fontSize: 20 }}>
                {question.title}
              </div>
            </div>
          </div>

          {/* Problem Statement */}
          <div>
            <div className="problem-section-title">Problem Statement</div>
            <div className="problem-description-content">
              {question.description}
            </div>
          </div>

          {/* Input Format */}
          <div>
            <div className="problem-section-title">Input Format</div>
            <div className="problem-description-content" style={{ fontSize: 13.5 }}>
              {question.inputFormat}
            </div>
          </div>

          {/* Output Format */}
          <div>
            <div className="problem-section-title">Output Format</div>
            <div className="problem-description-content" style={{ fontSize: 13.5 }}>
              {question.outputFormat}
            </div>
          </div>

          {/* Constraints */}
          <div>
            <div className="problem-section-title">Constraints</div>
            <ul className="problem-constraints-list">
              {question.constraints.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

          {/* 3 Sample Cases */}
          <div style={{ marginTop: 24 }}>
            <div className="problem-section-title" style={{ fontSize: 14, borderBottom: '1px solid var(--border-light)', paddingBottom: 6 }}>
              Sample Test Cases (3 Cases)
            </div>

            {question.sampleCases.map((sc, idx) => (
              <div key={sc.id || idx} className="sample-case-block">
                <div className="sample-case-heading">Case {idx + 1}</div>

                <div className="sample-field-group">
                  <div className="sample-field-label">Input:</div>
                  <div className="wingspan-gray-box">{sc.input}</div>
                </div>

                <div className="sample-field-group">
                  <div className="sample-field-label">Output:</div>
                  <div className="wingspan-gray-box">{sc.expectedOutput}</div>
                </div>

                {sc.explanation && (
                  <div className="sample-field-group">
                    <div className="sample-field-label">Explanation:</div>
                    <div className="wingspan-gray-box explanation">{sc.explanation}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Collapsible Hint Accordions */}
          <div className="neetcode-accordions-group">
            {/* Topics */}
            <div className="neetcode-accordion-row">
              <div className="neetcode-accordion-header" onClick={() => toggleSection('topics')}>
                <ChevronRight size={15} className={`neetcode-accordion-chevron ${openSections.has('topics') ? 'expanded' : ''}`} />
                <span>Topics (Data Structures &amp; Algorithms)</span>
              </div>
              {openSections.has('topics') && (
                <div className="neetcode-accordion-body">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {question.tags.map(t => (
                      <span key={t} style={{ background: '#e2e8f0', color: '#0f172a', padding: '3px 10px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Role & Points */}
            <div className="neetcode-accordion-row">
              <div className="neetcode-accordion-header" onClick={() => toggleSection('role_points')}>
                <ChevronRight size={15} className={`neetcode-accordion-chevron ${openSections.has('role_points') ? 'expanded' : ''}`} />
                <span>Role Target, Points &amp; Difficulty Level</span>
              </div>
              {openSections.has('role_points') && (
                <div className="neetcode-accordion-body">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div>
                      <span style={{ fontWeight: 600 }}>Target Role: </span>
                      <span style={{ color: '#0284c7', fontWeight: 700 }}>
                        {question.role === 'SP' ? 'Specialist Programmer (SP / Power Programmer)' : 'Digital Specialist Programmer (DSP)'}
                      </span>
                    </div>
                    <div>
                      <span style={{ fontWeight: 600 }}>Score Points: </span>
                      <span style={{ color: '#059669', fontWeight: 700 }}>{question.score} Points</span>
                    </div>
                    <div>
                      <span style={{ fontWeight: 600 }}>Difficulty: </span>
                      <span style={{ fontWeight: 600 }}>{question.difficulty}</span>
                    </div>
                    <div>
                      <span style={{ fontWeight: 600 }}>Hardware Limits: </span>
                      <span>Time: {question.timeLimitSec}s • Memory: {question.memoryLimitMb} MB</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Complexity */}
            <div className="neetcode-accordion-row">
              <div className="neetcode-accordion-header" onClick={() => toggleSection('complexity')}>
                <ChevronRight size={15} className={`neetcode-accordion-chevron ${openSections.has('complexity') ? 'expanded' : ''}`} />
                <span>Recommended Time &amp; Space Complexity</span>
              </div>
              {openSections.has('complexity') && (
                <div className="neetcode-accordion-body">
                  <div style={{ display: 'flex', gap: 24 }}>
                    <div>
                      <span style={{ color: '#64748b', fontSize: 12, textTransform: 'uppercase', display: 'block' }}>Time Complexity</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>{question.timeComplexity || 'O(N)'}</span>
                    </div>
                    <div>
                      <span style={{ color: '#64748b', fontSize: 12, textTransform: 'uppercase', display: 'block' }}>Space Complexity</span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#0f172a' }}>{question.spaceComplexity || 'O(N)'}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Hints */}
            {(question.hints || []).map((hint, idx) => {
              const hintKey = `hint-${idx + 1}`;
              const isOpen = openSections.has(hintKey);
              return (
                <div key={hintKey} className="neetcode-accordion-row">
                  <div className="neetcode-accordion-header" onClick={() => toggleSection(hintKey)}>
                    <ChevronRight size={15} className={`neetcode-accordion-chevron ${isOpen ? 'expanded' : ''}`} />
                    <span>Hint {idx + 1}</span>
                  </div>
                  {isOpen && (
                    <div className="neetcode-accordion-body" style={{ color: '#1e293b' }}>
                      {hint}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Company Tags */}
            <div className="neetcode-accordion-row">
              <div className="neetcode-accordion-header" onClick={() => toggleSection('company')}>
                <ChevronRight size={15} className={`neetcode-accordion-chevron ${openSections.has('company') ? 'expanded' : ''}`} />
                <span style={{ color: '#b45309' }}>Company Tags</span>
              </div>
              {openSections.has('company') && (
                <div className="neetcode-accordion-body">
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {['Infosys Specialist Programmer (SP)', 'Infosys Digital Specialist (DSP)', 'Infosys Wingspan Assessment'].map(tag => (
                      <span key={tag} style={{ background: '#fef3c7', color: '#92400e', padding: '3px 10px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ─────────── VIEW 2: MULTI-APPROACH SOLUTION TAB ─────────── */}
      {activeMainTab === 'solution' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

          {/* Section header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 18,
            paddingBottom: 12,
            borderBottom: '2px solid var(--border-divider)'
          }}>
            <Lightbulb size={18} color="#f59e0b" />
            <div>
              <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a' }}>
                All Solution Approaches
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 1 }}>
                {approaches.length} approach{approaches.length !== 1 ? 'es' : ''} available — click any card to expand full code
              </div>
            </div>
          </div>

          {/* Approach cards — stacked vertically, all expandable */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {approaches.map((approach, idx) => (
              <ApproachCard
                key={`${approach.name}-${idx}`}
                approach={approach}
                index={idx}
                total={approaches.length}
                defaultOpen={idx === approaches.length - 1}  /* Optimal open by default */
              />
            ))}
          </div>

          {/* Summary row */}
          {approaches.length > 1 && (
            <div style={{
              marginTop: 16,
              padding: '10px 14px',
              background: '#f8fafc',
              border: '1px solid var(--border-divider)',
              borderRadius: 8,
              fontSize: 12,
              color: '#475569',
              display: 'flex',
              alignItems: 'center',
              gap: 8
            }}>
              <BookOpen size={13} color="#64748b" />
              <span>
                <strong>Study tip:</strong> Start with Brute Force to understand the problem, then trace through Better and Optimal to understand time/space tradeoffs.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
