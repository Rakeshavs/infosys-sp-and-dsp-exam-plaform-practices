import React, { useState } from 'react';
import { Question, ExecutionVerdict, ProgrammingLanguage } from '../../types';
import { QuestionPanel, ApproachCard } from '../TestMode/QuestionPanel';
import { CodeEditorArea } from '../TestMode/CodeEditorArea';
import { toggleSolvedPracticeId, getSolvedPracticeIds } from '../../services/storage';
import { ArrowLeft, Lightbulb, FileText, CheckCircle2, Circle, Clock, Cpu, Code2 } from 'lucide-react';

interface PracticeProblemViewProps {
  question: Question;
  onBack: () => void;
}

export const PracticeProblemView: React.FC<PracticeProblemViewProps> = ({ question, onBack }) => {
  const [activeTab, setActiveTab] = useState<'problem' | 'hints' | 'editorial'>('problem');
  const [revealedHints, setRevealedHints] = useState<number[]>([]);
  const [isSolved, setIsSolved] = useState<boolean>(() => getSolvedPracticeIds().has(question.id));
  const [externalCodeLoad, setExternalCodeLoad] = useState<{ code: string; language: ProgrammingLanguage; nonce: number } | null>(null);
  const [savedVerdict, setSavedVerdict] = useState<ExecutionVerdict | undefined>(undefined);

  const handleToggleSolved = () => {
    const updated = toggleSolvedPracticeId(question.id);
    setIsSolved(updated);
  };

  const handleSubmissionComplete = (verdict: ExecutionVerdict) => {
    setSavedVerdict(verdict);
    if (verdict.status === 'ACCEPTED') {
      if (!isSolved) {
        toggleSolvedPracticeId(question.id);
        setIsSolved(true);
      }
    }
  };

  const toggleHint = (index: number) => {
    if (revealedHints.includes(index)) {
      setRevealedHints(revealedHints.filter(i => i !== index));
    } else {
      setRevealedHints([...revealedHints, index]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 60px)' }}>
      {/* Top Header Bar for Practice */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 24px',
          background: 'var(--bg-panel-header)',
          borderBottom: '1px solid var(--border-medium)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button className="btn btn-outline btn-sm" onClick={onBack}>
            <ArrowLeft size={14} />
            <span>Roadmap</span>
          </button>
          <div>
            <h2 style={{ fontSize: 16, margin: 0, color: '#ffffff' }}>{question.title}</h2>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>
              Target: <span style={{ color: '#38bdf8' }}>{question.role}</span> • Score: {question.score} pts • Untimed Mode
            </div>
          </div>
        </div>

        {/* Tab switcher: Problem vs Hints vs Editorial */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-input)', padding: 4, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
          <button
            className={`console-tab-btn ${activeTab === 'problem' ? 'active' : ''}`}
            onClick={() => setActiveTab('problem')}
          >
            <FileText size={13} style={{ display: 'inline', marginRight: 4 }} />
            Problem
          </button>
          <button
            className={`console-tab-btn ${activeTab === 'hints' ? 'active' : ''}`}
            onClick={() => setActiveTab('hints')}
          >
            <Lightbulb size={13} style={{ display: 'inline', marginRight: 4 }} />
            Hints ({question.hints?.length || 0})
          </button>
          <button
            className={`console-tab-btn ${activeTab === 'editorial' ? 'active' : ''}`}
            onClick={() => setActiveTab('editorial')}
          >
            Editorial &amp; Analysis
          </button>
        </div>

        <button
          className={`btn btn-sm ${isSolved ? 'btn-success' : 'btn-outline'}`}
          onClick={handleToggleSolved}
        >
          {isSolved ? <CheckCircle2 size={14} /> : <Circle size={14} />}
          <span>{isSolved ? 'Solved' : 'Mark as Solved'}</span>
        </button>
      </div>

      {/* Main Split Layout */}
      <div className="wingspan-workspace" style={{ height: 'calc(100% - 50px)' }}>
        {/* Left Side: Problem or Hints or Editorial */}
        <div className="problem-panel">
          {activeTab === 'problem' && (
            <QuestionPanel question={question} questionNumber={1} />
          )}

          {activeTab === 'hints' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f59e0b', fontSize: 14, fontWeight: 700 }}>
                <Lightbulb size={18} />
                <span>Problem Solving Hints</span>
              </div>
              <p style={{ fontSize: 13.5, color: '#94a3b8' }}>
                Try revealing hints one at a time to guide your intuition before checking the full editorial solution.
              </p>

              {(question.hints || []).map((hint, idx) => {
                const isRevealed = revealedHints.includes(idx);
                return (
                  <div
                    key={idx}
                    style={{
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 8,
                      overflow: 'hidden'
                    }}
                  >
                    <div
                      onClick={() => toggleHint(idx)}
                      style={{
                        padding: '10px 14px',
                        background: 'var(--bg-surface-elevated)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 13,
                        fontWeight: 600,
                        color: '#f8fafc'
                      }}
                    >
                      <span>Hint {idx + 1}</span>
                      <span style={{ fontSize: 12, color: '#38bdf8' }}>
                        {isRevealed ? 'Hide' : 'Show Hint'}
                      </span>
                    </div>
                    {isRevealed && (
                      <div style={{ padding: 14, fontSize: 13.5, color: '#cbd5e1', lineHeight: 1.6 }}>
                        {hint}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'editorial' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h3 style={{ fontSize: 18, color: '#ffffff', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Code2 size={20} color="#38bdf8" />
                <span>Editorial &amp; Multi-Approach Solutions</span>
              </h3>
              <div style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.7, background: 'var(--bg-input)', padding: 16, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                {question.editorial || 'No editorial available yet.'}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ background: 'var(--bg-surface-elevated)', padding: 14, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 12, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={13} /> Time Complexity (Optimal)
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#38bdf8', fontFamily: 'monospace' }}>
                    {question.timeComplexity || 'O(N)'}
                  </div>
                </div>

                <div style={{ background: 'var(--bg-surface-elevated)', padding: 14, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: 12, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Cpu size={13} /> Space Complexity (Optimal)
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#34d399', fontFamily: 'monospace' }}>
                    {question.spaceComplexity || 'O(N)'}
                  </div>
                </div>
              </div>

              {/* Multi-Approach Code Solutions (Brute Force, Better, DP, Optimal) */}
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#ffffff' }}>
                  Complete Code Solutions &amp; Trade-offs ({(question.solutionApproaches || []).length} Approaches)
                </div>
                {(question.solutionApproaches && question.solutionApproaches.length > 0) ? (
                  question.solutionApproaches.map((approach, idx) => (
                    <ApproachCard
                      key={idx}
                      approach={approach}
                      index={idx}
                      total={question.solutionApproaches!.length}
                      defaultOpen={idx === 0 || idx === question.solutionApproaches!.length - 1}
                      onLoadToEditor={(code, language) => setExternalCodeLoad({ code, language, nonce: Date.now() })}
                    />
                  ))
                ) : (
                  <div style={{ color: '#94a3b8', fontSize: 13, padding: 12, background: 'var(--bg-input)', borderRadius: 8 }}>
                    No multi-approach solution code attached to this question yet.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Code Editor */}
        <CodeEditorArea
          question={question}
          onSubmissionComplete={handleSubmissionComplete}
          savedVerdict={savedVerdict}
          externalCodeLoad={externalCodeLoad}
        />
      </div>
    </div>
  );
};
