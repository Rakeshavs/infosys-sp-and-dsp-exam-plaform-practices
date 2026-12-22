import React, { useState } from 'react';
import { Question, RoleTarget, Difficulty, TestCase, ProgrammingLanguage, SolutionApproach } from '../../types';
import {
  synthesizeQuestionFromText,
  extractCleanProblemDescription,
  sanitizeMathAndLLMFormatting
} from '../../services/aiGenerator';
import {
  addOrUpdateQuestion,
  deleteQuestion,
  exportQuestionsToJson,
  importQuestionsFromJson,
  getActiveTestQuestionIds,
  setActiveTestQuestionIds,
  findDuplicateQuestion
} from '../../services/storage';
import {
  saveQuestionToBackend,
  deleteQuestionFromBackend,
  synthesizeQuestionWithBackendAI,
  generateSimilarQuestionsFromBackend,
  generateSolutionsWithBackendAI
} from '../../services/apiClient';
import {
  Sparkles,
  Upload,
  Download,
  FileCode,
  CheckCircle2,
  Trash2,
  Plus,
  Eye,
  SlidersHorizontal,
  FileText,
  Edit3,
  Wand2,
  Layers,
  ArrowRight,
  Shuffle,
  Loader2,
  Key,
  ExternalLink
} from 'lucide-react';

interface QuestionStudioProps {
  questions: Question[];
  onQuestionsUpdated: (updatedList: Question[]) => void;
  onPreviewProblem: (q: Question) => void;
  onLaunchInTestMode: (questionId: string) => void;
}

export const QuestionStudio: React.FC<QuestionStudioProps> = ({
  questions,
  onQuestionsUpdated,
  onPreviewProblem,
  onLaunchInTestMode
}) => {
  const [rawText, setRawText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState<Question | null>(null);
  const [activeTestIds, setActiveTestIds] = useState<string[]>(() => getActiveTestQuestionIds());
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'preview' | 'edit_content' | 'edit_testcases' | 'edit_solutions'>('preview');
  const [solutionApproachIdx, setSolutionApproachIdx] = useState<number>(0);
  const [solutionLang, setSolutionLang] = useState<ProgrammingLanguage>('python');
  const [isGeneratingSolutions, setIsGeneratingSolutions] = useState<boolean>(false);
  const [aiProviderBadge, setAiProviderBadge] = useState<string>('DeepSeek AI (OpenRouter)');
  const [generatingSimilarFor, setGeneratingSimilarFor] = useState<string | null>(null);
  const [customGeminiKey, setCustomGeminiKey] = useState<string>(() => localStorage.getItem('user_gemini_api_key') || '');
  const [showKeyInput, setShowKeyInput] = useState<boolean>(false);

  const handleSaveGeminiKey = (val: string) => {
    setCustomGeminiKey(val);
    localStorage.setItem('user_gemini_api_key', val.trim());
  };

  const sampleDSPText = `Problem Name: Min Flips for Monotonic Binary Sequence
Given a binary string S of length N consisting of '0's and '1's. In one move, you may flip any character from '0' to '1' or '1' to '0'.
Determine the minimum number of flips needed to make the string monotonic increasing (i.e. all '0's appear before any '1's).

Sample Input:
010110

Sample Output:
2

Explanation:
We can flip index 2 ('0' -> '1') and index 5 ('0' -> '1') to obtain 011111, which is monotonic.`;

  const sampleSPText = `Problem: Shortest Network Delay with K Teleports
You are given a network of N servers connected by M unidirectional fiber links with transmission latency W.
You can upgrade at most K connections to quantum teleportation links, reducing their latency to 0.
Find the minimum latency required to send a packet from server 1 to server N.

Constraints:
1 <= N <= 10^5
1 <= M <= 2 * 10^5
0 <= K <= 5
1 <= W <= 10^9

Sample Input:
4 4 1
1 2 10
2 4 15
1 3 50
3 4 5

Sample Output:
10`;

  const handleGenerate = async () => {
    if (!rawText.trim()) {
      alert('Please paste a question description first.');
      return;
    }
    setIsGenerating(true);
    try {
      // 1. First try Live Backend AI with Gemini Free or OpenRouter
      const res = await synthesizeQuestionWithBackendAI(rawText, customGeminiKey.trim() || undefined);
      if (res.question) {
        setGeneratedDraft(res.question);
        setAiProviderBadge(customGeminiKey.trim() ? 'Google Gemini 1.5 Flash' : 'DeepSeek-V3 AI (OpenRouter)');
        setPreviewTab('preview');
        return;
      }
      if (res.needsKey) {
        setShowKeyInput(true);
      }
      // 2. Fall back to local synthesis engine
      const localResult = synthesizeQuestionFromText(rawText);
      setGeneratedDraft(localResult);
      setAiProviderBadge('Local Heuristic Engine (Fallback)');
      setPreviewTab('preview');
    } catch (err) {
      console.warn('AI error, using local generator:', err);
      const localResult = synthesizeQuestionFromText(rawText);
      setGeneratedDraft(localResult);
      setAiProviderBadge('Local Heuristic Engine');
      setPreviewTab('preview');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveAndPublish = async () => {
    if (!generatedDraft) return;

    // Check for duplicate in local question bank
    const dupCheck = findDuplicateQuestion(generatedDraft, questions);
    if (dupCheck.isDuplicate) {
      alert(`⚠️ DUPLICATE DETECTED & REJECTED!\n\n${dupCheck.reason}\n\nPlease rename or modify the question before publishing.`);
      return;
    }

    // Ensure legacy `solutions` mirrors the Optimal approach if present
    const optimal = (generatedDraft.solutionApproaches || []).find(a => /optimal/i.test(a.name))
      || (generatedDraft.solutionApproaches || [])[(generatedDraft.solutionApproaches || []).length - 1];
    const payloadToSave: Question = {
      ...generatedDraft,
      solutions: optimal?.code
        ? {
            python: optimal.code.python || generatedDraft.solutions?.python || '',
            java: optimal.code.java || generatedDraft.solutions?.java || '',
            cpp: optimal.code.cpp || generatedDraft.solutions?.cpp || '',
            javascript: optimal.code.javascript || generatedDraft.solutions?.javascript || ''
          }
        : generatedDraft.solutions
    };

    // Try saving to backend API (Supabase + server-side duplicate check)
    const backendRes = await saveQuestionToBackend(payloadToSave);
    if (!backendRes.success && backendRes.isDuplicate) {
      alert(`⚠️ DUPLICATE REJECTED BY SERVER!\n\n${backendRes.error}`);
      return;
    }

    const updated = addOrUpdateQuestion(payloadToSave);
    setGeneratedDraft(payloadToSave);
    onQuestionsUpdated(updated);
    if (!backendRes.success) {
      alert(`Saved locally, but database sync reported an error:\n${backendRes.error || 'Backend unreachable'}`);
    } else {
      alert(`✓ "${payloadToSave.title}" (including solutions & test cases) has been saved to Database and Question Bank!`);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this question from your bank and database?')) {
      await deleteQuestionFromBackend(id);
      const updated = deleteQuestion(id);
      onQuestionsUpdated(updated);
    }
  };

  const handleEditExistingQuestion = (q: Question) => {
    // Ensure 3 approach slots exist so user can edit Brute Force, Better, Optimal
    const defaultApproaches: SolutionApproach[] = q.solutionApproaches && q.solutionApproaches.length > 0
      ? q.solutionApproaches
      : [
          { name: 'Brute Force', timeComplexity: 'O(N²)', spaceComplexity: 'O(1)', explanation: '', code: {} },
          { name: 'Better', timeComplexity: 'O(N log N)', spaceComplexity: 'O(N)', explanation: '', code: {} },
          { name: 'Optimal', timeComplexity: q.timeComplexity || 'O(N)', spaceComplexity: q.spaceComplexity || 'O(1)', explanation: q.editorial || '', code: q.solutions || {} }
        ];
    setGeneratedDraft({ ...q, solutionApproaches: defaultApproaches });
    setSolutionApproachIdx(0);
    setPreviewTab('edit_solutions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateSolutionsForDraft = async () => {
    if (!generatedDraft || isGeneratingSolutions) return;
    setIsGeneratingSolutions(true);
    try {
      const res = await generateSolutionsWithBackendAI(generatedDraft, customGeminiKey.trim() || undefined);
      if (res.solutionApproaches && res.solutionApproaches.length > 0) {
        const optimal = res.solutionApproaches.find(a => /optimal/i.test(a.name))
          || res.solutionApproaches[res.solutionApproaches.length - 1];
        setGeneratedDraft({
          ...generatedDraft,
          solutionApproaches: res.solutionApproaches,
          hints: res.hints && res.hints.length > 0 ? res.hints : generatedDraft.hints,
          editorial: res.editorial || generatedDraft.editorial,
          timeComplexity: res.timeComplexity || generatedDraft.timeComplexity,
          spaceComplexity: res.spaceComplexity || generatedDraft.spaceComplexity,
          solutions: optimal?.code ? {
            python: optimal.code.python || '',
            java: optimal.code.java || '',
            cpp: optimal.code.cpp || '',
            javascript: optimal.code.javascript || ''
          } : generatedDraft.solutions
        });
        setAiProviderBadge(res.provider || 'AI Solutions');
      } else {
        if (res.needsKey) setShowKeyInput(true);
        alert(res.error || 'Could not generate solutions with AI. Please check your Gemini or OpenRouter API key.');
      }
    } finally {
      setIsGeneratingSolutions(false);
    }
  };

  const updateSolutionApproach = (idx: number, patch: Partial<SolutionApproach>) => {
    if (!generatedDraft) return;
    const approaches = [...(generatedDraft.solutionApproaches || [])];
    if (!approaches[idx]) return;
    approaches[idx] = { ...approaches[idx], ...patch };
    setGeneratedDraft({ ...generatedDraft, solutionApproaches: approaches });
  };

  const updateSolutionCode = (idx: number, lang: ProgrammingLanguage, codeVal: string) => {
    if (!generatedDraft) return;
    const approaches = [...(generatedDraft.solutionApproaches || [])];
    if (!approaches[idx]) return;
    approaches[idx] = {
      ...approaches[idx],
      code: { ...(approaches[idx].code || {}), [lang]: codeVal }
    };
    setGeneratedDraft({ ...generatedDraft, solutionApproaches: approaches });
  };

  const handleToggleTestSlot = (id: string) => {
    let next: string[];
    if (activeTestIds.includes(id)) {
      next = activeTestIds.filter(i => i !== id);
    } else {
      if (activeTestIds.length >= 4) {
        alert('The Infosys Test slot requires exactly 4 questions. Uncheck an existing question first to replace it.');
        return;
      }
      next = [...activeTestIds, id];
    }
    setActiveTestIds(next);
    setActiveTestQuestionIds(next);
  };

  const handleGenerateSimilar = async (q: Question) => {
    if (generatingSimilarFor) return;
    setGeneratingSimilarFor(q.id);
    try {
      const res = await generateSimilarQuestionsFromBackend(q, customGeminiKey.trim() || undefined);
      const similar = res.similarQuestions;
      if (similar.length === 0) {
        if (res.needsKey) {
          setShowKeyInput(true);
        }
        alert('Could not generate similar questions. Please enter a free Google Gemini API key or verify your environment variables.');
        return;
      }
      // Save each similar question to question bank (skipping any duplicates)
      let updated = [...questions];
      let savedCount = 0;
      for (const sq of similar) {
        const dupCheck = findDuplicateQuestion(sq, updated);
        if (!dupCheck.isDuplicate) {
          const r = addOrUpdateQuestion(sq);
          updated = r;
          await saveQuestionToBackend(sq);
          savedCount++;
        }
      }
      onQuestionsUpdated(updated);
      setImportStatus(`✓ Generated ${savedCount} new similar practice questions from "${q.title}"!`);
      setTimeout(() => setImportStatus(null), 5000);
    } catch (err) {
      console.error('Generate similar error:', err);
      alert('Failed to generate similar questions.');
    } finally {
      setGeneratingSimilarFor(null);
    }
  };

  const handleExport = () => {
    const json = exportQuestionsToJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infosys_wingspan_questions_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const res = importQuestionsFromJson(content);
      if (res.success) {
        let statusMsg = `✓ Successfully imported ${res.imported} new question(s).`;
        if (res.duplicatesRejected > 0) {
          statusMsg += ` ⚠️ ${res.duplicatesRejected} duplicate question(s) rejected (${res.duplicateTitles.slice(0, 3).join(', ')}${res.duplicateTitles.length > 3 ? '...' : ''}).`;
        }
        setImportStatus(statusMsg);
        onQuestionsUpdated(importQuestionsFromJson(content).success ? JSON.parse(content) : questions);
        const { getQuestions: fetchQuestions } = await import('../../services/storage');
        onQuestionsUpdated(fetchQuestions());
      } else {
        setImportStatus(`❌ Import failed: ${res.error}`);
      }
    };
    reader.readAsText(file);
  };

  // Draft Mutators
  const updateDraftField = <K extends keyof Question>(field: K, value: Question[K]) => {
    if (!generatedDraft) return;
    setGeneratedDraft({ ...generatedDraft, [field]: value });
  };

  const handleAiCleanDescription = () => {
    if (!generatedDraft) return;
    const cleaned = extractCleanProblemDescription(generatedDraft.description);
    setGeneratedDraft({ ...generatedDraft, description: cleaned });
  };

  const handleUpdateConstraint = (idx: number, val: string) => {
    if (!generatedDraft) return;
    const next = [...generatedDraft.constraints];
    next[idx] = val;
    setGeneratedDraft({ ...generatedDraft, constraints: next });
  };

  const handleAddConstraint = () => {
    if (!generatedDraft) return;
    setGeneratedDraft({
      ...generatedDraft,
      constraints: [...generatedDraft.constraints, '1 <= variable <= 10^6']
    });
  };

  const handleDeleteConstraint = (idx: number) => {
    if (!generatedDraft) return;
    setGeneratedDraft({
      ...generatedDraft,
      constraints: generatedDraft.constraints.filter((_, i) => i !== idx)
    });
  };

  const handleUpdateSampleCase = (idx: number, patch: Partial<TestCase>) => {
    if (!generatedDraft) return;
    const next = [...generatedDraft.sampleCases];
    next[idx] = { ...next[idx], ...patch };
    setGeneratedDraft({ ...generatedDraft, sampleCases: next });
  };

  const handleAddSampleCase = () => {
    if (!generatedDraft) return;
    const newCase: TestCase = {
      id: `gen-s-${Date.now()}-${generatedDraft.sampleCases.length + 1}`,
      input: '',
      expectedOutput: '',
      explanation: 'Custom walkthrough test case.',
      isHidden: false,
      weight: 10
    };
    setGeneratedDraft({ ...generatedDraft, sampleCases: [...generatedDraft.sampleCases, newCase] });
  };

  const handleDeleteSampleCase = (idx: number) => {
    if (!generatedDraft) return;
    setGeneratedDraft({
      ...generatedDraft,
      sampleCases: generatedDraft.sampleCases.filter((_, i) => i !== idx)
    });
  };

  return (
    <div className="studio-container">
      {/* Top Banner */}
      <div className="practice-header-card" style={{ background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.1), rgba(168, 85, 247, 0.08))', border: '1px solid #e2e8f0' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0284c7', fontSize: 13, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>
            <FileCode size={16} />
            <span>AI Question Synthesis &amp; Upload Engine</span>
          </div>
          <h1 style={{ fontSize: 24, margin: '4px 0 8px 0', color: '#0f172a' }}>
            Infosys SP &amp; DSP Question Generator Platform
          </h1>
          <p style={{ fontSize: 14, color: '#475569', maxWidth: 700 }}>
            Upload raw text copied from ChatGPT, Gemini, or contest portals. Our AI engine strips conversational filler, sanitizes LaTeX math notation into clean text, formats standard LeetCode sections, generates starter boilerplates, and provides a full interactive editor before publishing.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="btn btn-secondary btn-sm" onClick={handleExport}>
            <Download size={14} />
            <span>Export Bank (JSON)</span>
          </button>

          <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            <span>Import JSON</span>
            <input type="file" accept=".json" onChange={handleImportFile} style={{ display: 'none' }} />
          </label>
        </div>
      </div>

      {importStatus && (
        <div style={{ padding: '10px 16px', background: 'rgba(14, 165, 233, 0.1)', border: '1px solid #0284c7', borderRadius: 8, fontSize: 13, color: '#0284c7' }}>
          {importStatus}
        </div>
      )}

      {/* Google Gemini Free API Key Box (For when OpenRouter / Free credits exhaust) */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
        padding: '14px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Key size={16} color="#16a34a" />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 13.5, color: '#0f172a' }}>
                Google Gemini Free API Key (Auto Fallback)
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                If OpenRouter free tier limit is reached, paste your free Google Gemini API key here or add it to Render/GitHub environment secrets.
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 12,
                color: '#2563eb',
                fontWeight: 600,
                textDecoration: 'none',
                background: '#eff6ff',
                padding: '6px 12px',
                borderRadius: 6,
                border: '1px solid #bfdbfe'
              }}
            >
              <span>Get Free Gemini Key</span>
              <ExternalLink size={12} />
            </a>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setShowKeyInput(!showKeyInput)}
              style={{ fontSize: 12 }}
            >
              {showKeyInput ? 'Hide Key Input' : customGeminiKey ? 'Update Key' : 'Enter API Key'}
            </button>
          </div>
        </div>

        {(showKeyInput || !customGeminiKey) && (
          <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center' }}>
            <input
              type="password"
              placeholder="Paste your Google Gemini API key (AIzaSy...)"
              value={customGeminiKey}
              onChange={(e) => handleSaveGeminiKey(e.target.value)}
              style={{
                flex: 1,
                padding: '8px 12px',
                fontSize: 13,
                borderRadius: 6,
                border: '1px solid #cbd5e1',
                outline: 'none',
                background: '#f8fafc'
              }}
            />
            {customGeminiKey && (
              <span style={{ fontSize: 11.5, color: '#16a34a', fontWeight: 600, whiteSpace: 'nowrap' }}>
                ✓ Key Active
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main 2-Column Grid */}
      <div className="studio-grid">
        {/* Left Card: Input & Auto-Generate */}
        <div className="studio-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 16, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={16} color="#0284c7" />
              <span>Paste Problem Description (ChatGPT / Gemini / Portal)</span>
            </h2>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setRawText(sampleDSPText)}
                style={{ fontSize: 11 }}
              >
                Sample DSP
              </button>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setRawText(sampleSPText)}
                style={{ fontSize: 11 }}
              >
                Sample SP
              </button>
            </div>
          </div>

          <textarea
            className="textarea-studio"
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste your past Infosys SP or DSP question from ChatGPT or Gemini here (including problem description, constraints, and sample cases)..."
            style={{ minHeight: 320 }}
          />

          <button
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={isGenerating}
            style={{ width: '100%', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <Sparkles size={16} />
            <span>{isGenerating ? 'Sanitizing & Synthesizing Question...' : 'Auto-Generate Code & Test Cases'}</span>
          </button>
        </div>

        {/* Right Card: Interactive Preview & Editor */}
        <div className="studio-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: 16, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle2 size={16} color="#10b981" />
              <span>Synthesized Question Specification</span>
            </h2>

            {generatedDraft && (
              <div className="studio-tab-bar" style={{ maxWidth: 420 }}>
                <button
                  className={`studio-tab-btn ${previewTab === 'preview' ? 'active' : ''}`}
                  onClick={() => setPreviewTab('preview')}
                >
                  <Eye size={13} />
                  <span>Preview</span>
                </button>
                <button
                  className={`studio-tab-btn ${previewTab === 'edit_content' ? 'active' : ''}`}
                  onClick={() => setPreviewTab('edit_content')}
                >
                  <Edit3 size={13} />
                  <span>Content</span>
                </button>
                <button
                  className={`studio-tab-btn ${previewTab === 'edit_testcases' ? 'active' : ''}`}
                  onClick={() => setPreviewTab('edit_testcases')}
                >
                  <Layers size={13} />
                  <span>Cases ({generatedDraft.sampleCases.length})</span>
                </button>
                <button
                  className={`studio-tab-btn ${previewTab === 'edit_solutions' ? 'active' : ''}`}
                  onClick={() => setPreviewTab('edit_solutions')}
                >
                  <FileCode size={13} />
                  <span>Solutions ({(generatedDraft.solutionApproaches || []).length})</span>
                </button>
              </div>
            )}
          </div>

          {generatedDraft ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* TAB 1: FORMATTED PREVIEW */}
              {previewTab === 'preview' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 380, paddingRight: 6 }}>
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Title</div>
                    <div style={{ fontSize: 17, fontWeight: 700, color: '#0f172a' }}>{generatedDraft.title}</div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`badge ${generatedDraft.role === 'SP' ? 'badge-sp' : 'badge-dsp'}`}>
                      Target: {generatedDraft.role}
                    </span>
                    <span className="badge badge-medium">
                      Diff: {generatedDraft.difficulty}
                    </span>
                    <span className="badge" style={{ background: '#f1f5f9', color: '#0284c7' }}>
                      {generatedDraft.score} Points
                    </span>
                    <span className="badge" style={{ background: '#f5f3ff', color: '#7c3aed', border: '1px solid #ddd6fe' }}>
                      ✨ {aiProviderBadge}
                    </span>
                    <span className="badge" style={{ background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0' }}>
                      ✓ Cleaned &amp; Standardized
                    </span>
                  </div>

                  {/* Clean Description */}
                  <div style={{ background: '#f8fafc', padding: '12px 14px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: '#0f172a', marginBottom: 6, textTransform: 'uppercase' }}>
                      Cleaned Problem Statement:
                    </div>
                    <div style={{ fontSize: 13, color: '#334155', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                      {generatedDraft.description}
                    </div>
                  </div>

                  {/* Input / Output Format */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7', marginBottom: 4, textTransform: 'uppercase' }}>Input Format</div>
                      <div style={{ fontSize: 12, color: '#475569', whiteSpace: 'pre-wrap' }}>{generatedDraft.inputFormat}</div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7', marginBottom: 4, textTransform: 'uppercase' }}>Output Format</div>
                      <div style={{ fontSize: 12, color: '#475569', whiteSpace: 'pre-wrap' }}>{generatedDraft.outputFormat}</div>
                    </div>
                  </div>

                  {/* Constraints */}
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 600, marginBottom: 4 }}>Constraints:</div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {generatedDraft.constraints.map((c, i) => (
                        <span key={i} style={{ background: '#f1f5f9', padding: '3px 8px', borderRadius: 4, fontSize: 12, color: '#334155', border: '1px solid #e2e8f0' }}>
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Test Cases Count */}
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Test Cases Summary:</div>
                    <div style={{ fontSize: 13, color: '#334155', display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
                        <span style={{ color: '#059669', fontWeight: 600 }}>{generatedDraft.sampleCases.length} Very Easy Sample Cases</span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>(Extracted from problem statement)</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }} />
                        <span style={{ color: '#d97706', fontWeight: 600 }}>{generatedDraft.hiddenCases.length} Hard Hidden Test Cases</span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>(Stress cases, 64-bit bounds, TLE edge limits)</span>
                      </div>
                    </div>
                  </div>

                  {/* Multi-approach solutions */}
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Solution Approaches:</div>
                    <div style={{ fontSize: 12.5, display: 'flex', gap: 12, marginTop: 4, flexWrap: 'wrap' }}>
                      {(generatedDraft.solutionApproaches || []).length > 0 ? (
                        (generatedDraft.solutionApproaches || []).map((app, i) => {
                          const hasCode = Object.values(app.code || {}).some(c => c && !c.includes('TODO: Write your code here'));
                          return (
                            <span
                              key={i}
                              style={{
                                color: hasCode ? '#059669' : '#d97706',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                              onClick={() => { setSolutionApproachIdx(i); setPreviewTab('edit_solutions'); }}
                              title="Click to view/edit this solution"
                            >
                              {hasCode ? '✓' : '⚠'} {app.name} ({app.timeComplexity})
                            </span>
                          );
                        })
                      ) : (
                        <span style={{ color: '#dc2626', fontWeight: 600 }}>
                          ⚠ No solutions attached yet — open the Solutions tab to generate or paste them.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: EDIT CONTENT FORM */}
              {previewTab === 'edit_content' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 380, paddingRight: 6 }}>
                  <div className="studio-field-group">
                    <label className="studio-field-label">Problem Title</label>
                    <input
                      type="text"
                      className="studio-input"
                      value={generatedDraft.title}
                      onChange={(e) => updateDraftField('title', e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                    <div className="studio-field-group">
                      <label className="studio-field-label">Role Target</label>
                      <select
                        className="studio-input"
                        value={generatedDraft.role}
                        onChange={(e) => updateDraftField('role', e.target.value as RoleTarget)}
                      >
                        <option value="DSP">DSP (Digital Specialist)</option>
                        <option value="SP">SP (Specialist Programmer)</option>
                      </select>
                    </div>

                    <div className="studio-field-group">
                      <label className="studio-field-label">Difficulty</label>
                      <select
                        className="studio-input"
                        value={generatedDraft.difficulty}
                        onChange={(e) => updateDraftField('difficulty', e.target.value as Difficulty)}
                      >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                        <option value="Very Hard">Very Hard</option>
                      </select>
                    </div>

                    <div className="studio-field-group">
                      <label className="studio-field-label">Points</label>
                      <input
                        type="number"
                        className="studio-input"
                        value={generatedDraft.score}
                        onChange={(e) => updateDraftField('score', parseInt(e.target.value) || 50)}
                      />
                    </div>
                  </div>

                  <div className="studio-field-group">
                    <div className="studio-field-label">
                      <span>Problem Description</span>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={handleAiCleanDescription}
                        style={{ fontSize: 11, padding: '2px 8px', display: 'flex', alignItems: 'center', gap: 4 }}
                        title="Re-run AI cleaner to standardize text"
                      >
                        <Wand2 size={12} />
                        <span>AI Re-clean</span>
                      </button>
                    </div>
                    <textarea
                      className="studio-textarea-edit"
                      rows={6}
                      value={generatedDraft.description}
                      onChange={(e) => updateDraftField('description', e.target.value)}
                    />
                  </div>

                  <div className="studio-field-group">
                    <label className="studio-field-label">Input Format</label>
                    <textarea
                      className="studio-textarea-edit"
                      rows={3}
                      value={generatedDraft.inputFormat}
                      onChange={(e) => updateDraftField('inputFormat', e.target.value)}
                    />
                  </div>

                  <div className="studio-field-group">
                    <label className="studio-field-label">Output Format</label>
                    <textarea
                      className="studio-textarea-edit"
                      rows={2}
                      value={generatedDraft.outputFormat}
                      onChange={(e) => updateDraftField('outputFormat', e.target.value)}
                    />
                  </div>

                  <div className="studio-field-group">
                    <div className="studio-field-label">
                      <span>Constraints</span>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={handleAddConstraint}
                        style={{ fontSize: 11, padding: '2px 8px' }}
                      >
                        <Plus size={12} />
                        <span>Add Constraint</span>
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {generatedDraft.constraints.map((c, i) => (
                        <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <input
                            type="text"
                            className="studio-input"
                            value={c}
                            onChange={(e) => handleUpdateConstraint(i, e.target.value)}
                          />
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => handleDeleteConstraint(i)}
                            style={{ padding: '6px 8px', color: '#ef4444' }}
                            title="Delete constraint"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: EDIT TEST CASES */}
              {previewTab === 'edit_testcases' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 380, paddingRight: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                      Sample Test Cases ({generatedDraft.sampleCases.length})
                    </div>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={handleAddSampleCase}
                      style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}
                    >
                      <Plus size={12} />
                      <span>Add Sample Case</span>
                    </button>
                  </div>

                  {generatedDraft.sampleCases.map((tc, idx) => (
                    <div key={tc.id || idx} className="studio-testcase-card">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#0284c7' }}>
                          Sample Case {idx + 1}
                        </span>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => handleDeleteSampleCase(idx)}
                          style={{ padding: '2px 6px', color: '#ef4444' }}
                          title="Delete case"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div>
                          <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Input:</label>
                          <textarea
                            className="studio-input"
                            rows={3}
                            value={tc.input}
                            onChange={(e) => handleUpdateSampleCase(idx, { input: e.target.value })}
                            style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Expected Output:</label>
                          <textarea
                            className="studio-input"
                            rows={3}
                            value={tc.expectedOutput}
                            onChange={(e) => handleUpdateSampleCase(idx, { expectedOutput: e.target.value })}
                            style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
                          />
                        </div>
                      </div>

                      <div>
                        <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>Explanation (Walkthrough):</label>
                        <input
                          type="text"
                          className="studio-input"
                          value={tc.explanation || ''}
                          onChange={(e) => handleUpdateSampleCase(idx, { explanation: e.target.value })}
                        />
                      </div>
                    </div>
                  ))}

                  <div style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12, color: '#64748b' }}>
                    <strong>Hidden Anti-Cheat Test Cases ({generatedDraft.hiddenCases.length}):</strong> Attached for comprehensive evaluation.
                  </div>
                </div>
              )}

              {/* TAB 4: EDIT SOLUTIONS (BRUTE FORCE, BETTER, OPTIMAL) */}
              {previewTab === 'edit_solutions' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 420, paddingRight: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                      Multi-Approach Solutions &amp; Editorial
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={handleGenerateSolutionsForDraft}
                      disabled={isGeneratingSolutions}
                      style={{ fontSize: 11.5, display: 'flex', alignItems: 'center', gap: 5 }}
                    >
                      {isGeneratingSolutions
                        ? <><Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /><span>Generating Solutions...</span></>
                        : <><Sparkles size={12} /><span>AI Generate Brute Force / Better / Optimal</span></>}
                    </button>
                  </div>

                  {/* Approach Selector Pills */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(generatedDraft.solutionApproaches || []).map((app, idx) => (
                      <button
                        key={idx}
                        className={`btn btn-sm ${solutionApproachIdx === idx ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setSolutionApproachIdx(idx)}
                        style={{ fontSize: 12 }}
                      >
                        {app.name}
                      </button>
                    ))}
                  </div>

                  {(() => {
                    const approaches = generatedDraft.solutionApproaches || [];
                    const activeApp = approaches[solutionApproachIdx];
                    if (!activeApp) return null;
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                          <div>
                            <label className="studio-field-label">Time Complexity</label>
                            <input
                              type="text"
                              className="studio-input"
                              value={activeApp.timeComplexity}
                              onChange={(e) => updateSolutionApproach(solutionApproachIdx, { timeComplexity: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="studio-field-label">Space Complexity</label>
                            <input
                              type="text"
                              className="studio-input"
                              value={activeApp.spaceComplexity}
                              onChange={(e) => updateSolutionApproach(solutionApproachIdx, { spaceComplexity: e.target.value })}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="studio-field-label">Approach Intuition / Explanation</label>
                          <textarea
                            className="studio-textarea-edit"
                            rows={2}
                            value={activeApp.explanation}
                            onChange={(e) => updateSolutionApproach(solutionApproachIdx, { explanation: e.target.value })}
                          />
                        </div>

                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                            <label className="studio-field-label" style={{ margin: 0 }}>Solution Code ({activeApp.name})</label>
                            <div style={{ display: 'flex', gap: 4 }}>
                              {(['python', 'java', 'cpp', 'javascript'] as ProgrammingLanguage[]).map(l => (
                                <button
                                  key={l}
                                  className={`btn btn-sm ${solutionLang === l ? 'btn-primary' : 'btn-outline'}`}
                                  onClick={() => setSolutionLang(l)}
                                  style={{ fontSize: 11, padding: '2px 8px' }}
                                >
                                  {l === 'python' ? 'Python' : l === 'java' ? 'Java' : l === 'cpp' ? 'C++' : 'JS'}
                                </button>
                              ))}
                            </div>
                          </div>
                          <textarea
                            className="studio-input"
                            rows={8}
                            value={activeApp.code?.[solutionLang] || ''}
                            onChange={(e) => updateSolutionCode(solutionApproachIdx, solutionLang, e.target.value)}
                            placeholder={`Paste complete ${solutionLang} solution for ${activeApp.name} approach...`}
                            style={{ fontFamily: 'var(--font-mono)', fontSize: 12, whiteSpace: 'pre' }}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  <div className="studio-field-group">
                    <label className="studio-field-label">Overall Editorial</label>
                    <textarea
                      className="studio-textarea-edit"
                      rows={3}
                      value={generatedDraft.editorial || ''}
                      onChange={(e) => updateDraftField('editorial', e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: 8, marginTop: 6, paddingTop: 10, borderTop: '1px solid #e2e8f0' }}>
                <button
                  className="btn btn-success"
                  onClick={handleSaveAndPublish}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                >
                  <CheckCircle2 size={15} />
                  <span>Publish to Question Bank</span>
                </button>

                <button
                  className="btn btn-primary"
                  onClick={() => onPreviewProblem(generatedDraft)}
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Eye size={15} />
                  <span>Preview in Practice Lab</span>
                </button>

                <button
                  className="btn btn-outline"
                  onClick={() => setGeneratedDraft(null)}
                  style={{ padding: '8px 12px' }}
                  title="Discard Draft"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#64748b' }}>
              <FileCode size={36} color="#94a3b8" style={{ margin: '0 auto 12px auto' }} />
              <div style={{ color: '#0f172a', fontWeight: 600 }}>No question synthesized yet.</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>
                Paste question text from ChatGPT or Gemini on the left and click "Auto-Generate".
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Active 4-Question Test Slot Manager */}
      <div className="studio-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: 18, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <SlidersHorizontal size={18} color="#0284c7" />
              <span>Configure Official 4-Question Wingspan Test Paper</span>
            </h2>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
              Select exactly 4 questions from your bank to serve as the active paper in the Wingspan Test Simulator ({activeTestIds.length}/4 selected).
            </p>
          </div>
          <span style={{ fontSize: 13, fontWeight: 700, color: activeTestIds.length === 4 ? '#059669' : '#d97706' }}>
            {activeTestIds.length === 4 ? '✓ 4-Question Slot Configured' : `Select ${4 - activeTestIds.length} more`}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 12, marginTop: 8 }}>
          {questions.map((q) => {
            const isSelected = activeTestIds.includes(q.id);
            const slotIndex = activeTestIds.indexOf(q.id);

            return (
              <div
                key={q.id}
                onClick={() => onLaunchInTestMode(q.id)}
                style={{
                  background: isSelected ? 'rgba(2, 132, 199, 0.08)' : '#f8fafc',
                  border: `1px solid ${isSelected ? '#0284c7' : '#e2e8f0'}`,
                  borderRadius: 8,
                  padding: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  transition: 'box-shadow 0.15s ease, border-color 0.15s ease'
                }}
                onMouseEnter={e => (e.currentTarget.style.boxShadow = '0 2px 10px rgba(2,132,199,0.15)')}
                onMouseLeave={e => (e.currentTarget.style.boxShadow = 'none')}
                title={`Click to open "${q.title}" in the Test Simulator`}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5, color: '#0f172a' }}>
                    {isSelected && <span style={{ color: '#0284c7', marginRight: 6 }}>[Slot Q{slotIndex + 1}]</span>}
                    {q.title}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    {q.role} • {q.difficulty} • {q.score} pts
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {/* [SIMILAR] badge */}
                  {(q as any).isSimilar && (
                    <span style={{
                      fontSize: 10,
                      fontWeight: 800,
                      background: '#fef3c7',
                      color: '#b45309',
                      border: '1px solid #fde68a',
                      padding: '2px 6px',
                      borderRadius: 4,
                      textTransform: 'uppercase',
                      letterSpacing: 0.4
                    }}>Similar</span>
                  )}
                  <button
                    className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                    onClick={(e) => { e.stopPropagation(); handleToggleTestSlot(q.id); }}
                    style={{ fontSize: 11, padding: '3px 8px' }}
                  >
                    {isSelected ? 'In Test Slot' : '+ Add to Test'}
                  </button>

                  {/* Generate Similar button — only for non-similar original questions */}
                  {!(q as any).isSimilar && (
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={(e) => { e.stopPropagation(); handleGenerateSimilar(q); }}
                      disabled={generatingSimilarFor === q.id}
                      title="Use AI to generate 2 similar practice questions"
                      style={{ fontSize: 11, padding: '3px 8px', display: 'flex', alignItems: 'center', gap: 4, color: '#7c3aed', borderColor: '#c4b5fd' }}
                    >
                      {generatingSimilarFor === q.id
                        ? <><Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /><span>Generating...</span></>
                        : <><Shuffle size={12} /><span>Gen Similar</span></>}
                    </button>
                  )}

                  <button
                    className="btn btn-outline btn-sm"
                    onClick={(e) => { e.stopPropagation(); handleEditExistingQuestion(q); }}
                    title="Edit Question & Solutions"
                    style={{ fontSize: 11, padding: '3px 8px', display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <Edit3 size={12} />
                    <span>Edit</span>
                  </button>

                  <button
                    className="btn btn-outline btn-sm"
                    onClick={(e) => { e.stopPropagation(); handleDelete(q.id); }}
                    title="Delete Question"
                    style={{ padding: '3px 6px', color: '#ef4444' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
