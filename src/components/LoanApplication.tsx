import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, isDemoMode } from '../lib/supabase';
import { SignaturePad } from './SignaturePad';

export function LoanApplication({ onSuccess }: { onSuccess: () => void }) {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        borrowerName: '',
        borrowerPhone: '',
        borrowerStreet: '',
        borrowerCity: '',
        borrowerState: '',
        borrowerZip: '',
        lenderName: '',
        amount: '',
        startDate: new Date().toISOString().split('T')[0],
        dueDate: '',
        reason: '',
    });

    const [signatures, setSignatures] = useState({
        borrower: '',
    });

    const [isLender, setIsLender] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!signatures.borrower) {
            setError('Borrower signature is required.');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const loanData = {
                id: isDemoMode ? Math.random().toString(36).substr(2, 9) : undefined,
                borrower_name: formData.borrowerName,
                borrower_phone: formData.borrowerPhone,
                borrower_address: `${formData.borrowerStreet}, ${formData.borrowerCity}, ${formData.borrowerState} ${formData.borrowerZip}`,
                lender_name: formData.lenderName,
                borrower_id: isLender ? undefined : user?.id,
                lender_id: isLender ? user?.id : undefined,
                amount: parseFloat(formData.amount),
                start_date: formData.startDate,
                due_date: formData.dueDate,
                reason: formData.reason,
                borrower_signature_url: signatures.borrower,
                status: 'Active',
                created_at: new Date().toISOString()
            };

            if (isDemoMode) {
                const mockLoans = JSON.parse(localStorage.getItem('demo_loans') || '[]');
                mockLoans.push(loanData);
                localStorage.setItem('demo_loans', JSON.stringify(mockLoans));
            } else {
                if (!supabase) throw new Error('Supabase client not initialized.');
                const { error: loanError } = await supabase.from('loans').insert(loanData);
                if (loanError) throw loanError;
            }

            onSuccess();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="loan-form-card">
            <h2>New Loan Application</h2>
            {error && <div className="error-msg">{error}</div>}
            <form onSubmit={handleSubmit}>
                <div className="role-toggle">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', marginBottom: '1.5rem' }}>
                        <input
                            type="checkbox"
                            checked={isLender}
                            onChange={e => setIsLender(e.target.checked)}
                            style={{ width: 'auto' }}
                        />
                        <span style={{ fontWeight: 500 }}>I am the Lender (Giving Money)</span>
                    </label>
                </div>

                <div className="form-row">
                    <div className="input-group">
                        <label>Borrower Name</label>
                        <input
                            type="text"
                            required
                            value={formData.borrowerName}
                            onChange={e => setFormData({ ...formData, borrowerName: e.target.value })}
                        />
                    </div>
                    <div className="input-group">
                        <label>Borrower Phone</label>
                        <input
                            type="tel"
                            placeholder="e.g. +1 (555) 123-4567"
                            value={formData.borrowerPhone}
                            onChange={e => setFormData({ ...formData, borrowerPhone: e.target.value })}
                        />
                    </div>
                </div>

                <div className="input-group" style={{ marginBottom: '1rem' }}>
                    <label>Street Address</label>
                    <input
                        type="text"
                        placeholder="123 Main St"
                        value={formData.borrowerStreet}
                        onChange={e => setFormData({ ...formData, borrowerStreet: e.target.value })}
                    />
                </div>

                <div className="form-row">
                    <div className="input-group">
                        <label>City</label>
                        <input
                            type="text"
                            placeholder="City"
                            value={formData.borrowerCity}
                            onChange={e => setFormData({ ...formData, borrowerCity: e.target.value })}
                        />
                    </div>
                    <div className="input-group">
                        <label>State / Province</label>
                        <input
                            type="text"
                            placeholder="State"
                            value={formData.borrowerState}
                            onChange={e => setFormData({ ...formData, borrowerState: e.target.value })}
                        />
                    </div>
                </div>

                <div className="input-group" style={{ marginBottom: '1rem' }}>
                    <label>Zip / Postal Code</label>
                    <input
                        type="text"
                        placeholder="Zip Code"
                        style={{ width: '50%' }}
                        value={formData.borrowerZip}
                        onChange={e => setFormData({ ...formData, borrowerZip: e.target.value })}
                    />
                </div>

                <div className="form-row">
                    <div className="input-group">
                        <label>Lender Name</label>
                        <input
                            type="text"
                            required
                            value={formData.lenderName}
                            onChange={e => setFormData({ ...formData, lenderName: e.target.value })}
                        />
                    </div>
                </div>

                <div className="form-row">
                    <div className="input-group">
                        <label>Loan Amount ($)</label>
                        <input
                            type="number"
                            required
                            value={formData.amount}
                            onChange={e => setFormData({ ...formData, amount: e.target.value })}
                        />
                    </div>
                    <div className="input-group">
                        <label>Start Date</label>
                        <input
                            type="date"
                            required
                            value={formData.startDate}
                            onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                        />
                    </div>
                </div>

                <div className="input-group">
                    <label>Due Date</label>
                    <input
                        type="date"
                        required
                        value={formData.dueDate}
                        onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                    />
                </div>

                <div className="input-group">
                    <label>Reason for Loan</label>
                    <textarea
                        rows={3}
                        value={formData.reason}
                        onChange={e => setFormData({ ...formData, reason: e.target.value })}
                    />
                </div>

                <div className="single-signature">
                    <SignaturePad
                        label="Borrower Signature"
                        onSave={(val) => setSignatures(s => ({ ...s, borrower: val }))}
                        onClear={() => setSignatures(s => ({ ...s, borrower: '' }))}
                    />
                </div>

                <button className="btn" type="submit" disabled={loading}>
                    {loading ? 'Submitting...' : 'Apply & Save Loan'}
                </button>
            </form>

            <style>{`
        .loan-form-card {
           background: white;
           padding: 2rem;
           border-radius: 0.75rem;
           max-width: 800px;
           margin: 0 auto;
        }
        .loan-form-card h2 {
          margin-bottom: 1.5rem;
          font-size: 1.25rem;
        }
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }
        .signatures-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          margin-top: 1rem;
        }
        .error-msg {
          color: var(--error);
          background: #fee2e2;
          padding: 0.75rem;
          border-radius: 0.375rem;
          margin-bottom: 1rem;
          font-size: 0.875rem;
        }
        textarea {
          width: 100%;
          padding: 0.5rem 0.75rem;
          border: 1px solid var(--border);
          border-radius: 0.375rem;
          font-family: inherit;
        }
      `}</style>
        </div>
    );
}
