// client/src/components/AiAssistantPanel.jsx
import React from 'react';

/**
 * Natural language AI assistant panel for extracting experimental requirements,
 * matching catalogue items, and drafting project access applications.
 */
export function AiAssistantPanel({
  show,
  projectPrompt,
  setProjectPrompt,
  aiPromptError,
  aiAnalyzing,
  aiAnalysisResult,
  onAiAnalyze,
  onUseAiDraft
}) {
  if (!show) return null;

  return (
    <div id="ai-assistant-panel" className="card" style={{ marginBottom: '1.5rem', backgroundColor: '#f0fdf4', borderColor: '#86efac' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
        <span style={{ fontSize: '1.4rem' }} aria-hidden="true">🤖</span>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#065f46' }}>
          LabLink AI Project Assistant
        </h2>
      </div>
      <p style={{ fontSize: '0.9rem', color: '#166534', marginBottom: '1rem', lineHeight: '1.4' }}>
        Describe your scientific experiment or capstone goals in natural language. Our assistant extracts requirements, matches catalogue items, checks access policies, and generates an application draft.
      </p>

      <form onSubmit={onAiAnalyze} noValidate>
        <div className="form-group">
          <label htmlFor="ai-project-input" className="form-label" style={{ color: '#065f46' }}>
            Describe your research objective: <span className="required-star">*</span>
          </label>
          <textarea
            id="ai-project-input"
            rows="3"
            className="form-textarea"
            placeholder="e.g., I need to train a vision model on high-resolution drone imagery and synthesize low-latency FPGA accelerators for edge deployment..."
            value={projectPrompt}
            onChange={(e) => setProjectPrompt(e.target.value)}
            aria-required="true"
            aria-invalid={!!aiPromptError}
            aria-describedby={aiPromptError ? 'ai-project-error' : undefined}
          />
          {aiPromptError && (
            <div id="ai-project-error" className="form-error" role="alert">
              ⚠ {aiPromptError}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="submit"
            className="btn btn-primary"
            style={{ backgroundColor: '#059669' }}
            disabled={aiAnalyzing}
          >
            {aiAnalyzing ? 'Analyzing Requirements...' : '✨ Match Equipment & Draft Request'}
          </button>
          {aiAnalysisResult && (
            <span
              className="status-badge"
              style={{
                backgroundColor: aiAnalysisResult.aiUsed ? '#dbeafe' : '#fef3c7',
                color: aiAnalysisResult.aiUsed ? '#1e40af' : '#92400e',
                borderColor: aiAnalysisResult.aiUsed ? '#93c5fd' : '#fcd34d'
              }}
            >
              {aiAnalysisResult.aiUsed ? '✓ Powered by Gemini AI (aiUsed: true)' : '⚡ Rule-Based Keyword Matcher (aiUsed: false)'}
            </span>
          )}
        </div>
      </form>

      {/* AI Recommendations Output */}
      {aiAnalysisResult && (
        <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid #bbf7d0' }}>
          <div style={{ marginBottom: '1rem' }}>
            <strong style={{ fontSize: '0.9rem', color: '#065f46' }}>Extracted Technical Requirements:</strong>
            <ul style={{ listStyle: 'disc', paddingLeft: '1.25rem', marginTop: '0.25rem', fontSize: '0.85rem', color: '#166534' }}>
              {aiAnalysisResult.requirements?.map((req, i) => (
                <li key={i}>{req}</li>
              ))}
            </ul>
          </div>

          <strong style={{ fontSize: '0.9rem', color: '#065f46', display: 'block', marginBottom: '0.5rem' }}>
            Recommended Catalogue Equipment & Policy Eligibility:
          </strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.75rem', marginBottom: '1rem' }}>
            {aiAnalysisResult.recommendations?.map((rec) => {
              const isEligible = rec.isEligible;
              const isMaintenance = rec.eligibilityStatus === 'unavailable';
              const badgeClass = isEligible ? 'available' : isMaintenance ? 'maintenance' : 'in-use';

              return (
                <div key={rec.equipmentId} style={{ backgroundColor: '#ffffff', border: '1px solid #86efac', borderRadius: '4px', padding: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem' }}>
                    <span className="dept-tag">{rec.department}</span>
                    <span className={`status-badge ${badgeClass}`}>
                      {rec.eligibilityStatus.toUpperCase()}
                    </span>
                  </div>
                  <strong style={{ fontSize: '0.95rem', color: '#0f172a', display: 'block' }}>{rec.equipmentName}</strong>
                  <p style={{ fontSize: '0.85rem', color: '#334155', margin: '0.35rem 0' }}>
                    <strong>Reason:</strong> {rec.reason}
                  </p>
                  {rec.alternative && (
                    <p style={{ fontSize: '0.8rem', color: '#475569', backgroundColor: '#f8fafc', padding: '0.35rem', borderRadius: '3px' }}>
                      🔄 <strong>Alternative:</strong> {rec.alternative.equipmentName} ({rec.alternative.department}) — {rec.alternative.reason}
                    </p>
                  )}
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem' }}>
                    <strong>Policy:</strong> {rec.policySummary}
                  </div>
                  {rec.policyReasons?.length > 0 && !isEligible && (
                    <div style={{ fontSize: '0.75rem', color: '#b91c1c', marginTop: '0.25rem' }}>
                      ⚠ {rec.policyReasons.join(' ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Draft Request Action */}
          {aiAnalysisResult.draftRequest && (
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #86efac', borderRadius: '4px', padding: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, textTransform: 'uppercase' }}>Generated Application Draft</span>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>{aiAnalysisResult.draftRequest.projectTitle}</h3>
                <p style={{ fontSize: '0.8rem', color: '#475569' }}>
                  Target Instrument: <strong>{aiAnalysisResult.draftRequest.equipmentName || aiAnalysisResult.draftRequest.equipmentId}</strong>
                </p>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onUseAiDraft(aiAnalysisResult.draftRequest)}
              >
                📝 Use this draft
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
