import React, { useEffect, useState } from 'react';
import Navigation from './components/Navigation';
import Dashboard from './pages/Dashboard';
import Properties from './pages/Properties';
import IngestionConsole from './pages/IngestionConsole';
import Subscriptions from './pages/Subscriptions';
import { getClientProfile } from './services/api';

import './styles/main.css';
import './styles/dashboard.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [client, setClient] = useState(null);

  const fetchClient = async () => {
    try {
      const profile = await getClientProfile(1); // Default Client ID 1
      setClient(profile);
    } catch (e) {
      console.error('Failed to load client profile:', e);
    }
  };

  useEffect(() => {
    fetchClient();
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard client={client} onRefreshClient={fetchClient} />;
      case 'properties':
        return <Properties client={client} onRefreshClient={fetchClient} />;
      case 'ingestion':
        return <IngestionConsole />;
      case 'subscriptions':
        return <Subscriptions client={client} onUpgrade={fetchClient} />;
      default:
        return <Dashboard client={client} onRefreshClient={fetchClient} />;
    }
  };

  return (
    <div className="app-shell">
      <Navigation 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        client={client} 
      />
      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}
