import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Question, ProgrammingLanguage, ExecutionVerdict } from '../../types';
import { runCodeAgainstCases } from '../../services/codeRunner';
import { runCodeOnBackend, submitCodeOnBackend } from '../../services/apiClient';
import { saveDraftCode, getDraftCode } from '../../services/storage';
import { Play, Send, RotateCcw, ChevronDown, ChevronUp, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';

interface CodeEditorAreaProps {
  question: Question;
  onSubmissionComplete: (verdict: ExecutionVerdict) => void;
  savedVerdict?: ExecutionVerdict;
  externalCodeLoad?: { code: string; language: ProgrammingLanguage; nonce: number } | null;
}

export const CodeEditorArea: React.FC<CodeEditorAreaProps> = ({
  question,
  onSubmissionComplete,
  savedVerdict,
  externalCodeLoad
}) => {
  const [language, setLanguage] = useState<ProgrammingLanguage>('java');
  const [code, setCode] = useState<string>('');
  const [activeConsoleTab, setActiveConsoleTab] = useState<'testcase' | 'custom' | 'submission_evaluation'>('testcase');
  const [selectedCaseIndex, setSelectedCaseIndex] = useState<number>(0);
  const [isConsoleExpanded, setIsConsoleExpanded] = useState<boolean>(true);
  const [customInput, setCustomInput] = useState<string>('');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [verdict, setVerdict] = useState<ExecutionVerdict | null>(savedVerdict || null);
  // runVerdict stores the result of Compile & Run (sample cases only)
  const [runVerdict, setRunVerdict] = useState<ExecutionVerdict | null>(null);
  const [isRunningCustom, setIsRunningCustom] = useState<boolean>(false);
  const [customActualOutput, setCustomActualOutput] = useState<string>('');

  // Load code draft when question or language changes
  useEffect(() => {
    const defaultBoilerplate = question.boilerplates[language] || question.boilerplates.java || '';
    const draft = getDraftCode(question.id, language, defaultBoilerplate);
    setCode(draft);
  }, [question.id, language]);

  useEffect(() => {
    setRunVerdict(null);
    setSelectedCaseIndex(0);
    setCustomActualOutput('');
    if (savedVerdict) {
      setVerdict(savedVerdict);
      setActiveConsoleTab('submission_evaluation');
    } else {
      setVerdict(null);
      setActiveConsoleTab('testcase');
    }
  }, [savedVerdict, question.id]);

  useEffect(() => {
    if (externalCodeLoad && externalCodeLoad.code) {
      setLanguage(externalCodeLoad.language);
      setCode(externalCodeLoad.code);
      saveDraftCode(question.id, externalCodeLoad.language, externalCodeLoad.code);
    }
  }, [externalCodeLoad?.nonce]);

  const handleCodeChange = (newCode: string | undefined) => {
    const val = newCode || '';
    setCode(val);
    saveDraftCode(question.id, language, val);
  };

  const handleReset = () => {
    if (window.confirm('Reset code to initial template?')) {
      const defaultBoilerplate = question.boilerplates[language] || '';
      setCode(defaultBoilerplate);
      saveDraftCode(question.id, language, defaultBoilerplate);
    }
  };

  const handleRunSample = async () => {
    setIsRunning(true);
    setActiveConsoleTab('testcase');
    setIsConsoleExpanded(true);
    setRunVerdict(null); // clear previous results
    try {
      // Try the real backend judge (Python / JS subprocess)
      const backendRes = await runCodeOnBackend(code, language, question.sampleCases);
      if (backendRes) {
        setRunVerdict(backendRes);
      } else {
        // Fallback to in-browser sandbox runner
        const localRes = await runCodeAgainstCases(code, language, question.sampleCases, false);
        setRunVerdict(localRes);
      }
    } catch (e) {
      console.error(e);
      const localRes = await runCodeAgainstCases(code, language, question.sampleCases, false);
      setRunVerdict(localRes);
    } finally {
      setIsRunning(false);
    }
  };

  const handleRunCustom = async () => {
    if (!customInput.trim()) return;
    setIsRunningCustom(true);
    setCustomActualOutput('');
    try {
      const backendRes = await runCodeOnBackend(code, language, undefined, customInput);
      if (backendRes && backendRes.testResults.length > 0) {
        setCustomActualOutput(backendRes.testResults[0].actualOutput || backendRes.testResults[0].errorMessage || '');
      } else {
        const localRes = await runCodeAgainstCases(code, language, [{
          id: 'custom', input: customInput, expectedOutput: '', isHidden: false, weight: 0
        }], false);
        setCustomActualOutput(localRes.testResults[0]?.actualOutput || '');
      }
    } catch (e) {
      setCustomActualOutput(`Error: ${e}`);
    } finally {
      setIsRunningCustom(false);
    }
  };

  const handleSubmit = async () => {
    setIsRunning(true);
    setActiveConsoleTab('submission_evaluation');
    setIsConsoleExpanded(true);
    try {
      // Evaluate against the 12 hidden test cases via backend judge
      const backendRes = await submitCodeOnBackend(code, language, question.id, question.hiddenCases);
      if (backendRes) {
        setVerdict(backendRes);
        onSubmissionComplete(backendRes);
      } else {
        // Fallback to local sandbox runner
        const localRes = await runCodeAgainstCases(code, language, question.hiddenCases, true);
        setVerdict(localRes);
        onSubmissionComplete(localRes);
      }
    } catch (e) {
      console.error(e);
      const localRes = await runCodeAgainstCases(code, language, question.hiddenCases, true);
      setVerdict(localRes);
      onSubmissionComplete(localRes);
    } finally {
      setIsRunning(false);
    }
  };

  const currentCase = question.sampleCases[selectedCaseIndex] || question.sampleCases[0];

  return (
    <div className="ide-panel">
      {/* Top Editor Toolbar: [Java v] and [ ↺ ] */}
      <div className="editor-toolbar">
        <div className="editor-controls-left">
          <select
            className="language-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value as ProgrammingLanguage)}
          >
            <option value="java">Java</option>
            <option value="python">Python 3</option>
            <option value="cpp">C++</option>
            <option value="javascript">JavaScript</option>
          </select>

          <button
            className="editor-reset-btn"
            onClick={handleReset}
            title="Reset code to initial boilerplate"
          >
            <RotateCcw size={13} />
          </button>
        </div>

        <div style={{ fontSize: 12, color: '#64748b' }}>
          Auto-saved
        </div>
      </div>

      {/* Monaco Editor in Light Theme with starter LeetCode boilerplate (NO solution pre-filled) */}
      <div className="monaco-wrapper-box" style={{ flex: isConsoleExpanded ? 1 : 2 }}>
        <Editor
          height="100%"
          language={language === 'cpp' ? 'cpp' : language === 'java' ? 'java' : language === 'python' ? 'python' : 'javascript'}
          theme="vs"
          value={code}
          onChange={handleCodeChange}
          options={{
            fontSize: 13.5,
            fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 4,
            lineNumbers: 'on',
            renderLineHighlight: 'all',
            overviewRulerBorder: false
          }}
        />
      </div>

      {/* Bottom Console matching the exact photograph layout */}
      <div
        className="console-panel"
        style={{
          height: isConsoleExpanded ? '44%' : '42px',
          minHeight: isConsoleExpanded ? '200px' : '42px',
          transition: 'all 0.2s ease'
        }}
      >
        {/* Top Tab Bar: "Test case" (underlined) and "Custom Input" */}
        <div className="console-tabs-bar">
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <button
              className={`console-tab-item ${activeConsoleTab === 'testcase' ? 'active' : ''}`}
              onClick={() => {
                setActiveConsoleTab('testcase');
                setIsConsoleExpanded(true);
              }}
            >
              Test case
            </button>

            {verdict && (
              <button
                className={`console-tab-item ${activeConsoleTab === 'submission_evaluation' ? 'active' : ''}`}
                onClick={() => {
                  setActiveConsoleTab('submission_evaluation');
                  setIsConsoleExpanded(true);
                }}
                style={{ color: '#0284c7' }}
              >
                Hidden Test Cases ({verdict.passedTests}/{verdict.totalTests || question.hiddenCases.length} Passed)
              </button>
            )}
          </div>

          <button
            className={`console-tab-item ${activeConsoleTab === 'custom' ? 'active' : ''}`}
            onClick={() => {
              setActiveConsoleTab('custom');
              setIsConsoleExpanded(true);
            }}
          >
            Custom Input
          </button>
        </div>

        {/* Console Body when expanded */}
        {isConsoleExpanded && (
          <>
            {/* View A: Testcase Sample View (3 Cases) with run results */}
            {activeConsoleTab === 'testcase' && (
              <>
                <div className="console-case-pills-row">
                  {question.sampleCases.map((_, idx) => {
                    const caseResult = runVerdict?.testResults?.[idx];
                    const pillColor = !caseResult ? undefined : caseResult.passed ? '#16a34a' : '#dc2626';
                    return (
                      <button
                        key={idx}
                        className={`case-pill-btn ${selectedCaseIndex === idx ? 'active' : ''}`}
                        onClick={() => setSelectedCaseIndex(idx)}
                        style={caseResult ? { borderColor: pillColor, color: pillColor } : undefined}
                      >
                        {caseResult && (
                          <span style={{ marginRight: 4 }}>{caseResult.passed ? '✓' : '✗'}</span>
                        )}
                        Case {idx + 1}
                      </button>
                    );
                  })}
                  {isRunning && (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#0284c7', fontSize: 12, marginLeft: 6 }}>
                      <div className="pulse-dot" style={{ width: 7, height: 7, background: '#0284c7', boxShadow: '0 0 5px #0284c7' }} />
                      Running...
                    </span>
                  )}
                </div>

                <div className="console-content-box">
                  {currentCase && (() => {
                    const caseResult = runVerdict?.testResults?.[selectedCaseIndex];
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {/* Input / Expected / Actual row */}
                        <div className="testcase-io-grid">
                          <div className="io-card">
                            <div className="io-label">Input</div>
                            <div className="io-box" style={{ whiteSpace: 'pre-wrap' }}>
                              {currentCase.input}
                            </div>
                          </div>

                          <div className="io-card">
                            <div className="io-label">Expected Output</div>
                            <div className="io-box" style={{ color: '#047857', fontWeight: 600, whiteSpace: 'pre-wrap' }}>
                              {currentCase.expectedOutput}
                            </div>
                          </div>

                          {caseResult && (
                            <div className="io-card">
                              <div className="io-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                Your Output
                                <span style={{
                                  padding: '1px 7px',
                                  borderRadius: 4,
                                  fontSize: 10.5,
                                  fontWeight: 800,
                                  background: caseResult.passed ? '#dcfce7' : '#fee2e2',
                                  color: caseResult.passed ? '#15803d' : '#b91c1c'
                                }}>
                                  {caseResult.passed ? '✓ Passed' : '✗ Wrong Answer'}
                                </span>
                              </div>
                              <div className="io-box" style={{
                                color: caseResult.passed ? '#047857' : '#b91c1c',
                                fontWeight: 600,
                                whiteSpace: 'pre-wrap',
                                background: caseResult.passed ? '#f0fdf4' : '#fff5f5',
                                borderColor: caseResult.passed ? '#bbf7d0' : '#fecaca'
                              }}>
                                {caseResult.errorMessage || caseResult.actualOutput || '(empty output)'}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Execution stats row */}
                        {caseResult && (
                          <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#64748b' }}>
                            <span>⏱ Runtime: <strong style={{ color: '#0f172a' }}>{caseResult.executionTimeMs}ms</strong></span>
                            <span>💾 Memory: <strong style={{ color: '#0f172a' }}>{(caseResult.memoryKb / 1024).toFixed(1)} MB</strong></span>
                          </div>
                        )}

                        {/* Summary bar when all 3 run */}
                        {runVerdict && !isRunning && (
                          <div style={{
                            padding: '7px 12px',
                            borderRadius: 6,
                            background: runVerdict.passedTests === runVerdict.totalTests ? '#f0fdf4' : '#fff7ed',
                            border: `1px solid ${runVerdict.passedTests === runVerdict.totalTests ? '#bbf7d0' : '#fed7aa'}`,
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: runVerdict.passedTests === runVerdict.totalTests ? '#15803d' : '#c2410c',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8
                          }}>
                            {runVerdict.passedTests === runVerdict.totalTests ? '✓' : '⚠'}
                            {runVerdict.passedTests}/{runVerdict.totalTests} sample cases passed
                            {runVerdict.passedTests < runVerdict.totalTests && (
                              <span style={{ fontWeight: 400, color: '#94a3b8' }}>— Check your logic and try again</span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </>
            )}

            {/* View B: Custom Input View */}
            {activeConsoleTab === 'custom' && (
              <div className="console-content-box">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="io-label">Custom Standard Input:</div>
                  <textarea
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder="Enter custom inputs here..."
                    style={{
                      width: '100%',
                      background: '#f8fafc',
                      border: '1px solid var(--border-divider)',
                      borderRadius: 6,
                      padding: 10,
                      fontFamily: 'monospace',
                      fontSize: 13,
                      minHeight: 65,
                      outline: 'none',
                      resize: 'vertical'
                    }}
                  />
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={handleRunCustom}
                    disabled={isRunningCustom || !customInput.trim()}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    <Play size={12} fill="#0f172a" />
                    <span>{isRunningCustom ? 'Running...' : 'Run Custom Input'}</span>
                  </button>
                  {customActualOutput !== '' && (
                    <div>
                      <div className="io-label" style={{ marginBottom: 4 }}>Your Output:</div>
                      <div className="io-box" style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
                        {customActualOutput}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* View C: 12 Hidden Test Cases Evaluation in a Compact Rectangle Card */}
            {activeConsoleTab === 'submission_evaluation' && (
              <div className="console-content-box" style={{ padding: '12px 16px' }}>
                {isRunning ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '24px 0', color: '#0284c7' }}>
                    <div className="pulse-dot" style={{ background: '#0284c7', boxShadow: '0 0 6px #0284c7' }} />
                    <span style={{ fontSize: 13.5, fontWeight: 700 }}>
                      Submitting and checking 12 hidden test cases with test harness...
                    </span>
                  </div>
                ) : verdict ? (
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid var(--border-divider)',
                      borderRadius: 8,
                      padding: 14,
                      boxShadow: '0 1px 4px rgba(0,0,0,0.05)'
                    }}
                  >
                    {/* Header of Evaluation Box */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingBottom: 8, borderBottom: '1px solid var(--border-light)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          style={{
                            padding: '3px 10px',
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 800,
                            backgroundColor: verdict.status === 'ACCEPTED' ? '#dcfce7' : '#fee2e2',
                            color: verdict.status === 'ACCEPTED' ? '#15803d' : '#b91c1c'
                          }}
                        >
                          {verdict.status}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                          Passed {verdict.passedTests} of {verdict.totalTests || question.hiddenCases.length} Hidden Test Cases
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#047857' }}>
                          Score: {verdict.scoreEarned} / {question.score} Points
                        </span>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => setActiveConsoleTab('testcase')}
                          style={{ fontSize: 11, padding: '2px 8px' }}
                        >
                          <ArrowLeft size={12} />
                          <span>Back</span>
                        </button>
                      </div>
                    </div>

                    {/* 12 Hidden Test Cases Grid with Animated Green Tick Marks */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                        gap: 8,
                        maxHeight: 180,
                        overflowY: 'auto',
                        paddingRight: 4
                      }}
                    >
                      {verdict.testResults.map((tr, i) => (
                        <div
                          key={i}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 10px',
                            borderRadius: 6,
                            background: tr.passed ? '#f0fdf4' : '#fef2f2',
                            border: `1px solid ${tr.passed ? '#bbf7d0' : '#fecaca'}`,
                            fontSize: 12
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {tr.passed ? (
                              <CheckCircle2 size={15} color="#16a34a" fill="#dcfce7" />
                            ) : (
                              <XCircle size={15} color="#dc2626" fill="#fee2e2" />
                            )}
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>
                              Test Case {i + 1}
                            </span>
                          </div>
                          <span style={{ fontSize: 11, color: tr.passed ? '#16a34a' : '#dc2626', fontWeight: 700 }}>
                            {tr.passed ? 'Passed ✓' : 'Failed ✗'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ color: '#64748b', fontSize: 13 }}>
                    No submission record yet. Click Submit Solution below to evaluate.
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Bottom Action Bar: [Toggle Console v] on left, [Compile & Run] [Submit] on right */}
        <div className="editor-bottom-actions">
          <button
            className="toggle-console-btn"
            onClick={() => setIsConsoleExpanded(!isConsoleExpanded)}
          >
            <span>Toggle Console</span>
            {isConsoleExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={handleRunSample}
              disabled={isRunning}
            >
              <Play size={13} fill="#0f172a" />
              <span>Compile &amp; Run</span>
            </button>

            <button
              className="btn btn-success btn-sm"
              onClick={handleSubmit}
              disabled={isRunning}
              title="Submit solution to check 12 hidden test cases"
            >
              <Send size={13} />
              <span>Submit</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
