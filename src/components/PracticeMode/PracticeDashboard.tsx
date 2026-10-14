import React, { useState } from 'react';
import { Question, RoleTarget, Difficulty } from '../../types';
import { getSolvedPracticeIds, toggleSolvedPracticeId } from '../../services/storage';
import { Search, CheckCircle2, Circle, BookOpen, Filter, Code, Sparkles, Tag, ArrowRight } from 'lucide-react';

interface PracticeDashboardProps {
  questions: Question[];
  onSelectProblem: (question: Question) => void;
  onOpenStudio: () => void;
}

export const PracticeDashboard: React.FC<PracticeDashboardProps> = ({
  questions,
  onSelectProblem,
  onOpenStudio
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | RoleTarget>('All');
  const [diffFilter, setDiffFilter] = useState<'All' | Difficulty>('All');
  const [topicFilter, setTopicFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Solved' | 'Unsolved'>('All');
  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => getSolvedPracticeIds());

  const handleToggleSolved = (e: React.MouseEvent, qId: string) => {
    e.stopPropagation();
    toggleSolvedPracticeId(qId);
    setSolvedIds(new Set(getSolvedPracticeIds()));
  };

  // Distinct topics
  const allTopics = ['All', 'Dynamic Programming', 'Trees', 'Graph Theory', 'Arrays', 'Greedy', 'Bit Manipulation'];

  // Filtered list
  const filtered = questions.filter(q => {
    if (search.trim()) {
      const s = search.toLowerCase();
      const matchTitle = q.title.toLowerCase().includes(s);
      const matchTag = q.tags.some(t => t.toLowerCase().includes(s));
      if (!matchTitle && !matchTag) return false;
    }
    if (roleFilter !== 'All' && q.role !== roleFilter) return false;
    if (diffFilter !== 'All' && q.difficulty !== diffFilter) return false;
    if (topicFilter !== 'All') {
      const matchTopic = q.tags.some(t => t.toLowerCase().includes(topicFilter.toLowerCase()));
      if (!matchTopic) return false;
    }
    const isSolved = solvedIds.has(q.id);
    if (statusFilter === 'Solved' && !isSolved) return false;
    if (statusFilter === 'Unsolved' && isSolved) return false;
    return true;
  });

  const solvedCount = questions.filter(q => solvedIds.has(q.id)).length;
  const dspCount = questions.filter(q => q.role === 'DSP').length;
  const spCount = questions.filter(q => q.role === 'SP').length;

  const getDiffBadgeClass = (d: Difficulty) => {
    switch (d) {
      case 'Easy': return 'badge-easy';
      case 'Medium': return 'badge-medium';
      case 'Hard': return 'badge-hard';
      case 'Very Hard': return 'badge-very-hard';
      default: return 'badge-medium';
    }
  };

  return (
    <div className="practice-container">
      {/* Header Banner */}
      <div className="practice-header-card">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#38bdf8', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>
            <Sparkles size={16} />
            <span>Practice Arena</span>
          </div>
          <h1 style={{ fontSize: 24, margin: '4px 0 8px 0', color: '#ffffff' }}>
            Infosys SP &amp; DSP Practice Roadmap
          </h1>
          <p style={{ fontSize: 14, color: '#94a3b8', maxWidth: 640 }}>
            Master actual past Infosys questions without timer constraints. Practice Dynamic Programming, Trees, Graphs, and Greedy patterns with instant test case feedback, hints, and editorials.
          </p>
        </div>

        <div className="practice-stats-grid">
          <div className="stat-item">
            <span className="stat-number" style={{ color: '#34d399' }}>
              {solvedCount} / {questions.length}
            </span>
            <span className="stat-label">Solved</span>
          </div>
          <div className="stat-item">
            <span className="stat-number" style={{ color: '#38bdf8' }}>{dspCount}</span>
            <span className="stat-label">DSP Questions</span>
          </div>
          <div className="stat-item">
            <span className="stat-number" style={{ color: '#c084fc' }}>{spCount}</span>
            <span className="stat-label">SP Questions</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={onOpenStudio}>
            <Code size={14} />
            <span>+ Upload / Add Question</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Search */}
          <div className="search-input-box">
            <Search size={14} color="#64748b" />
            <input
              type="text"
              placeholder="Search by title, tag, topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Role Filter */}
          <div className="filter-pills-group">
            {(['All', 'DSP', 'SP'] as const).map(role => (
              <button
                key={role}
                className={`filter-pill ${roleFilter === role ? 'active' : ''}`}
                onClick={() => setRoleFilter(role)}
              >
                {role === 'All' ? 'All Roles' : `Infosys ${role}`}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="filter-pills-group">
            {(['All', 'Solved', 'Unsolved'] as const).map(st => (
              <button
                key={st}
                className={`filter-pill ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Topics Pills */}
        <div className="filter-pills-group">
          {allTopics.map(topic => (
            <button
              key={topic}
              className={`filter-pill ${topicFilter === topic ? 'active' : ''}`}
              onClick={() => setTopicFilter(topic)}
              style={{ fontSize: 12 }}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      {/* Problem Table */}
      <table className="problem-table">
        <thead>
          <tr>
            <th style={{ width: 40, textAlign: 'center' }}>Status</th>
            <th>Title</th>
            <th style={{ width: 140 }}>Target Role</th>
            <th style={{ width: 110 }}>Difficulty</th>
            <th style={{ width: 180 }}>Tags / Category</th>
            <th style={{ width: 80, textAlign: 'right' }}>Points</th>
            <th style={{ width: 120, textAlign: 'right' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: '#94a3b8' }}>
                No questions found matching the selected filters.
              </td>
            </tr>
          ) : (
            filtered.map((q) => {
              const isSolved = solvedIds.has(q.id);

              return (
                <tr
                  key={q.id}
                  onClick={() => onSelectProblem(q)}
                  style={{ cursor: 'pointer' }}
                >
                  <td style={{ textAlign: 'center' }}>
                    <button
                      onClick={(e) => handleToggleSolved(e, q.id)}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: isSolved ? '#34d399' : '#64748b' }}
                      title={isSolved ? 'Mark as Unsolved' : 'Mark as Solved'}
                    >
                      {isSolved ? <CheckCircle2 size={18} /> : <Circle size={18} />}
                    </button>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: isSolved ? '#94a3b8' : '#0f172a', textDecoration: isSolved ? 'line-through' : 'none' }}>
                      {q.title}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${q.role === 'SP' ? 'badge-sp' : 'badge-dsp'}`}>
                      {q.role === 'SP' ? 'Specialist (SP)' : 'Digital (DSP)'}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${getDiffBadgeClass(q.difficulty)}`}>
                      {q.difficulty}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {q.tags.slice(0, 2).map(t => (
                        <span key={t} style={{ fontSize: 11, background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: 4, color: '#94a3b8' }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#38bdf8' }}>
                    {q.score}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProblem(q);
                      }}
                    >
                      <span>Solve</span>
                      <ArrowRight size={12} />
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};
