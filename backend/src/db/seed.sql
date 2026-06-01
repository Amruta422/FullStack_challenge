INSERT INTO users (name, email, password_hash, address, role)
VALUES
  ('System Administrator One', 'admin@example.com', '$2a$10$E71Hyqm9Ypoqvvuuo/uV8.84kucKMDIOH.5m2Gesw46Ir1aWWYU7e', '100 Admin Street, Platform City', 'ADMIN'),
  ('Normal User Example Name', 'normal@example.com', '$2a$10$E71Hyqm9Ypoqvvuuo/uV8.84kucKMDIOH.5m2Gesw46Ir1aWWYU7e', '200 User Avenue, Platform City', 'USER'),
  ('Primary Store Owner Name', 'owner@example.com', '$2a$10$E71Hyqm9Ypoqvvuuo/uV8.84kucKMDIOH.5m2Gesw46Ir1aWWYU7e', '300 Owner Road, Platform City', 'OWNER')
ON CONFLICT (email) DO NOTHING;

INSERT INTO stores (name, email, address, owner_id)
SELECT 'Downtown Grocery Market', 'downtown@example.com', '45 Market Road, Central District',
  (SELECT id FROM users WHERE email = 'owner@example.com')
ON CONFLICT (email) DO NOTHING;

INSERT INTO stores (name, email, address)
VALUES
  ('Neighborhood Book Store', 'books@example.com', '11 Reader Lane, West District'),
  ('Fresh Daily Bakery Shop', 'bakery@example.com', '78 Sunrise Street, East District')
ON CONFLICT (email) DO NOTHING;
