import { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { SignIn } from './components/SignIn';
import { SignUp } from './components/SignUp';
import { Dashboard } from './components/Dashboard';
import { isDemoMode } from './lib/supabase';

function App() {
  const { user, loading } = useAuth();
  const [view, setView] = useState<'signin' | 'signup' | 'dashboard'>('signin');

  useEffect(() => {
    if (user) {
      setView('dashboard')
    } else if (view === 'dashboard') {
      setView('signin')
    }
  }, [user])

  // Simple routing logic
  useEffect(() => {
    const path = window.location.pathname
    if (path === '/signup') setView('signup')
    else if (path === '/signin') setView('signin')
  }, [])

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>Loading...</div>
  }

  const renderView = () => {
    if (!user) {
      if (view === 'signup') return <SignUp />
      return <SignIn />
    }
    return <Dashboard />
  }

  return (
    <div className="app-container">
      {isDemoMode && (
        <div style={{
          backgroundColor: '#fef3c7',
          color: '#92400e',
          padding: '0.5rem',
          textAlign: 'center',
          fontSize: '0.875rem',
          fontWeight: 500,
          borderBottom: '1px solid #fcd34d'
        }}>
          ⚠️ Running in <strong>Demo Mode</strong> (Local Storage). <a href="file:///d:/app2/supabase_schema.sql" style={{ textDecoration: 'underline' }}>Configure Supabase</a> to save data permanently.
        </div>
      )}
      {renderView()}
    </div>
  );
}

export default App
