-- Migration to add borrower contact info
ALTER TABLE loans 
ADD COLUMN borrower_phone TEXT,
ADD COLUMN borrower_address TEXT;
