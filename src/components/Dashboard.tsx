import { useEffect, useState } from 'react';
import { supabase, isDemoMode } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { LogOut, Plus, History as HistoryIcon, LayoutDashboard } from 'lucide-react';
import { LoanApplication } from './LoanApplication';
import { LoanHistory } from './LoanHistory';

export function Dashboard() {
  const { user, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'apply' | 'history'>('overview');
  const [stats, setStats] = useState({
    totalGiven: 0,
    active: 0,
    dueBending: 0
  });

  useEffect(() => {
    if (user) fetchStats();
  }, [user, activeTab]);

  const fetchStats = async () => {
    if (!user) return;

    if (isDemoMode) {
      const mockLoans = JSON.parse(localStorage.getItem('demo_loans') || '[]');
      const totalGiven = mockLoans.filter((l: any) => l.lender_id === user.id).reduce((sum: number, l: any) => sum + Number(l.amount), 0);


      const processLoanStatus = (l: any) => {
        if (l.status === 'Active' && new Date(l.due_date) < new Date()) return 'Due Bending';
        return l.status;
      };

      const active = mockLoans.filter((l: any) => (l.borrower_id === user.id || l.lender_id === user.id) && processLoanStatus(l) === 'Active').length;
      const dueBending = mockLoans.filter((l: any) => (l.borrower_id === user.id || l.lender_id === user.id) && processLoanStatus(l) === 'Due Bending').length;
      setStats({ totalGiven, active, dueBending });
      return;
    }

    if (!supabase) return;

    try {
      const { data: given } = await supabase.from('loans').select('amount').eq('lender_id', user.id);
      const { data: statusCounts } = await supabase.from('loans')
        .select('status')
        .or(`borrower_id.eq.${user.id},lender_id.eq.${user.id}`);

      const totalGiven = (given || []).reduce((sum: number, l: any) => sum + Number(l.amount), 0);
      const active = (statusCounts || []).filter((l: any) => l.status === 'Active').length;
      const dueBending = (statusCounts || []).filter((l: any) => l.status === 'Due Bending').length;

      setStats({ totalGiven, active, dueBending });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  return (
    <div className="dashboard-container">
      <nav className="sidebar">
        <div className="brand">Loan Manager</div>
        <div className="nav-items">
          <button
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <LayoutDashboard size={20} />
            <span>Overview</span>
          </button>
          <button
            className={`nav-item ${activeTab === 'apply' ? 'active' : ''}`}
            onClick={() => setActiveTab('apply')}
          >
            <Plus size={20} />
            <span>New Loan</span>
          </button>
          <button
            className={`nav-item ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <HistoryIcon size={20} />
            <span>History</span>
          </button>
        </div>
        <div className="nav-footer">
          <div className="user-info">
            <span className="user-email">{user?.email}</span>
          </div>
          <button className="btn-logout" onClick={() => signOut()}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </nav>

      <main className="content">
        <header className="content-header">
          <h1>{activeTab === 'overview' ? 'Dashboard Overview' : activeTab === 'apply' ? 'Apply for Loan' : 'Loan History'}</h1>
        </header>

        <section className="view-content">
          {activeTab === 'overview' && (
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Given</h3>
                <p className="stat-value">${stats.totalGiven.toFixed(2)}</p>
              </div>
              <div className="stat-card">
                <h3>Active Loans</h3>
                <p className="stat-value">{stats.active}</p>
              </div>
              <div className="stat-card warning">
                <h3>Due Bending</h3>
                <p className="stat-value">{stats.dueBending}</p>
              </div>
            </div>
          )}
          {activeTab === 'apply' && (
            <div className="loan-form-wrapper">
              <LoanApplication onSuccess={() => setActiveTab('history')} />
            </div>
          )}
          {activeTab === 'history' && (
            <div className="loan-history-wrapper">
              <LoanHistory />
            </div>
          )}
        </section>
      </main>

      <style>{`
        .dashboard-container {
          display: flex;
          min-height: 100vh;
          background-color: var(--bg-main);
        }

        .sidebar {
          width: 260px;
          background: #1e293b;
          color: white;
          display: flex;
          flex-direction: column;
          padding: 1.5rem;
        }

        .brand {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 2rem;
          color: var(--primary);
        }

        .nav-items {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 1rem;
          border-radius: 0.5rem;
          color: #94a3b8;
          transition: all 0.2s;
          background: transparent;
          text-align: left;
          width: 100%;
        }

        .nav-item:hover, .nav-item.active {
          color: white;
          background: #334155;
        }

        .nav-item.active {
          background: var(--primary);
        }

        .nav-footer {
          margin-top: auto;
          border-top: 1px solid #334155;
          padding-top: 1rem;
        }

        .user-info {
          margin-bottom: 1rem;
          font-size: 0.875rem;
          color: #94a3b8;
          word-break: break-all;
        }

        .btn-logout {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: #fca5a5;
          background: transparent;
          font-size: 0.875rem;
          padding: 0.5rem;
          width: 100%;
          text-align: left;
        }

        .btn-logout:hover {
          color: #ef4444;
        }

        .content {
          flex: 1;
          padding: 2rem;
          overflow-y: auto;
        }

        .content-header {
          margin-bottom: 2rem;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        .stat-card {
          background: white;
          padding: 1.5rem;
          border-radius: 0.75rem;
          box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1);
        }

        .stat-card h3 {
          font-size: 0.875rem;
          color: var(--text-muted);
          margin-bottom: 0.5rem;
        }

        .stat-value {
          font-size: 1.5rem;
          font-weight: 700;
          color: var(--text-main);
        }

        .stat-card.warning .stat-value {
          color: var(--warning);
        }

        @media (max-width: 768px) {
          .dashboard-container {
            flex-direction: column;
          }
          .sidebar {
            width: 100%;
            height: auto;
          }
        }
      `}</style>
    </div>
  );
}
