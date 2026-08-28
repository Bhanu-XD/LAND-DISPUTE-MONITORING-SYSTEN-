import React, { useEffect, useState } from 'react';
import { getProperties, addProperty, deleteProperty } from '../services/api';
import { Plus, Trash2, MapPin, Layers, Info } from 'lucide-react';

export default function Properties({ client, onRefreshClient }) {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState('');
  
  // Form State
  const [surveyNumber, setSurveyNumber] = useState('');
  const [propertyNumber, setPropertyNumber] = useState('');
  const [village, setVillage] = useState('');
  const [taluk, setTaluk] = useState('');
  const [district, setDistrict] = useState('');
  const [state, setState] = useState('Karnataka');
  const [coords, setCoords] = useState('');
  const [identifiers, setIdentifiers] = useState('');

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const props = await getProperties();
      setProperties(props);
    } catch (e) {
      console.error('Failed to fetch properties:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProperties();
  }, [client]);

  const handleOpenModal = () => {
    setError('');
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    // Reset Form
    setSurveyNumber('');
    setPropertyNumber('');
    setVillage('');
    setTaluk('');
    setDistrict('');
    setCoords('');
    setIdentifiers('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const newProp = {
      client_id: client ? client.id : 1,
      survey_number: surveyNumber,
      property_number: propertyNumber,
      village,
      taluk,
      district,
      state,
      location_coords: coords,
      identifiers
    };

    try {
      await addProperty(newProp);
      await fetchProperties();
      if (onRefreshClient) await onRefreshClient();
      handleCloseModal();
    } catch (err) {
      setError(err.message || 'Failed to register property.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to stop monitoring this property?')) return;
    try {
      await deleteProperty(id);
      await fetchProperties();
      if (onRefreshClient) await onRefreshClient();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  // Determine limits
  let propertyLimit = 2;
  if (client?.subscription_tier === 'PROFESSIONAL') propertyLimit = 10;
  if (client?.subscription_tier === 'ENTERPRISE') propertyLimit = 100;

  const isLimitReached = properties.length >= propertyLimit;

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', flexDirection: 'column', gap: '16px' }}>
        <div className="spinner"></div>
        <p style={{ color: 'var(--text-muted)' }}>Retrieving monitored property registry...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="header-container">
        <div>
          <h1 className="page-title">Monitored Portfolio</h1>
          <p className="page-subtitle">
            Manage properties watched for dispute notices ({properties.length} of {propertyLimit} capacity used)
          </p>
        </div>
        
        <button 
          className="btn btn-primary" 
          onClick={handleOpenModal}
          disabled={isLimitReached}
          style={{ opacity: isLimitReached ? 0.6 : 1 }}
        >
          <Plus size={18} />
          Register Property
        </button>
      </div>

      {isLimitReached && (
        <div style={{ display: 'flex', gap: '12px', background: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245,158,11,0.2)', padding: '16px', borderRadius: 'var(--radius-md)', marginBottom: '24px', alignItems: 'center' }}>
          <Info size={20} color="var(--risk-medium)" />
          <p style={{ fontSize: '0.9rem' }}>
            <strong>Portfolio limit reached for the {client?.subscription_tier} tier.</strong> To add more monitored land assets, please upgrade your subscription plan in the <strong>B2B Subscriptions</strong> tab.
          </p>
        </div>
      )}

      {properties.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>
          <Layers size={48} style={{ marginBottom: '16px', color: 'var(--primary)' }} />
          <h3>No Properties Monitored</h3>
          <p style={{ fontSize: '0.9rem', marginTop: '8px', maxWidth: '400px', margin: '8px auto' }}>
            Add your parcel coordinates or land survey numbers here to monitor them against newspaper legal filings.
          </p>
          <button className="btn btn-primary" onClick={handleOpenModal} style={{ marginTop: '16px' }}>
            Add Your First Property
          </button>
        </div>
      ) : (
        <div className="properties-grid">
          {properties.map((prop) => (
            <div key={prop.id} className="glass-card prop-card">
              <div className="prop-header">
                <div>
                  <div className="prop-survey">Survey No: {prop.survey_number}</div>
                  {prop.property_number && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Plot ID: {prop.property_number}</div>
                  )}
                </div>
                <button 
                  className="btn btn-danger" 
                  style={{ padding: '8px', borderRadius: 'var(--radius-sm)' }}
                  onClick={() => handleDelete(prop.id)}
                  title="Remove property"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', margin: '8px 0' }}>
                <span className="prop-village">{prop.village} Village</span>
                <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                  {prop.taluk} Taluk, {prop.district} District
                </span>
              </div>

              {prop.identifiers && (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.15)', padding: '8px', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                  <strong>Notes:</strong> {prop.identifiers}
                </p>
              )}

              <div className="prop-footer">
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  <MapPin size={12} />
                  GPS: {prop.location_coords || 'Not set'}
                </span>
                <span className="badge LOW" style={{ fontSize: '0.7rem' }}>Monitoring Active</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Property Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="section-title">Monitor New Property</h2>
              <button onClick={handleCloseModal} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>×</button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {error && (
                  <div style={{ color: 'var(--risk-high)', background: 'var(--risk-high-bg)', border: '1px solid rgba(244,63,94,0.3)', padding: '12px', borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '0.9rem' }}>
                    {error}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Survey Number *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={surveyNumber} 
                      onChange={(e) => setSurveyNumber(e.target.value)} 
                      placeholder="e.g. 104/A" 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Property / Plot Number</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={propertyNumber} 
                      onChange={(e) => setPropertyNumber(e.target.value)} 
                      placeholder="e.g. PLOT-12" 
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">Village *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={village} 
                      onChange={(e) => setVillage(e.target.value)} 
                      placeholder="e.g. Varthur" 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Taluk *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={taluk} 
                      onChange={(e) => setTaluk(e.target.value)} 
                      placeholder="e.g. East" 
                      required 
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">District *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={district} 
                      onChange={(e) => setDistrict(e.target.value)} 
                      placeholder="e.g. Bengaluru" 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State *</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={state} 
                      onChange={(e) => setState(e.target.value)} 
                      placeholder="e.g. Karnataka" 
                      required 
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">GPS Coordinates</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={coords} 
                    onChange={(e) => setCoords(e.target.value)} 
                    placeholder="e.g. 12.9406, 77.7472" 
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Identifiers / Notes</label>
                  <textarea 
                    className="form-control" 
                    rows="2"
                    value={identifiers} 
                    onChange={(e) => setIdentifiers(e.target.value)} 
                    placeholder="e.g. Plot adjacent to East Varthur lake road"
                  ></textarea>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>Cancel</button>
                <button type="submit" className="btn btn-primary">Start Monitoring</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
