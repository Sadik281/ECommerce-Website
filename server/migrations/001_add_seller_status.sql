ALTER TABLE users
  ADD COLUMN seller_status VARCHAR(20) NOT NULL DEFAULT 'Active';

UPDATE users
SET seller_status = 'Active'
WHERE role = 'seller' AND (seller_status IS NULL OR seller_status = '');
