import React, { useState } from 'react';
import { upgradeClientProfile } from '../services/api';
import { Check, ShieldAlert, Award, Landmark, Crown, Zap } from 'lucide-react';

export default function Subscriptions({ client, onUpgrade }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleUpgrade = async (tier) => {
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await upgradeClientProfile(tier);
      setSuccess(`Account subscription successfully upgraded to ${tier}!`);
      if (onUpgrade) await onUpgrade();
    } catch (err) {
      setError(err.message || 'Upgrade request failed.');
    } finally {
      setLoading(false);
    }
  };

  const plans = [
    {
      id: 'BASIC',
      name: 'Basic Monitor',
      icon: Landmark,
      price: '₹4,999/mo',
      color: '#94a3b8',
      features: [
        'Monitor up to 2 properties',
        'Standard OCR & AI classification',
        'Dashboard notifications only',
        'Single region newspaper coverage'
      ]
    },
    {
      id: 'PROFESSIONAL',
      name: 'Pro Surveyor',
      icon: Award,
      price: '₹14,999/mo',
      color: '#6366f1',
      features: [
        'Monitor up to 10 properties',
        'Priority OCR queue & high confidence AI',
        'Instant email alert dispatches',
        'State-wide regional coverage',
        'Historical dispute search logs'
      ]
    },
    {
      id: 'ENTERPRISE',
      name: 'Enterprise Portfolio',
      icon: Crown,
      price: 'Custom pricing',
      color: '#06b6d4',
      features: [
        'Monitor up to 100 properties',
        'Dedicated AI/OCR resource instances',
        'Email, SMS, and WhatsApp alerts',
        'National newspaper coverage',
        'B2B API integration access',
        'Dedicated compliance manager support'
      ]
    }
  ];

  return (
    <div>
      <div className="header-container">
        <div>
          <h1 className="page-title">B2B Subscriptions</h1>
          <p className="page-subtitle">Manage SaaS monitoring tiers and portfolio limits</p>
        </div>
      </div>

      {error && (
        <div style={{ color: 'var(--risk-high)', background: 'var(--risk-high-bg)', border: '1px solid rgba(244,63,94,0.3)', padding: '16px', borderRadius: 'var(--radius-md)', marginBottom: '24px', fontSize: '0.9rem' }}>
          {error}
        </div>
      )}

      {success && (
        <div style={{ color: 'var(--risk-low)', background: 'var(--risk-low-bg)', border: '1px solid rgba(16,185,129,0.3)', padding: '16px', borderRadius: 'var(--radius-md)', marginBottom: '24px', fontSize: '0.9rem' }}>
          {success}
        </div>
      )}

      <div className="glass-card" style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '20px', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.05) 0%, rgba(6, 182, 212, 0.05) 100%)' }}>
        <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
          <Zap size={24} />
        </div>
        <div>
          <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>
            Current Status
          </span>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>
            Active Plan: <span style={{ color: '#a5b4fc' }}>{client?.subscription_tier}</span>
          </h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
            Your account email: <strong>{client?.email}</strong>. Upgrades take effect immediately.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
        {plans.map((p) => {
          const PlanIcon = p.icon;
          const isCurrent = client?.subscription_tier === p.id;
          return (
            <div 
              key={p.id} 
              className="glass-card" 
              style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '20px', 
                borderWidth: isCurrent ? '2px' : '1px',
                borderColor: isCurrent ? p.color : 'var(--border-color)',
                boxShadow: isCurrent ? `0 0 20px 0 rgba(99,102,241,0.15)` : 'var(--shadow-glass)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <PlanIcon size={32} style={{ color: p.color, marginBottom: '8px' }} />
                  <h3 style={{ fontFamily: 'var(--font-title)', fontSize: '1.4rem', fontWeight: '700' }}>{p.name}</h3>
                </div>
                {isCurrent && (
                  <span className="badge" style={{ background: p.color, color: 'black', fontWeight: '800' }}>Active</span>
                )}
              </div>

              <div>
                <span style={{ fontSize: '1.85rem', fontWeight: '800', color: 'var(--text-main)' }}>{p.price}</span>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <h4 style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '12px' }}>
                  Features Included
                </h4>
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {p.features.map((f, i) => (
                    <li key={i} style={{ display: 'flex', gap: '8px', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      <Check size={16} style={{ color: p.color, flexShrink: 0, marginTop: '2px' }} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button 
                className="btn" 
                style={{ 
                  marginTop: 'auto', 
                  width: '100%',
                  background: isCurrent ? 'rgba(255,255,255,0.03)' : p.color,
                  color: isCurrent ? 'var(--text-muted)' : 'white',
                  cursor: isCurrent || loading ? 'default' : 'pointer'
                }}
                disabled={isCurrent || loading}
                onClick={() => handleUpgrade(p.id)}
              >
                {isCurrent ? 'Current Plan' : loading ? 'Upgrading...' : `Upgrade to ${p.id}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
