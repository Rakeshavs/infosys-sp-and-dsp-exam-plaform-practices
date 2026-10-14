import React from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';

interface ProctorAlertModalProps {
  warningsCount: number;
  maxWarnings: number;
  onDismiss: () => void;
}

export const ProctorAlertModal: React.FC<ProctorAlertModalProps> = ({
  warningsCount,
  maxWarnings,
  onDismiss
}) => {
  return (
    <div className="modal-overlay">
      <div className="modal-card" style={{ border: '1px solid #ef4444', maxWidth: 500 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ef4444'
            }}
          >
            <ShieldAlert size={26} />
          </div>
          <div>
            <h2 style={{ fontSize: 18, color: '#f87171', margin: 0 }}>
              Proctoring Security Violation
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              Infosys Wingspan Automated Anti-Cheating System
            </div>
          </div>
        </div>

        <div style={{ fontSize: 14, color: '#cbd5e1', lineHeight: 1.6 }}>
          A focus change or tab-switching activity was detected. During the official Infosys SP &amp; DSP assessment, you are prohibited from switching tabs, opening developer tools, or exiting fullscreen mode.
        </div>

        <div
          style={{
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 8,
            padding: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f87171', fontSize: 13, fontWeight: 600 }}>
            <AlertTriangle size={16} />
            <span>Recorded Violation:</span>
          </div>
          <div style={{ color: '#ffffff', fontWeight: 800, fontSize: 15 }}>
            Strike {warningsCount} of {maxWarnings}
          </div>
        </div>

        <div style={{ fontSize: 12, color: '#94a3b8', fontStyle: 'italic' }}>
          Note: If strikes exceed {maxWarnings}, your assessment will be immediately terminated and auto-submitted.
        </div>

        <button
          className="btn btn-danger"
          style={{ width: '100%', marginTop: 8 }}
          onClick={onDismiss}
        >
          I Understand &amp; Return to Assessment
        </button>
      </div>
    </div>
  );
};
