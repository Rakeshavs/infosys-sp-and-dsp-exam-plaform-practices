import React from 'react';
import { AppView } from '../types';
import { Award, BookOpen, PlusCircle, ShieldAlert } from 'lucide-react';

interface NavbarProps {
  currentView: AppView;
  onSelectView: (view: AppView) => void;
  isTestInProgress?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onSelectView,
  isTestInProgress
}) => {
  return (
    <header className="global-nav">
      <div className="global-brand">
        <div className="brand-icon-box">
          <Award size={22} />
        </div>
        <div>
          <div className="brand-text-title">Infosys Wingspan</div>
          <div className="brand-text-sub">SP &amp; DSP Assessment Engine</div>
        </div>
      </div>

      <nav className="nav-tabs">
        <button
          className={`nav-tab-btn ${currentView === 'test_mode' ? 'active tab-exam' : ''}`}
          onClick={() => onSelectView('test_mode')}
          title="Take the timed 4-Question Wingspan SP/DSP Exam Replica"
        >
          <ShieldAlert size={16} />
          <span>4-Question Test Simulator</span>
          {isTestInProgress && <span className="pulse-dot" style={{ width: 6, height: 6 }} />}
        </button>

        <button
          className={`nav-tab-btn ${currentView === 'practice_mode' ? 'active' : ''}`}
          onClick={() => onSelectView('practice_mode')}
          title="Practice SP & DSP questions without timer"
        >
          <BookOpen size={16} />
          <span>Practice Lab</span>
        </button>

        <button
          className={`nav-tab-btn ${currentView === 'studio_mode' ? 'active' : ''}`}
          onClick={() => onSelectView('studio_mode')}
          title="Upload previous questions & auto-generate test cases & code"
        >
          <PlusCircle size={16} />
          <span>Question Studio &amp; AI Generator</span>
        </button>
      </nav>

    </header>
  );
};
