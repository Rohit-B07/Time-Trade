import { useState } from 'react';
import { Bot, AlertCircle, CheckCircle2, Clock, HelpCircle, ChevronDown, ChevronUp, ShieldAlert, Sparkles, RefreshCw } from 'lucide-react';
import './AiAnalysisBadge.css';

export default function AiAnalysisBadge({ analysis, onAnalyze, analyzing = false }) {
  const [expanded, setExpanded] = useState(false);

  // 1. If currently analyzing
  if (analysis?.status === 'analyzing' || analyzing) {
    return (
      <div className="ai-badge-wrap">
        <span className="ai-badge ai-badge--analyzing">
          <Clock size={13} className="spin-icon" />
          <span>Evaluating topical match...</span>
        </span>
      </div>
    );
  }

  // 2. If no analysis record yet or idle
  if (!analysis || analysis.status === 'not_analyzed') {
    return (
      <div className="ai-badge-wrap">
        <span className="ai-badge ai-badge--idle" title="AI Certificate Relevance Analysis is ready">
          <Bot size={13} />
          <span>AI Analysis: Ready</span>
        </span>
        {onAnalyze && (
          <button
            type="button"
            className="ai-analyze-btn"
            onClick={onAnalyze}
            disabled={analyzing}
          >
            <Sparkles size={12} />
            Check Relevance with AI
          </button>
        )}
      </div>
    );
  }

  // 3. If Gemini key is missing in Supabase Secrets
  if (analysis.status === 'unconfigured' || analysis.configured === false || analysis.error?.includes('_NOT_CONFIGURED')) {
    return (
      <div className="ai-badge-wrap">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span
            className="ai-badge ai-badge--unconfigured"
            title="Gemini API key missing in Supabase Edge Function secrets"
            onClick={() => setExpanded(!expanded)}
            style={{ cursor: 'pointer' }}
          >
            <Bot size={13} />
            <AlertCircle size={13} />
            <span>AI Relevance: Key Missing</span>
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </span>
          {onAnalyze && (
            <button
              type="button"
              className="ai-analyze-btn"
              onClick={onAnalyze}
              disabled={analyzing}
              title="Retry analysis after adding key"
            >
              <RefreshCw size={11} />
              Retry Analysis
            </button>
          )}
        </div>

        {expanded && (
          <div className="ai-analysis-card card">
            <div className="ai-analysis-card__header">
              <HelpCircle size={15} className="text-warning" />
              <strong>Gemini API Key Not Configured</strong>
            </div>
            <p className="ai-analysis-card__desc">
              The Edge Function requires <code>GEMINI_API_KEY</code> to evaluate certificate topical relevance.
            </p>
            <div className="ai-analysis-card__notice">
              Add <code>GEMINI_API_KEY</code> to Supabase Secrets (via Dashboard: Project Settings &gt; Edge Functions &gt; Secrets, or via CLI: <code>npx supabase secrets set GEMINI_API_KEY=...</code>), then click <strong>Retry Analysis</strong>.
            </div>
          </div>
        )}
      </div>
    );
  }

  // 4. If request failed or returned an error
  if (analysis.status === 'failed' || (analysis.error && !analysis.match_verdict)) {
    return (
      <div className="ai-badge-wrap">
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span
            className="ai-badge ai-badge--error"
            title="Analysis request error"
            onClick={() => setExpanded(!expanded)}
            style={{ cursor: 'pointer' }}
          >
            <Bot size={13} />
            <AlertCircle size={13} />
            <span>AI Relevance: Request Error</span>
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </span>
          {onAnalyze && (
            <button
              type="button"
              className="ai-analyze-btn"
              onClick={onAnalyze}
              disabled={analyzing}
              title="Retry analysis"
            >
              <RefreshCw size={11} />
              Retry
            </button>
          )}
        </div>

        {expanded && (
          <div className="ai-analysis-card card">
            <div className="ai-analysis-card__header">
              <ShieldAlert size={15} className="text-danger" />
              <strong>Analysis Error Details</strong>
            </div>
            <p className="ai-analysis-card__desc" style={{ color: '#dc2626' }}>
              {analysis.error || 'Failed to complete analysis request.'}
            </p>
            {analysis.details && (
              <pre style={{ fontSize: '11px', background: 'rgba(0,0,0,0.04)', padding: '6px', borderRadius: '4px', overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
                {typeof analysis.details === 'string' ? analysis.details : JSON.stringify(analysis.details, null, 2)}
              </pre>
            )}
          </div>
        )}
      </div>
    );
  }

  // 5. Completed structured verdict: ai_matched, needs_review, or not_matched
  const verdict = analysis.match_verdict;
  const isMatched = verdict === 'ai_matched';
  const isNeedsReview = verdict === 'needs_review';

  const badgeClass = isMatched
    ? 'ai-badge--matched'
    : isNeedsReview
    ? 'ai-badge--review'
    : 'ai-badge--not-matched';

  const score = typeof analysis.relevance_score === 'number'
    ? analysis.relevance_score
    : typeof analysis.confidence_score === 'number'
    ? analysis.confidence_score
    : isMatched
    ? 90
    : isNeedsReview
    ? 60
    : 20;

  const label = isMatched
    ? `AI Relevance: Matched (${score}%)`
    : isNeedsReview
    ? `AI Relevance: Needs Review (${score}%)`
    : `AI Relevance: Topics Unmatched (${score}%)`;

  const icon = isMatched ? (
    <CheckCircle2 size={13} />
  ) : isNeedsReview ? (
    <AlertCircle size={13} />
  ) : (
    <ShieldAlert size={13} />
  );

  return (
    <div className="ai-badge-wrap">
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <span
          className={`ai-badge ${badgeClass}`}
          onClick={() => setExpanded(!expanded)}
          style={{ cursor: 'pointer' }}
          title="Click to view extracted certificate metadata & relevance breakdown"
        >
          <Bot size={13} />
          {icon}
          <span>{label}</span>
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </span>

        {onAnalyze && (
          <button
            type="button"
            className="ai-analyze-btn"
            onClick={onAnalyze}
            disabled={analyzing}
            title="Re-run AI certificate relevance check"
          >
            <RefreshCw size={11} />
            Re-check
          </button>
        )}
      </div>

      {expanded && (
        <div className="ai-analysis-card card">
          <div className="ai-analysis-card__header" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Bot size={16} />
              <strong>AI Certificate Topical Relevance Report</strong>
            </div>
            <span className={`ai-score-pill ${badgeClass}`}>{score}% Match</span>
          </div>

          {/* Alignment Comparison: Selected Skill vs Detected Course Title */}
          <div className="ai-alignment-comparison">
            <div className="ai-alignment-row">
              <span className="ai-meta-label">Selected Tutoring Skill:</span>
              <span className="ai-alignment-value ai-alignment-value--skill">
                {analysis.selected_skill || 'Tutoring Skill'}
              </span>
            </div>
            <div className="ai-alignment-row">
              <span className="ai-meta-label">Detected Course Title:</span>
              <span className="ai-alignment-value ai-alignment-value--course">
                {analysis.detected_course_title || analysis.certificate_metadata?.title || 'Unknown Title'}
              </span>
            </div>
          </div>

          {/* Relevance Score Bar */}
          <div className="ai-score-bar-wrap">
            <div className="ai-score-bar-track">
              <div
                className={`ai-score-bar-fill ${badgeClass}`}
                style={{ width: `${Math.max(4, Math.min(100, score))}%` }}
              />
            </div>
          </div>

          {/* Metadata Grid */}
          {analysis.certificate_metadata && (
            <div className="ai-metadata-grid">
              <div className="ai-meta-item">
                <span className="ai-meta-label">Issuer:</span>
                <span className="ai-meta-value">{analysis.certificate_metadata.issuer || 'Academic Platform'}</span>
              </div>
              <div className="ai-meta-item">
                <span className="ai-meta-label">Recipient:</span>
                <span className="ai-meta-value">{analysis.certificate_metadata.recipient || 'Student'}</span>
              </div>
              {analysis.certificate_metadata.issue_date && (
                <div className="ai-meta-item">
                  <span className="ai-meta-label">Issue Date:</span>
                  <span className="ai-meta-value">{analysis.certificate_metadata.issue_date}</span>
                </div>
              )}
              {analysis.certificate_metadata.certificate_id && analysis.certificate_metadata.certificate_id !== 'None' && (
                <div className="ai-meta-item">
                  <span className="ai-meta-label">Credential ID:</span>
                  <span className="ai-meta-value">{analysis.certificate_metadata.certificate_id}</span>
                </div>
              )}
              {analysis.certificate_metadata.topics && analysis.certificate_metadata.topics.length > 0 && (
                <div className="ai-meta-item" style={{ gridColumn: 'span 2' }}>
                  <span className="ai-meta-label">Extracted Curriculum Topics:</span>
                  <div className="ai-topics-tags">
                    {analysis.certificate_metadata.topics.map((t, i) => (
                      <span key={i} className="ai-topic-tag">{t}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Extracted Certificate Evidence Quote */}
          {(analysis.evidence?.raw_evidence_snippet || analysis.certificate_metadata?.evidence_text) && (
            <div className="ai-evidence-box">
              <span className="ai-meta-label">Extracted Certificate Evidence:</span>
              <p className="ai-evidence-text">
                "{analysis.evidence?.raw_evidence_snippet || analysis.certificate_metadata?.evidence_text}"
              </p>
            </div>
          )}

          {/* Relevance Explanation & Assessment */}
          {(analysis.explanation || analysis.relevance_reason) && (
            <p className="ai-analysis-reason">
              <strong>Relevance Assessment:</strong> {analysis.explanation || analysis.relevance_reason}
            </p>
          )}

          <div className="ai-analysis-disclaimer">
            <ShieldAlert size={13} />
            <span>
              <strong>Crucial Notice:</strong> {analysis.limitations || 'Relevance analysis checks topical alignment with the taught skill based on discernible document text. It does not authenticate official institutional accreditation or certificate authenticity.'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
