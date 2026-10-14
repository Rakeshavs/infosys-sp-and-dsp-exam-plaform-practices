import React, { useState } from 'react';
import { Question, ExamSessionState } from '../../types';
import { Clock, UserCheck, RotateCcw } from 'lucide-react';

interface ExamHeaderProps {
  questions: Question[];
  activeQuestionIndex: number;
  onSelectQuestion: (index: number) => void;
  examState: ExamSessionState;
  onEndExam: () => void;
  onResetTimer: () => void;
}

export const ExamHeader: React.FC<ExamHeaderProps> = ({
  questions,
  activeQuestionIndex,
  onSelectQuestion,
  examState,
  onEndExam,
  onResetTimer
}) => {
  const [isFloatingNavOpen, setIsFloatingNavOpen] = useState<boolean>(false);

  const formatTime = (totalSec: number) => {
    const hours = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const isLowTime = examState.timeRemainingSec < 900; // < 15 mins

  return (
    <div className="wingspan-exam-header" style={{ position: 'relative' }}>
      {/* LEFT SIDE: Exactly ONE single '>>' button */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setIsFloatingNavOpen(!isFloatingNavOpen)}
            className="btn btn-sm"
            style={{
              padding: '4px 10px',
              fontSize: 13,
              fontWeight: 800,
              background: isFloatingNavOpen ? '#0284c7' : '#f8fafc',
              color: isFloatingNavOpen ? '#ffffff' : '#0284c7',
              border: '1.5px solid #0284c7',
              borderRadius: 6,
              cursor: 'pointer',
              letterSpacing: -0.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Click to toggle floating Q1, Q2, Q3, Q4 navigator"
          >
            &gt;&gt;
          </button>

          {/* REALLY SMALL FLOATING POPOVER: Q1, Q2, Q3, Q4 IN ONE STRAIGHT HORIZONTAL LINE */}
          {isFloatingNavOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 4px)',
                left: 0,
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 6,
                boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
                zIndex: 9999,
                padding: '4px 6px',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap',
                animation: 'fadeIn 0.15s ease-out'
              }}
            >
              {questions.map((q, idx) => {
                const status = examState.questionStatuses[q.id] || 'not_visited';
                const verdict = examState.verdicts[q.id];
                const isSolved = verdict?.status === 'ACCEPTED';
                const isAttempted = status === 'attempted' || Boolean(verdict);
                const isActive = activeQuestionIndex === idx;

                let statusColor = '#64748b'; // Gray for Not Attempted
                let statusBg = '#f8fafc';
                let borderColor = '#cbd5e1';
                let labelStatus = 'Not Attempted';

                if (isSolved) {
                  statusColor = '#15803d'; // Green for Solved
                  statusBg = '#dcfce7';
                  borderColor = '#16a34a';
                  labelStatus = 'Solved';
                } else if (isAttempted) {
                  statusColor = '#b45309'; // Amber/Orange for Attempted
                  statusBg = '#fef3c7';
                  borderColor = '#f59e0b';
                  labelStatus = 'Attempted';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      onSelectQuestion(idx);
                      setIsFloatingNavOpen(false);
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '2px 7px',
                      borderRadius: 4,
                      background: statusBg,
                      border: `1.5px solid ${isActive ? '#0284c7' : borderColor}`,
                      color: statusColor,
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      outline: isActive ? '2px solid #0284c7' : 'none',
                      transition: 'all 0.15s ease',
                      height: 24
                    }}
                    title={`Q${idx + 1}: ${labelStatus}`}
                  >
                    <span>Q{idx + 1}</span>
                    <span
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: '50%',
                        backgroundColor: statusColor
                      }}
                    />
                  </button>
                );
              })}

              <button
                onClick={() => setIsFloatingNavOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: 15,
                  cursor: 'pointer',
                  padding: '2px 4px',
                  marginLeft: 2,
                  lineHeight: 1
                }}
                title="Close"
              >
                &times;
              </button>
            </div>
          )}
        </div>

        <div className="exam-candidate-info">
          <div className="candidate-avatar">SP</div>
          <div>
            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 12.5 }}>
              INF-CANDIDATE-849102
            </div>
            <div style={{ fontSize: 11, color: '#64748b' }}>
              Active: Question {activeQuestionIndex + 1}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Reset Timer, Countdown Timer, Finish */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* Reset button */}
        <button
          className="btn btn-outline btn-sm"
          onClick={onResetTimer}
          title="Reset timer back to 3 hours (03:00:00)"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 12,
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            color: '#334155'
          }}
        >
          <RotateCcw size={13} color="#0284c7" />
          <span>Reset Time</span>
        </button>

        {/* 3-Hour Countdown Timer */}
        <div className={`exam-timer-box ${isLowTime ? 'warning' : ''}`} title="Time Remaining in Exam">
          <Clock size={15} />
          <span>{formatTime(examState.timeRemainingSec)}</span>
        </div>

        {/* Finish Test */}
        <button
          className="btn btn-danger btn-sm"
          onClick={onEndExam}
          title="Submit assessment and view results"
        >
          <UserCheck size={14} />
          <span>Finish Test</span>
        </button>
      </div>
    </div>
  );
};
