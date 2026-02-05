import jsPDF from 'jspdf';
import { format, parseISO } from 'date-fns';

export async function generateLoanPDF(loan: any) {
    const doc = new jsPDF();
    const margin = 20;
    let y = 30;

    // Title
    doc.setFontSize(22);
    doc.setTextColor(37, 99, 235); // primary color
    doc.text('Loan Agreement', margin, y);
    y += 15;

    // Body text formatting
    doc.setFontSize(12);
    doc.setTextColor(30, 41, 59); // text-main

    const content = `
    This Loan Agreement is entered into on ${format(parseISO(loan.start_date), 'MMM dd, yyyy')}, 
    between ${loan.lender_name} (the "Lender") and ${loan.borrower_name} (the "Borrower").

    Borrower Contact:
    Phone: ${loan.borrower_phone || 'N/A'}
    Address: ${loan.borrower_address || 'N/A'}

    1. Loan Amount: $${loan.amount.toFixed(2)}
    2. Loan Reason: ${loan.reason || 'N/A'}
    3. Start Date: ${format(parseISO(loan.start_date), 'MMM dd, yyyy')}
    4. Due Date: ${format(parseISO(loan.due_date), 'MMM dd, yyyy')}
    5. Status: ${loan.status}

    The Borrower agrees to repay the full amount by the due date mentioned above.
  `;

    const splitText = doc.splitTextToSize(content, 170);
    doc.text(splitText, margin, y);

    const textHeight = doc.getTextDimensions(splitText).h;
    y += textHeight + 20;

    // Signatures
    doc.setFontSize(14);
    doc.text('Signatures:', margin, y);
    y += 10;

    doc.setFontSize(10);
    doc.text('Borrower:', margin, y);
    if (loan.lender_signature_url) {
        doc.text('Lender:', margin + 90, y);
    }
    y += 5;

    if (loan.borrower_signature_url) {
        doc.addImage(loan.borrower_signature_url, 'PNG', margin, y, 50, 20);
    }
    if (loan.lender_signature_url) {
        doc.addImage(loan.lender_signature_url, 'PNG', margin + 90, y, 50, 20);
    }

    doc.save(`loan_agreement_${loan.id.substring(0, 8)}.pdf`);
}
