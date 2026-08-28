import React, { useState } from 'react';
import { ingestNewspaper } from '../services/api';
import { Play, UploadCloud, ShieldAlert, Cpu, CheckCircle2, AlertTriangle, Terminal } from 'lucide-react';

export default function IngestionConsole() {
  const [sampleName, setSampleName] = useState('page_varthur_court.jpg');
  const [file, setFile] = useState(null);
  const [customMetadata, setCustomMetadata] = useState({
    publicationName: 'The Bangalore Chronicle',
    editionName: 'East Edition',
    publishDate: new Date().toISOString().split('T')[0],
    pageNumber: '1',
    language: 'English'
  });

  const [processing, setProcessing] = useState(false);
  const [logs, setLogs] = useState([]);
  
  // Pipeline Steps status: 'idle' | 'running' | 'success' | 'failed'
  const [pipelineSteps, setPipelineSteps] = useState({
    acquisition: 'idle',
    ocr: 'idle',
    nlp: 'idle',
    matching: 'idle',
    risk: 'idle',
    notify: 'idle'
  });

  const samples = [
    { value: 'page_varthur_court.jpg', label: 'Bengaluru East Court Notice (Survey #104/A - Varthur)', details: 'Simulates a formal court order published in regional news.' },
    { value: 'page_whitefield_dispute.jpg', label: 'Revenue Department Sale Ban Alert (Survey #220 - Whitefield)', details: 'Simulates official government notification halting land transactions.' },
    { value: 'page_general_news.jpg', label: 'Bengaluru Weather Column (Negative Test - Sports/Weather)', details: 'Simulates regular column content that should be categorized as clean.' }
  ];

  const handleMetadataChange = (key, value) => {
    setCustomMetadata(prev => ({ ...prev, [key]: value }));
  };

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { timestamp, message, type }]);
  };

  const triggerIngestion = async (e) => {
    e.preventDefault();
    if (processing) return;

    setProcessing(true);
    setLogs([]);
    
    // Reset steps
    setPipelineSteps({
      acquisition: 'running',
      ocr: 'idle',
      nlp: 'idle',
      matching: 'idle',
      risk: 'idle',
      notify: 'idle'
    });

    addLog('🚀 Newspaper Page Ingestion triggered.', 'info');

    const formData = new FormData();
    if (file) {
      formData.append('file', file);
      addLog(`Uploading custom file: ${file.name}`, 'info');
    } else {
      formData.append('sampleName', sampleName);
      const sampleObj = samples.find(s => s.value === sampleName);
      addLog(`Running pipeline with sample: ${sampleObj.label}`, 'info');
    }

    formData.append('publicationName', customMetadata.publicationName);
    formData.append('editionName', customMetadata.editionName);
    formData.append('publishDate', customMetadata.publishDate);
    formData.append('pageNumber', customMetadata.pageNumber);
    formData.append('language', customMetadata.language);

    try {
      // 1. Acquisition
      addLog('Step 1/6: Registering newspaper edition details in SQLite...', 'info');
      
      // Simulate pipeline speed increments for high-fidelity micro UX
      await new Promise(r => setTimeout(r, 800));
      setPipelineSteps(prev => ({ ...prev, acquisition: 'success', ocr: 'running' }));
      
      // 2. OCR
      addLog('Step 2/6: Extracting text & character layouts via OCR Service...', 'info');
      await new Promise(r => setTimeout(r, 900));
      setPipelineSteps(prev => ({ ...prev, ocr: 'success', nlp: 'running' }));

      // 3. AI / NLP
      addLog('Step 3/6: Sending tokens to AI model for classification & entity extraction...', 'info');
      
      const response = await ingestNewspaper(formData);
      
      await new Promise(r => setTimeout(r, 600));
      setPipelineSteps(prev => ({ ...prev, nlp: 'success', matching: 'running' }));

      addLog(`AI Analysis Completed. isDispute = ${response.isDispute ? 'YES' : 'NO'}.`, response.isDispute ? 'warning' : 'success');
      if (response.summary) {
        addLog(`AI Summary: "${response.summary}"`, 'info');
      }

      // 4. Matching
      addLog('Step 4/6: Checking extracted entities against portfolios...', 'info');
      await new Promise(r => setTimeout(r, 800));
      setPipelineSteps(prev => ({ ...prev, matching: 'success', risk: 'running' }));

      const matchCount = response.matches ? response.matches.length : 0;
      addLog(`Portfolio Matching finished. Matches detected: ${matchCount}`, matchCount > 0 ? 'warning' : 'success');

      // 5. Risk Assessment
      addLog('Step 5/6: Calculating priority risk scores (0-100)...', 'info');
      await new Promise(r => setTimeout(r, 700));
      setPipelineSteps(prev => ({ ...prev, risk: 'success', notify: 'running' }));

      if (matchCount > 0) {
        response.matches.forEach(m => {
          addLog(`Match found for Property ID ${m.propertyId}! Score: ${m.riskScore} (${m.riskLevel})`, 'warning');
        });
      }

      // 6. Notification Alert Dispatch
      addLog('Step 6/6: Activating client notifications...', 'info');
      await new Promise(r => setTimeout(r, 600));
      setPipelineSteps(prev => ({ ...prev, notify: 'success' }));

      if (matchCount > 0) {
        addLog('🎉 Pipeline complete: Notifications dispatched to client dashboard.', 'success');
      } else {
        addLog('🎉 Pipeline complete: No monitored property matches found.', 'success');
      }

    } catch (err) {
      console.error(err);
      addLog(`❌ Pipeline Failed: ${err.message}`, 'error');
      // Mark current running step as failed
      setPipelineSteps(prev => {
        const updated = { ...prev };
        Object.keys(updated).forEach(k => {
          if (updated[k] === 'running') updated[k] = 'failed';
        });
        return updated;
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div>
      <div className="header-container">
        <div>
          <h1 className="page-title">Ingestion Console</h1>
          <p className="page-subtitle">Feed newspaper contents into the land dispute extraction engine</p>
        </div>
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {/* Left Column - Ingestion Controls */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <h2 className="section-title" style={{ marginBottom: '8px' }}>Scan Newspaper Content</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Choose a preset regional newspaper clipping to simulate, or upload a custom local image.
            </p>
          </div>

          <form onSubmit={triggerIngestion} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Scan Option</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="ingestType" 
                    checked={file === null} 
                    onChange={() => setFile(null)} 
                  />
                  <span>Select from Preloaded Indian Newspaper Clippings</span>
                </label>
                
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="ingestType" 
                    checked={file !== null} 
                    onChange={() => setFile(file || true)} 
                  />
                  <span>Upload Custom Clipping File (PNG/JPG)</span>
                </label>
              </div>
            </div>

            {file === null ? (
              <div className="form-group">
                <label className="form-label">Preloaded Newspaper Pages</label>
                <select 
                  className="form-control" 
                  value={sampleName} 
                  onChange={(e) => setSampleName(e.target.value)}
                  disabled={processing}
                >
                  {samples.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                  {samples.find(s => s.value === sampleName)?.details}
                </p>
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Clipping File</label>
                <div 
                  className="upload-zone"
                  onClick={() => document.getElementById('clipping-file').click()}
                >
                  <UploadCloud size={32} color="var(--text-muted)" />
                  {file && file.name ? (
                    <div>
                      <p style={{ fontWeight: '600' }}>{file.name}</p>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Click to replace file</p>
                    </div>
                  ) : (
                    <div>
                      <p style={{ fontWeight: '500' }}>Click to Browse File</p>
                      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Supports PNG, JPG, or PDF</p>
                    </div>
                  )}
                  <input 
                    type="file" 
                    id="clipping-file" 
                    style={{ display: 'none' }} 
                    accept="image/*"
                    onChange={(e) => setFile(e.target.files[0])}
                    disabled={processing}
                  />
                </div>
              </div>
            )}

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Newspaper Metadata Settings
              </h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Publication Name</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={customMetadata.publicationName}
                    onChange={(e) => handleMetadataChange('publicationName', e.target.value)}
                    disabled={processing}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Edition / Hobli</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={customMetadata.editionName}
                    onChange={(e) => handleMetadataChange('editionName', e.target.value)}
                    disabled={processing}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Publish Date</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    value={customMetadata.publishDate}
                    onChange={(e) => handleMetadataChange('publishDate', e.target.value)}
                    disabled={processing}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Page Number</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    value={customMetadata.pageNumber}
                    onChange={(e) => handleMetadataChange('pageNumber', e.target.value)}
                    disabled={processing}
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={processing || (file === true)} // disabled if custom file selected but empty
              style={{ marginTop: '8px', opacity: processing ? 0.6 : 1 }}
            >
              <Play size={16} />
              {processing ? 'Processing Pipeline...' : 'Start Pipeline Scan'}
            </button>
          </form>
        </div>

        {/* Right Column - Pipeline Status & Logs */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <h2 className="section-title" style={{ marginBottom: '8px' }}>Pipeline Status Tracker</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
              Monitor execution states of the core backend scanning pipeline.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Step 1: Ingestion */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className={`activity-badge ${pipelineSteps.acquisition === 'running' ? 'pulsing' : ''}`} style={{ background: pipelineSteps.acquisition === 'success' ? 'var(--risk-low)' : pipelineSteps.acquisition === 'failed' ? 'var(--risk-high)' : 'var(--text-muted)' }}></div>
                <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>1. Acquisition & Registration</span>
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: '600', color: pipelineSteps.acquisition === 'success' ? 'var(--risk-low)' : 'var(--text-muted)' }}>
                {pipelineSteps.acquisition.toUpperCase()}
              </span>
            </div>

            {/* Step 2: OCR */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className={`activity-badge ${pipelineSteps.ocr === 'running' ? 'pulsing' : ''}`} style={{ background: pipelineSteps.ocr === 'success' ? 'var(--risk-low)' : pipelineSteps.ocr === 'failed' ? 'var(--risk-high)' : 'var(--text-muted)' }}></div>
                <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>2. OCR Text Extraction</span>
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: '600', color: pipelineSteps.ocr === 'success' ? 'var(--risk-low)' : 'var(--text-muted)' }}>
                {pipelineSteps.ocr.toUpperCase()}
              </span>
            </div>

            {/* Step 3: NLP */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className={`activity-badge ${pipelineSteps.nlp === 'running' ? 'pulsing' : ''}`} style={{ background: pipelineSteps.nlp === 'success' ? 'var(--risk-low)' : pipelineSteps.nlp === 'failed' ? 'var(--risk-high)' : 'var(--text-muted)' }}></div>
                <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>3. AI Land Dispute Classifier</span>
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: '600', color: pipelineSteps.nlp === 'success' ? 'var(--risk-low)' : 'var(--text-muted)' }}>
                {pipelineSteps.nlp.toUpperCase()}
              </span>
            </div>

            {/* Step 4: Matching */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className={`activity-badge ${pipelineSteps.matching === 'running' ? 'pulsing' : ''}`} style={{ background: pipelineSteps.matching === 'success' ? 'var(--risk-low)' : pipelineSteps.matching === 'failed' ? 'var(--risk-high)' : 'var(--text-muted)' }}></div>
                <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>4. Portfolio Match Check</span>
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: '600', color: pipelineSteps.matching === 'success' ? 'var(--risk-low)' : 'var(--text-muted)' }}>
                {pipelineSteps.matching.toUpperCase()}
              </span>
            </div>

            {/* Step 5: Risk Assessment */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className={`activity-badge ${pipelineSteps.risk === 'running' ? 'pulsing' : ''}`} style={{ background: pipelineSteps.risk === 'success' ? 'var(--risk-low)' : pipelineSteps.risk === 'failed' ? 'var(--risk-high)' : 'var(--text-muted)' }}></div>
                <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>5. Risk Scoring valuation</span>
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: '600', color: pipelineSteps.risk === 'success' ? 'var(--risk-low)' : 'var(--text-muted)' }}>
                {pipelineSteps.risk.toUpperCase()}
              </span>
            </div>

            {/* Step 6: Dispatch */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: 'rgba(0,0,0,0.15)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className={`activity-badge ${pipelineSteps.notify === 'running' ? 'pulsing' : ''}`} style={{ background: pipelineSteps.notify === 'success' ? 'var(--risk-low)' : pipelineSteps.notify === 'failed' ? 'var(--risk-high)' : 'var(--text-muted)' }}></div>
                <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>6. Client Alerts Dispatch</span>
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: '600', color: pipelineSteps.notify === 'success' ? 'var(--risk-low)' : 'var(--text-muted)' }}>
                {pipelineSteps.notify.toUpperCase()}
              </span>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <Terminal size={16} color="var(--risk-low)" />
              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Pipeline Console Output
              </span>
            </div>
            
            <div className="pipeline-logs">
              {logs.length === 0 ? (
                <span style={{ color: '#475569' }}>Idle. Trigger scan pipeline to view logs.</span>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className={`log-entry ${log.type}`}>
                    <span style={{ color: '#475569', marginRight: '8px' }}>[{log.timestamp}]</span>
                    <span style={{ 
                      color: log.type === 'error' ? 'var(--risk-high)' : 
                             log.type === 'warning' ? '#fde047' : 
                             log.type === 'success' ? 'var(--risk-low)' : '#10b981' 
                    }}>
                      {log.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
