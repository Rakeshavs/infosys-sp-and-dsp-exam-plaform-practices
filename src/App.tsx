import React, { useState, useEffect } from 'react';
import { Question, AppView, ExamSessionState, ExecutionVerdict, QuestionStatus } from './types';
import {
  getQuestions,
  saveQuestions,
  getActiveTestQuestions,
  getExamSession,
  saveExamSession,
  clearExamSession
} from './services/storage';
import { fetchQuestionsFromBackend } from './services/apiClient';
import { Navbar } from './components/Navbar';
import { ExamHeader } from './components/TestMode/ExamHeader';
import { QuestionPanel } from './components/TestMode/QuestionPanel';
import { CodeEditorArea } from './components/TestMode/CodeEditorArea';
import { ExamSummaryModal } from './components/TestMode/ExamSummaryModal';

import { PracticeDashboard } from './components/PracticeMode/PracticeDashboard';
import { PracticeProblemView } from './components/PracticeMode/PracticeProblemView';
import { QuestionStudio } from './components/QuestionStudio/QuestionStudio';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>('test_mode');
  const [questions, setQuestions] = useState<Question[]>(() => getQuestions());
  const [activeTestQuestions, setActiveTestQuestions] = useState<Question[]>(() => getActiveTestQuestions());
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number>(0);
  const [practiceProblem, setPracticeProblem] = useState<Question | null>(null);

  // Exam session state (180 minutes = 10800 seconds)
  const [examState, setExamState] = useState<ExamSessionState>(() => {
    const saved = getExamSession();
    if (saved && !saved.isFinished) return saved;
    return {
      timeRemainingSec: 10800,
      activeQuestionIndex: 0,
      questionStatuses: {},
      codeStore: {},
      verdicts: {},
      warningsCount: 0,
      maxWarnings: 3,
      isFinished: false,
      startedAt: new Date().toISOString()
    };
  });

  const [showSummaryModal, setShowSummaryModal] = useState<boolean>(false);

  // Sync questions from backend / Supabase on mount
  useEffect(() => {
    let cancelled = false;
    fetchQuestionsFromBackend().then(remote => {
      if (cancelled || !remote || remote.length === 0) return;
      setQuestions(prev => {
        const map = new Map<string, Question>();
        prev.forEach(q => map.set(q.id, q));
        remote.forEach(rq => map.set(rq.id, rq));
        const merged = Array.from(map.values());
        saveQuestions(merged);
        return merged;
      });
      setActiveTestQuestions(getActiveTestQuestions());
    });
    return () => { cancelled = true; };
  }, []);

  // Timer countdown
  useEffect(() => {
    if (currentView !== 'test_mode' || examState.isFinished) return;
    const interval = setInterval(() => {
      setExamState(prev => {
        if (prev.timeRemainingSec <= 1) {
          clearInterval(interval);
          setShowSummaryModal(true);
          return { ...prev, timeRemainingSec: 0, isFinished: true };
        }
        const next = { ...prev, timeRemainingSec: prev.timeRemainingSec - 1 };
        saveExamSession(next);
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [currentView, examState.isFinished]);


  const handleSelectQuestion = (index: number) => {
    setActiveQuestionIndex(index);
    setExamState(prev => {
      const q = activeTestQuestions[index];
      const cur = prev.questionStatuses[q.id];
      const status: QuestionStatus = cur === 'solved' ? 'solved' : 'attempted';
      const updatedStatuses: Record<string, QuestionStatus> = {
        ...prev.questionStatuses,
        [q.id]: status
      };
      const next: ExamSessionState = { ...prev, activeQuestionIndex: index, questionStatuses: updatedStatuses };
      saveExamSession(next);
      return next;
    });
  };

  const handleSubmissionComplete = (verdict: ExecutionVerdict) => {
    const q = activeTestQuestions[activeQuestionIndex];
    setExamState(prev => {
      const isSolved = verdict.status === 'ACCEPTED';
      const status: QuestionStatus = isSolved ? 'solved' : 'attempted';
      const updatedStatuses: Record<string, QuestionStatus> = {
        ...prev.questionStatuses,
        [q.id]: status
      };
      const updated: ExamSessionState = {
        ...prev,
        verdicts: { ...prev.verdicts, [q.id]: verdict },
        questionStatuses: updatedStatuses
      };
      saveExamSession(updated);
      return updated;
    });
  };

  const handleRestartExam = () => {
    clearExamSession();
    const fresh: ExamSessionState = {
      timeRemainingSec: 10800,
      activeQuestionIndex: 0,
      questionStatuses: {},
      codeStore: {},
      verdicts: {},
      warningsCount: 0,
      maxWarnings: 3,
      isFinished: false,
      startedAt: new Date().toISOString()
    };
    setExamState(fresh);
    saveExamSession(fresh);
    setShowSummaryModal(false);
    setActiveQuestionIndex(0);
  };

  const handleQuestionsUpdated = (updatedList: Question[]) => {
    setQuestions(updatedList);
    setActiveTestQuestions(getActiveTestQuestions());
  };

  const currentTestQuestion = activeTestQuestions[activeQuestionIndex] || activeTestQuestions[0];

  return (
    <div className="app-container">
      {/* Global Top Navbar */}
      <Navbar
        currentView={currentView}
        onSelectView={(v) => {
          setCurrentView(v);
          setPracticeProblem(null);
        }}
        isTestInProgress={currentView === 'test_mode' && !examState.isFinished}
      />

      {/* VIEW 1: Official 4-Question Wingspan Test Replica */}
      {currentView === 'test_mode' && (
        <main style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 60px)' }}>
          <ExamHeader
            questions={activeTestQuestions}
            activeQuestionIndex={activeQuestionIndex}
            onSelectQuestion={handleSelectQuestion}
            examState={examState}
            onEndExam={() => setShowSummaryModal(true)}
            onResetTimer={() => {
              setExamState(prev => {
                const updated = { ...prev, timeRemainingSec: 10800 };
                saveExamSession(updated);
                return updated;
              });
            }}
          />

          <div className="wingspan-workspace">
            {currentTestQuestion ? (
              <>
                <QuestionPanel
                  question={currentTestQuestion}
                  questionNumber={activeQuestionIndex + 1}
                />
                <CodeEditorArea
                  question={currentTestQuestion}
                  onSubmissionComplete={handleSubmissionComplete}
                  savedVerdict={examState.verdicts[currentTestQuestion.id]}
                />
              </>
            ) : (
              <div style={{ padding: 40, color: '#94a3b8' }}>Loading test paper...</div>
            )}
          </div>

        </main>
      )}

      {/* VIEW 2: NeetCode Style Practice Arena */}
      {currentView === 'practice_mode' && (
        <main>
          {practiceProblem ? (
            <PracticeProblemView
              question={practiceProblem}
              onBack={() => setPracticeProblem(null)}
            />
          ) : (
            <PracticeDashboard
              questions={questions}
              onSelectProblem={(q) => setPracticeProblem(q)}
              onOpenStudio={() => setCurrentView('studio_mode')}
            />
          )}
        </main>
      )}

      {/* VIEW 3: Question Studio & Auto-Generator Platform */}
      {currentView === 'studio_mode' && (
        <main>
          <QuestionStudio
            questions={questions}
            onQuestionsUpdated={handleQuestionsUpdated}
            onPreviewProblem={(q) => {
              setPracticeProblem(q);
              setCurrentView('practice_mode');
            }}
            onLaunchInTestMode={(questionId) => {
              // Find which slot this question occupies in the active 4-question paper
              const slotIdx = activeTestQuestions.findIndex(q => q.id === questionId);
              if (slotIdx >= 0) {
                setActiveQuestionIndex(slotIdx);
              } else {
                setActiveQuestionIndex(0);
              }
              setCurrentView('test_mode');
            }}
          />
        </main>
      )}

      {/* Modals */}
      {showSummaryModal && (
        <ExamSummaryModal
          questions={activeTestQuestions}
          examState={examState}
          onRestart={handleRestartExam}
          onGoToPractice={() => {
            setShowSummaryModal(false);
            setCurrentView('practice_mode');
          }}
          onClose={() => setShowSummaryModal(false)}
        />
      )}
    </div>
  );
};

export default App;
