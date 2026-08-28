import React, { useEffect, useState } from 'react';
import { getStats, getDisputes, getDisputeDetails, markNotificationAsRead, translateText } from '../services/api';
import { Shield, Eye, Bell, Activity, RefreshCw, X, MapPin } from 'lucide-react';

export default function Dashboard({ client, onRefreshClient }) {
  const [stats, setStats] = useState(null);
  const [disputes, setDisputes] = useState([]);
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [disputeDetails, setDisputeDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Translation States
  const [targetLanguage, setTargetLanguage] = useState('English');
  const [translatedSummary, setTranslatedSummary] = useState(null);
  const [translatedOcrText, setTranslatedOcrText] = useState(null);
  const [translating, setTranslating] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const s = await getStats();
      const d = await getDisputes();
      setStats(s);
      setDisputes(d);
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [client]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    if (onRefreshClient) await onRefreshClient();
    setRefreshing(false);
  };

  const handleOpenDispute = async (id) => {
    try {
      setModalLoading(true);
      setSelectedDispute(id);
      const details = await getDisputeDetails(id);
      setDisputeDetails(details);
    } catch (e) {
      console.error('Failed to load dispute details:', e);
    } finally {
      setModalLoading(false);
    }
  };

  const handleCloseModal = () => {
    setSelectedDispute(null);
    setDisputeDetails(null);
    setTargetLanguage('English');
    setTranslatedSummary(null);
    setTranslatedOcrText(null);
  };

  const handleTranslate = async (lang) => {
    if (lang === 'English') {
      setTranslatedSummary(null);
      setTranslatedOcrText(null);
      setTargetLanguage('English');
      return;
    }
    try {
      setTranslating(true);
      setTargetLanguage(lang);
      const summ = await translateText(disputeDetails.dispute.summary, lang, disputeDetails.dispute.image_path);
      setTranslatedSummary(summ.translatedText);
      const ocr = await translateText(disputeDetails.dispute.raw_ocr_text, lang, disputeDetails.dispute.image_path);
      setTranslatedOcrText(ocr.translatedText);
    } catch (err) {
      console.error('Translation error:', err);
    } finally {
      setTranslating(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <div className="spinner"></div>
        <p style={{ color: 'var(--text-muted)' }}>Loading dispute monitoring metrics...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="header-container">
        <div>
          <h1 className="page-title">Disputes Dashboard</h1>
          <p className="page-subtitle">Real-time land and property dispute intelligence feed</p>
        </div>
        <button className="btn btn-secondary" onClick={handleRefresh} disabled={refreshing}>
          <RefreshCw size={16} className={refreshing ? 'spinner' : ''} />
          Refresh Feed
        </button>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="glass-card stat-card">
            <div className="stat-icon-wrapper">
              <Shield size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.totalProperties}</div>
              <div className="stat-label">Properties Monitored</div>
            </div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon-wrapper" style={{ color: 'var(--primary)' }}>
              <Activity size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.totalScannedPages}</div>
              <div className="stat-label">Newspaper Pages Scanned</div>
            </div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon-wrapper" style={{ color: 'var(--risk-high)' }}>
              <Shield size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.totalDisputesDetected}</div>
              <div className="stat-label">Disputes Identified</div>
            </div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon-wrapper" style={{ color: 'var(--risk-medium)' }}>
              <Bell size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.unreadNotifications}</div>
              <div className="stat-label">Active Matches / Alerts</div>
            </div>
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        {/* Main List */}
        <div className="glass-card">
          <div className="feed-header">
            <h2 className="section-title">Detected Dispute Notices</h2>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {disputes.length} records processed
            </span>
          </div>

          {disputes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              <p>No dispute notices detected yet.</p>
              <p style={{ fontSize: '0.85rem', marginTop: '8px' }}>Use the Ingestion Console to upload or scan regional newspapers.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {disputes.map((d) => (
                <div 
                  key={d.id} 
                  className={`glass-card alert-item ${d.is_dispute ? d.risk_level : 'LOW'}`}
                  style={{ cursor: 'pointer', padding: '16px' }}
                  onClick={() => handleOpenDispute(d.id)}
                >
                  <div className="alert-top">
                    <span className="alert-title" style={{ color: 'var(--text-main)' }}>
                      {d.publication_name} (Page {d.page_number})
                    </span>
                    {d.is_dispute === 1 ? (
                      <span className={`badge ${d.risk_level}`}>{d.risk_level} Priority</span>
                    ) : (
                      <span className="badge LOW" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', border: 'none' }}>Clean</span>
                    )}
                  </div>
                  <p className="alert-message" style={{ margin: '8px 0', fontSize: '0.88rem' }}>
                    {d.summary || 'General news notice - no land dispute indicators identified.'}
                  </p>
                  <div className="alert-meta">
                    <span>Published: {d.publish_date}</span>
                    <span>Processed: {new Date(d.created_at).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Activity logs */}
        <div className="glass-card" style={{ height: 'fit-content' }}>
          <h2 className="section-title" style={{ marginBottom: '20px' }}>System Logs</h2>
          {stats && stats.recentActivity && stats.recentActivity.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {stats.recentActivity.map((act, index) => (
                <div key={index} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <div className="activity-badge"></div>
                    <span style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                      {act.action.replace('_', ' ')}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-main)' }}>{act.details}</p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(act.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No system logs yet.</p>
          )}
        </div>
      </div>

      {/* Detail view Modal */}
      {selectedDispute && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" style={{ maxWidth: '900px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="section-title">Dispute Notice Verification</h2>
              <button 
                onClick={handleCloseModal} 
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={24} />
              </button>
            </div>
            
            {modalLoading || !disputeDetails ? (
              <div style={{ padding: '60px', display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: '12px' }}>
                <div className="spinner"></div>
                <p style={{ color: 'var(--text-muted)' }}>Extracting original OCR clipping text and AI audit logs...</p>
              </div>
            ) : (
              <div className="modal-body">
                {/* Multilingual Translation Bar */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255, 46, 147, 0.05)', padding: '10px 16px', borderRadius: 'var(--radius-md)', marginBottom: '16px', border: '1px dashed rgba(255, 46, 147, 0.2)' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '500', color: 'var(--text-muted)' }}>
                    🌐 Regional Language Translation (OCR & AI Summary)
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <select 
                      value={targetLanguage} 
                      onChange={(e) => handleTranslate(e.target.value)}
                      disabled={translating}
                      className="form-control"
                      style={{ width: '150px', padding: '6px 12px', fontSize: '0.85rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}
                    >
                      <option value="English">English (Original)</option>
                      <option value="Hindi">हिन्दी (Hindi)</option>
                      <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                      <option value="Marathi">मराठी (Marathi)</option>
                      <option value="Tamil">தமிழ் (Tamil)</option>
                      <option value="Telugu">తెలుగు (Telugu)</option>
                    </select>
                    {translating && <div className="spinner" style={{ width: '16px', height: '16px', borderSize: '2px' }}></div>}
                  </div>
                </div>

                <div className="details-split">
                  {/* Left Column: Image/Clipping */}
                  <div>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '12px' }}>Original Newspaper Reference</h3>
                    {disputeDetails.dispute.image_path ? (
                      <img 
                        src={disputeDetails.dispute.image_path} 
                        className="original-clipping-img" 
                        alt="Newspaper Clipping" 
                      />
                    ) : (
                      <div style={{ background: 'rgba(0,0,0,0.3)', height: '220px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-md)' }}>
                        <p style={{ color: 'var(--text-muted)' }}>Reference clipping image not loaded.</p>
                      </div>
                    )}
                    
                    <div style={{ marginTop: '16px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                      <h4 style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '8px' }}>Metadata</h4>
                      <p style={{ fontSize: '0.85rem' }}><strong>Source:</strong> {disputeDetails.dispute.publication_name} (Page {disputeDetails.dispute.page_number})</p>
                      <p style={{ fontSize: '0.85rem' }}><strong>Edition:</strong> {disputeDetails.dispute.edition_name || 'N/A'}</p>
                      <p style={{ fontSize: '0.85rem' }}><strong>Publication Date:</strong> {disputeDetails.dispute.publish_date}</p>
                      <p style={{ fontSize: '0.85rem' }}><strong>Ingestion Method:</strong> {disputeDetails.dispute.source}</p>
                    </div>
                  </div>

                  {/* Right Column: AI Analysis */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <h3 style={{ fontSize: '0.95rem', fontWeight: '600' }}>AI Assistant Interpretation</h3>
                        <span className={`badge ${disputeDetails.dispute.risk_level}`}>
                          {disputeDetails.dispute.risk_level} Priority ({Math.round(disputeDetails.dispute.risk_score)} pts)
                        </span>
                      </div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-main)', background: 'rgba(255, 46, 147, 0.05)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255, 46, 147, 0.1)' }}>
                        {translatedSummary || disputeDetails.dispute.summary}
                      </p>
                    </div>

                    <div>
                      <h3 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '8px' }}>Extracted Entities</h3>
                      {disputeDetails.entities.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No legal property entities extracted.</p>
                      ) : (
                        <div className="entities-container">
                          {disputeDetails.entities.map((ent) => (
                            <div className="entity-pill" key={ent.id}>
                              <span className="entity-pill-label">{ent.entity_type}</span>
                              <span style={{ fontWeight: '600' }}>{ent.entity_value}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {disputeDetails.matches.length > 0 && (
                      <div style={{ background: 'rgba(244, 63, 94, 0.04)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(244,63,94,0.15)' }}>
                        <h3 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#fda4af', marginBottom: '8px' }}>Matched Monitored Properties</h3>
                        {disputeDetails.matches.map((m) => (
                          <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.88rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <MapPin size={14} color="#fda4af" />
                              <strong style={{ color: 'var(--text-main)' }}>Survey No. {m.survey_number}</strong>
                              <span>({m.village} Village, {m.district} District)</span>
                            </div>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', paddingLeft: '20px' }}>
                              Match Class: <strong>{m.match_type.replace(/_/g, ' ')}</strong> (Confidence: {(m.match_confidence*100).toFixed(0)}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <div>
                      <h3 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '8px' }}>Raw OCR Text</h3>
                      <div className="ocr-text-box">
                        {translatedOcrText || disputeDetails.dispute.raw_ocr_text}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={handleCloseModal}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
