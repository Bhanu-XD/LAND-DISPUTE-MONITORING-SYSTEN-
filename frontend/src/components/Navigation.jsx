import React from 'react';
import { LayoutDashboard, ShieldAlert, Layers, Key, Eye } from 'lucide-react';

export default function Navigation({ activeTab, setActiveTab, client }) {
  const menuItems = [
    { id: 'dashboard', label: 'Disputes Dashboard', icon: LayoutDashboard },
    { id: 'properties', label: 'Monitored Portfolio', icon: Layers },
    { id: 'ingestion', label: 'Ingestion Console', icon: ShieldAlert },
    { id: 'subscriptions', label: 'B2B Subscriptions', icon: Key },
  ];

  return (
    <aside className="sidebar">
      <div className="brand-section">
        <ShieldAlert className="brand-icon" />
        <span className="brand-name">LandMonitor AI</span>
      </div>
      
      <ul className="nav-links">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={item.id}
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </li>
          );
        })}
      </ul>

      {client && (
        <div className="client-profile-nav">
          <div className="client-name-nav">{client.name}</div>
          <div className="client-tier-nav">{client.subscription_tier} Plan</div>
        </div>
      )}
    </aside>
  );
}
