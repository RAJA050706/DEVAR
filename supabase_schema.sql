-- Database Schema for Loan Management Web Application

-- 1. Profiles table (extends Supabase Auth)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  email TEXT UNIQUE,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. Loans table
CREATE TYPE loan_status AS ENUM ('Active', 'Due Bending', 'Paid', 'Overdue');

CREATE TABLE loans (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  borrower_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  lender_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  borrower_name TEXT NOT NULL,
  lender_name TEXT NOT NULL,
  borrower_phone TEXT,
  borrower_address TEXT,
  amount NUMERIC(15, 2) NOT NULL,
  start_date DATE NOT NULL,
  due_date DATE NOT NULL,
  reason TEXT,
  status loan_status DEFAULT 'Active' NOT NULL,
  borrower_signature_url TEXT,
  lender_signature_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. Status History table
CREATE TABLE loan_status_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  loan_id UUID REFERENCES loans(id) ON DELETE CASCADE,
  previous_status loan_status,
  new_status loan_status NOT NULL,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  changed_by UUID REFERENCES profiles(id)
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_status_history ENABLE ROW LEVEL SECURITY;

-- Policies for Profiles
CREATE POLICY "Public profiles are viewable by everyone." ON profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile." ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile." ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- Policies for Loans
CREATE POLICY "Users can view loans where they are borrower or lender." ON loans
  FOR SELECT USING (auth.uid() = borrower_id OR auth.uid() = lender_id);

CREATE POLICY "Users can insert loans." ON loans
  FOR INSERT WITH CHECK (auth.uid() = borrower_id OR auth.uid() = lender_id);

CREATE POLICY "Users can update loans they are involved in." ON loans
  FOR UPDATE USING (auth.uid() = borrower_id OR auth.uid() = lender_id);

-- Policies for Status History
CREATE POLICY "Users can view history for their loans." ON loan_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM loans 
      WHERE loans.id = loan_status_history.loan_id 
      AND (loans.borrower_id = auth.uid() OR loans.lender_id = auth.uid())
    )
  );

-- Function to handle status history
CREATE OR REPLACE FUNCTION handle_loan_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO loan_status_history (loan_id, previous_status, new_status, changed_by)
    VALUES (NEW.id, OLD.status, NEW.status, auth.uid());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for status history
CREATE TRIGGER on_loan_status_change
  AFTER UPDATE ON loans
  FOR EACH ROW
  EXECUTE FUNCTION handle_loan_status_change();
