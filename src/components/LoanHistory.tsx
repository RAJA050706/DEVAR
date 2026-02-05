import { useEffect, useState } from 'react';
import { supabase, isDemoMode } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Search, Filter, Calendar, Download, Eye, Trash2 } from 'lucide-react';
import { format, isPast, parseISO } from 'date-fns';
import { generateLoanPDF } from '../lib/pdfGenerator';

export function LoanHistory() {
    const { user } = useAuth();
    const [loans, setLoans] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [extendingLoan, setExtendingLoan] = useState<any>(null);
    const [viewingLoan, setViewingLoan] = useState<any>(null);
    const [newDueDate, setNewDueDate] = useState('');

    useEffect(() => {
        fetchLoans();
    }, [user]);

    const handleDelete = async (loan: any) => {
        if (!confirm('Are you sure you want to permanently delete this loan record?')) return;

        if (isDemoMode) {
            const mockLoans = JSON.parse(localStorage.getItem('demo_loans') || '[]');
            const updatedLoans = mockLoans.filter((l: any) => l.id !== loan.id);
            localStorage.setItem('demo_loans', JSON.stringify(updatedLoans));
            fetchLoans();
            return;
        }

        if (!supabase) return;

        const { error } = await supabase
            .from('loans')
            .delete()
            .eq('id', loan.id);

        if (error) {
            alert('Error deleting loan: ' + error.message);
        } else {
            fetchLoans();
        }
    };

    const handleMarkAsPaid = async (loan: any) => {
        if (!confirm('Are you sure you want to mark this loan as fully paid?')) return;

        if (isDemoMode) {
            const mockLoans = JSON.parse(localStorage.getItem('demo_loans') || '[]');
            const updatedLoans = mockLoans.map((l: any) =>
                l.id === loan.id ? { ...l, status: 'Paid' } : l
            );
            localStorage.setItem('demo_loans', JSON.stringify(updatedLoans));
            fetchLoans();
            return;
        }

        if (!supabase) return;

        const { error } = await supabase
            .from('loans')
            .update({ status: 'Paid' })
            .eq('id', loan.id);

        if (error) {
            alert('Error updating loan: ' + error.message);
        } else {
            fetchLoans();
        }
    };

    const handleExtend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!extendingLoan || !newDueDate) return;

        if (isDemoMode) {
            const mockLoans = JSON.parse(localStorage.getItem('demo_loans') || '[]');
            const updatedLoans = mockLoans.map((l: any) =>
                l.id === extendingLoan.id ? { ...l, due_date: newDueDate, status: 'Active' } : l
            );
            localStorage.setItem('demo_loans', JSON.stringify(updatedLoans));
            setExtendingLoan(null);
            fetchLoans();
            return;
        }

        if (!supabase) return;

        const { error } = await supabase
            .from('loans')
            .update({
                due_date: newDueDate,
                status: 'Active' // Reset to active after extension
            })
            .eq('id', extendingLoan.id);

        if (error) {
            alert('Error extending loan: ' + error.message);
        } else {
            setExtendingLoan(null);
            fetchLoans();
        }
    };

    const fetchLoans = async () => {
        if (!user) {
            setLoading(false);
            return;
        }
        setLoading(true);

        if (isDemoMode) {
            const data = JSON.parse(localStorage.getItem('demo_loans') || '[]');
            const userLoans = data.filter((l: any) => l.borrower_id === user.id || l.lender_id === user.id);

            // Check for due bending logic
            const processedLoans = userLoans.map((loan: any) => {
                if (loan.status === 'Active' && isPast(parseISO(loan.due_date))) {
                    return { ...loan, status: 'Due Bending' };
                }
                return loan;
            });

            // Update local storage if status changed (optional, but good for consistency)
            // localStorage.setItem('demo_loans', JSON.stringify(data.map(l => processedLoans.find(p => p.id === l.id) || l)));

            setLoans(processedLoans);
            setLoading(false);
            return;
        }

        if (!supabase) {
            setLoading(false);
            return;
        }

        // First, fetch all loans
        const { data, error } = await supabase
            .from('loans')
            .select('*')
            .or(`borrower_id.eq.${user.id},lender_id.eq.${user.id}`)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching loans:', error);
        } else {
            // Check for due bending logic (client-side update for demo)
            const processedLoans = await Promise.all((data || []).map(async (loan: any) => {
                if (loan.status === 'Active' && isPast(parseISO(loan.due_date))) {
                    // Update status in DB
                    const { error: updateError } = await supabase
                        .from('loans')
                        .update({ status: 'Due Bending' })
                        .eq('id', loan.id);

                    if (!updateError) return { ...loan, status: 'Due Bending' };
                }
                return loan;
            }));

            setLoans(processedLoans);
        }
        setLoading(false);
    };

    const filteredLoans = loans.filter(loan => {
        const matchesSearch =
            loan.borrower_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            loan.lender_name.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'All' || loan.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    if (loading) return <div>Loading history...</div>;

    return (
        <div className="history-container">
            <div className="filters-bar">
                <div className="search-input">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search by name..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="status-select">
                    <Filter size={18} />
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                        <option value="All">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Due Bending">Due Bending</option>
                        <option value="Paid">Paid</option>
                        <option value="Overdue">Overdue</option>
                    </select>
                </div>
            </div>

            <div className="loans-list">
                {filteredLoans.length === 0 ? (
                    <div className="empty-state">No loans found.</div>
                ) : (
                    <table className="loans-table">
                        <thead>
                            <tr>
                                <th>Borrower</th>
                                <th>Lender</th>
                                <th>Amount</th>
                                <th>Due Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLoans.map(loan => (
                                <tr key={loan.id}>
                                    <td>{loan.borrower_name}</td>
                                    <td>{loan.lender_name}</td>
                                    <td>${loan.amount.toFixed(2)}</td>
                                    <td>
                                        <div className="date-cell">
                                            <Calendar size={14} />
                                            {format(parseISO(loan.due_date), 'MMM dd, yyyy')}
                                        </div>
                                    </td>
                                    <td>
                                        <span className={`status-badge ${loan.status.toLowerCase().replace(' ', '-')}`}>
                                            {loan.status}
                                        </span>
                                    </td>
                                    <td>
                                        <button className="btn-small secondary" onClick={() => setViewingLoan(loan)} style={{ marginRight: '0.5rem', background: '#e2e8f0', color: '#475569' }}>
                                            <Eye size={14} style={{ marginRight: '4px' }} />
                                            View
                                        </button>
                                        <button className="btn-small" onClick={() => generateLoanPDF(loan)}>
                                            <Download size={14} style={{ marginRight: '4px' }} />
                                            PDF
                                        </button>
                                        <button
                                            className="btn-small"
                                            onClick={() => handleDelete(loan)}
                                            style={{ background: '#fee2e2', color: '#ef4444' }}
                                            title="Delete Loan"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                        {(loan.status === 'Active' || loan.status === 'Due Bending') && (
                                            <button
                                                className="btn-small success"
                                                onClick={() => handleMarkAsPaid(loan)}
                                                style={{ marginRight: '0.5rem', backgroundColor: '#10b981' }}
                                            >
                                                Mark Paid
                                            </button>
                                        )}
                                        {loan.status === 'Due Bending' && (
                                            <button
                                                className="btn-small secondary"
                                                onClick={() => {
                                                    setExtendingLoan(loan);
                                                    setNewDueDate(loan.due_date);
                                                }}
                                            >
                                                Extend
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {viewingLoan && (
                <div className="modal-overlay">
                    <div className="modal-content large">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                            <h3 style={{ margin: 0 }}>Loan Details</h3>
                            <button onClick={() => setViewingLoan(null)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                        </div>

                        <div className="details-grid">
                            <div className="detail-item">
                                <label>Borrower</label>
                                <p>{viewingLoan.borrower_name}</p>
                                {viewingLoan.borrower_phone && <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{viewingLoan.borrower_phone}</p>}
                            </div>
                            <div className="detail-item">
                                <label>Lender</label>
                                <p>{viewingLoan.lender_name}</p>
                            </div>
                            {viewingLoan.borrower_address && (
                                <div className="detail-item full-width">
                                    <label>Borrower Address</label>
                                    <p>{viewingLoan.borrower_address}</p>
                                </div>
                            )}
                            <div className="detail-item">
                                <label>Amount</label>
                                <p className="amount">${viewingLoan.amount.toFixed(2)}</p>
                            </div>
                            <div className="detail-item">
                                <label>Status</label>
                                <span className={`status-badge ${viewingLoan.status.toLowerCase().replace(' ', '-')}`}>
                                    {viewingLoan.status}
                                </span>
                            </div>
                            <div className="detail-item">
                                <label>Start Date</label>
                                <p>{format(parseISO(viewingLoan.start_date), 'MMM dd, yyyy')}</p>
                            </div>
                            <div className="detail-item">
                                <label>Due Date</label>
                                <p>{format(parseISO(viewingLoan.due_date), 'MMM dd, yyyy')}</p>
                            </div>
                            <div className="detail-item full-width">
                                <label>Reason</label>
                                <p>{viewingLoan.reason || 'N/A'}</p>
                            </div>

                            {viewingLoan.borrower_signature_url && (
                                <div className="detail-item full-width">
                                    <label>Borrower Signature</label>
                                    <div className="sig-preview">
                                        <img src={viewingLoan.borrower_signature_url} alt="Borrower Signature" />
                                    </div>
                                </div>
                            )}

                            {viewingLoan.lender_signature_url && (
                                <div className="detail-item full-width">
                                    <label>Lender Signature</label>
                                    <div className="sig-preview">
                                        <img src={viewingLoan.lender_signature_url} alt="Lender Signature" />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="modal-actions" style={{ marginTop: '2rem' }}>
                            <button className="btn" onClick={() => setViewingLoan(null)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

            {extendingLoan && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h3>Extend Loan Due Date</h3>
                        <p>Loan for: {extendingLoan.borrower_name}</p>
                        <form onSubmit={handleExtend}>
                            <div className="input-group" style={{ margin: '1rem 0' }}>
                                <label>New Due Date</label>
                                <input
                                    type="date"
                                    value={newDueDate}
                                    onChange={e => setNewDueDate(e.target.value)}
                                    required
                                    min={new Date().toISOString().split('T')[0]}
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-ghost" onClick={() => setExtendingLoan(null)}>Cancel</button>
                                <button type="submit" className="btn">Update Due Date</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style>{`
        .history-container {
          background: white;
          padding: 1.5rem;
          border-radius: 0.75rem;
          box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1);
        }
        /* ... existing styles ... */
        .modal-content.large {
            max-width: 600px;
            width: 90%;
        }
        .details-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1.5rem;
        }
        .detail-item label {
            display: block;
            font-size: 0.75rem;
            color: var(--text-muted);
            margin-bottom: 0.25rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        .detail-item p {
            margin: 0;
            font-weight: 500;
        }
        .detail-item.full-width {
            grid-column: 1 / -1;
        }
        .detail-item p.amount {
            font-size: 1.25rem;
            color: var(--primary);
            font-weight: 700;
        }
        .sig-preview {
            border: 1px dashed var(--border);
            padding: 1rem;
            border-radius: 0.5rem;
            background: #f8fafc;
            display: flex;
            justify-content: center;
        }
        .sig-preview img {
            max-height: 80px;
            max-width: 100%;
        }
        
        .filters-bar {
          display: flex;
          gap: 1rem;
          margin-bottom: 1.5rem;
        }
        .search-input, .status-select {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 0.75rem;
          border: 1px solid var(--border);
          border-radius: 0.375rem;
          background: #f9fafb;
        }
        .search-input input, .status-select select {
          border: none;
          background: transparent;
          outline: none;
          font-size: 0.875rem;
        }
        .loans-table {
          width: 100%;
          border-collapse: collapse;
        }
        .loans-table th {
          text-align: left;
          padding: 0.75rem;
          border-bottom: 2px solid var(--border);
          color: var(--text-muted);
          font-size: 0.875rem;
        }
        .loans-table td {
          padding: 1rem 0.75rem;
          border-bottom: 1px solid var(--border);
          font-size: 0.875rem;
        }
        .status-badge {
          padding: 0.25rem 0.5rem;
          border-radius: 9999px;
          font-size: 0.75rem;
          font-weight: 600;
        }
        .status-badge.active { background: #dcfce7; color: #166534; }
        .status-badge.due-bending { background: #fef9c3; color: #854d0e; }
        .status-badge.paid { background: #d1fae5; color: #065f46; }
        .status-badge.overdue { background: #fee2e2; color: #991b1b; }
        
        .date-cell {
          display: flex;
          align-items: center;
          gap: 0.375rem;
        }
        .btn-small {
          background: var(--primary);
          color: white;
          padding: 0.25rem 0.5rem;
          font-size: 0.75rem;
          margin-right: 0.5rem;
          border-radius: 0.25rem;
        }
        .btn-small.secondary {
          background: var(--warning);
        }
      `}</style>
        </div>
    );
}
