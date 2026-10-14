import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Question, ExamSessionState } from '../../types';
import { Award, CheckCircle2, XCircle, ArrowRight, RotateCcw } from 'lucide-react';

interface ExamSummaryModalProps {
  questions: Question[];
  examState: ExamSessionState;
  onRestart: () => void;
  onGoToPractice: () => void;
  onClose: () => void;
}

export const ExamSummaryModal: React.FC<ExamSummaryModalProps> = ({
  questions,
  examState,
  onRestart,
  onGoToPractice,
  onClose
}) => {
  // Compute overall score
  let totalPossibleScore = 0;
  let totalScoreEarned = 0;
  let solvedCount = 0;

  questions.forEach(q => {
    totalPossibleScore += q.score;
    const verdict = examState.verdicts[q.id];
    if (verdict) {
      totalScoreEarned += verdict.scoreEarned;
      if (verdict.status === 'ACCEPTED') solvedCount++;
    }
  });

  const percent = totalPossibleScore > 0 ? Math.round((totalScoreEarned / totalPossibleScore) * 100) : 0;

  // Qualification status logic for Infosys SP and DSP
  let qualificationTitle = '';
  let qualificationSubtitle = '';
  let qualificationColor = '#f59e0b';
  let badgeText = '';

  if (totalScoreEarned >= 200 || solvedCount >= 3) {
    qualificationTitle = '🎉 Shortlisted for Specialist Programmer (SP)';
    qualificationSubtitle = 'Candidate has exhibited high algorithmic proficiency (Band CTC: 9.5 LPA). Eligible for Power Programmer / SP technical interview.';
    qualificationColor = '#c084fc';
    badgeText = 'ROLE: SP (POWER PROGRAMMER)';
  } else if (totalScoreEarned >= 100 || solvedCount >= 2) {
    qualificationTitle = '✨ Shortlisted for Digital Specialist Programmer (DSP)';
    qualificationSubtitle = 'Candidate successfully cleared the DSP cutoff (Band CTC: 6.5 LPA). Eligible for Digital Specialist interview round.';
    qualificationColor = '#38bdf8';
    badgeText = 'ROLE: DSP';
  } else {
    qualificationTitle = 'Assessment Finished';
    qualificationSubtitle = 'Candidate did not meet the interview cutoff for SP/DSP. You can sharpen your algorithmic skills in the Practice Lab.';
    qualificationColor = '#94a3b8';
    badgeText = 'CUTOFF NOT MET';
  }

  useEffect(() => {
    if (totalScoreEarned >= 100) {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  }, [totalScoreEarned]);

  return (
    <div className="modal-overlay">
      <div className="modal-card" style={{ maxWidth: 650 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', paddingBottom: 16, borderBottom: '1px solid var(--border-subtle)' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: '4px 12px',
              borderRadius: 20,
              background: 'rgba(255,255,255,0.06)',
              fontSize: 12,
              fontWeight: 700,
              color: qualificationColor,
              marginBottom: 10
            }}
          >
            {badgeText}
          </div>
          <h2 style={{ fontSize: 22, color: '#ffffff', marginBottom: 6 }}>
            {qualificationTitle}
          </h2>
          <p style={{ fontSize: 13.5, color: '#94a3b8', maxWidth: 500, margin: '0 auto' }}>
            {qualificationSubtitle}
          </p>
        </div>

        {/* Score Summary Box */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 12,
            background: 'var(--bg-input)',
            borderRadius: 8,
            padding: 16,
            textAlign: 'center'
          }}
        >
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#38bdf8' }}>
              {totalScoreEarned}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>
              Score Earned
            </div>
          </div>
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#ffffff' }}>
              {totalPossibleScore}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>
              Total Max Score
            </div>
          </div>
          <div>
            <div style={{ fontSize: 26, fontWeight: 800, color: '#34d399' }}>
              {solvedCount} / {questions.length}
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8', textTransform: 'uppercase' }}>
              Solved Problems
            </div>
          </div>
        </div>

        {/* Questions Breakdown */}
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#38bdf8', marginBottom: 10, textTransform: 'uppercase' }}>
            4-Question Assessment Breakdown
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {questions.map((q, i) => {
              const verdict = examState.verdicts[q.id];
              const isAccepted = verdict?.status === 'ACCEPTED';
              const earned = verdict?.scoreEarned || 0;

              return (
                <div
                  key={q.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 14px',
                    borderRadius: 6,
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: 13
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {isAccepted ? (
                      <CheckCircle2 size={16} color="#34d399" />
                    ) : (
                      <XCircle size={16} color={earned > 0 ? '#f59e0b' : '#64748b'} />
                    )}
                    <div>
                      <span style={{ fontWeight: 600, color: '#ffffff' }}>Q{i + 1}: {q.title}</span>
                      <span style={{ marginLeft: 8, fontSize: 11, color: '#94a3b8' }}>
                        [{q.role} • {q.difficulty}]
                      </span>
                    </div>
                  </div>

                  <div style={{ fontWeight: 700 }}>
                    <span style={{ color: isAccepted ? '#34d399' : earned > 0 ? '#f59e0b' : '#94a3b8' }}>
                      {earned}
                    </span>
                    <span style={{ color: '#64748b' }}> / {q.score} pts</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
          <button className="btn btn-outline" onClick={onRestart}>
            <RotateCcw size={14} />
            <span>Retake Exam</span>
          </button>
          <button className="btn btn-primary" onClick={onGoToPractice}>
            <span>Go to Practice Lab</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
