USE ecommerce_db;

-- IMPORTANT: A seller user with id = 1 must exist in the users table first!

INSERT INTO products (seller_id, name, description, price, category, stock, image_url) VALUES
-- Electronics (5)
(1, 'Wireless Bluetooth Headphones', 'Over-ear noise-cancelling headphones with 30-hour battery life.', 59.99, 'Electronics', 25, 'https://via.placeholder.com/300?text=Headphones'),
(1, 'Mechanical Gaming Keyboard', 'RGB backlit mechanical keyboard with tactile blue switches.', 74.50, 'Electronics', 18, 'https://via.placeholder.com/300?text=Keyboard'),
(1, 'USB-C Fast Charger 65W', 'Compact wall charger compatible with laptops and smartphones.', 29.00, 'Electronics', 40, 'https://via.placeholder.com/300?text=Charger'),
(1, '1080p HD Webcam', 'Plug-and-play webcam with built-in dual noise-reducing mics.', 45.00, 'Electronics', 15, 'https://via.placeholder.com/300?text=Webcam'),
(1, 'Portable Power Bank 20000mAh', 'High-capacity power bank with dual USB output ports.', 34.99, 'Electronics', 30, 'https://via.placeholder.com/300?text=Power+Bank'),


UPDATE products
SET model_url = CASE category
  WHEN 'Keyboards' THEN 'assets/models/keyboards.glb'
  WHEN 'Studio audio' THEN 'assets/models/headphones.glb'
  WHEN 'Task lighting' THEN 'assets/models/desk-lamp.glb'
  WHEN 'USB-C docks' THEN 'assets/models/organizers.glb'
  WHEN 'Desk mats' THEN 'assets/models/desk-mat.glb'
  ELSE 'assets/models/decorations.glb'
END;
-- Fashion (5)
(1, 'Classic Cotton T-Shirt', 'Breathable 100% cotton crew-neck t-shirt for everyday wear.', 14.99, 'Fashion', 60, 'https://via.placeholder.com/300?text=T-Shirt'),
(1, 'Slim Fit Denim Jeans', 'Stretchable dark blue denim jeans with a modern slim cut.', 39.99, 'Fashion', 35, 'https://via.placeholder.com/300?text=Jeans'),
(1, 'Leather Minimalist Wallet', 'Slim bifold genuine leather wallet with RFID protection.', 24.50, 'Fashion', 50, 'https://via.placeholder.com/300?text=Wallet'),
(1, 'Running Sneakers', 'Lightweight mesh running shoes with cushioned foam soles.', 64.99, 'Fashion', 22, 'https://via.placeholder.com/300?text=Sneakers'),
(1, 'Canvas Backpack', 'Durable everyday backpack with a padded 15-inch laptop sleeve.', 42.00, 'Fashion', 28, 'https://via.placeholder.com/300?text=Backpack'),

-- Groceries (5)
(1, 'Organic Extra Virgin Olive Oil 1L', 'Cold-pressed Mediterranean olive oil for cooking and salads.', 16.50, 'Groceries', 45, 'https://via.placeholder.com/300?text=Olive+Oil'),
(1, 'Basmati Rice 5kg', 'Aged long-grain aromatic basmati rice.', 12.99, 'Groceries', 80, 'https://via.placeholder.com/300?text=Basmati+Rice'),
(1, 'Roasted Arabica Coffee Beans 500g', 'Medium roast whole coffee beans with rich chocolate notes.', 14.00, 'Groceries', 32, 'https://via.placeholder.com/300?text=Coffee+Beans'),
(1, 'Raw Forest Honey 500g', 'Unfiltered pure natural honey harvested from wild flowers.', 9.99, 'Groceries', 55, 'https://via.placeholder.com/300?text=Honey'),
(1, 'Dark Chocolate Bar 70% Cocoa', 'Smooth bittersweet dark chocolate bar (100g).', 4.50, 'Groceries', 100, 'https://via.placeholder.com/300?text=Chocolate'),

-- Books (5)
(1, 'Clean Code', 'A handbook of agile software craftsmanship by Robert C. Martin.', 38.00, 'Books', 20, 'https://via.placeholder.com/300?text=Clean+Code'),
(1, 'Atomic Habits', 'Tiny changes, remarkable results by James Clear.', 18.50, 'Books', 40, 'https://via.placeholder.com/300?text=Atomic+Habits'),
(1, 'Eloquent JavaScript', 'A modern introduction to programming and web development.', 29.99, 'Books', 25, 'https://via.placeholder.com/300?text=Eloquent+JS'),
(1, 'The Pragmatic Programmer', 'Your journey to mastery, 20th Anniversary Edition.', 44.00, 'Books', 15, 'https://via.placeholder.com/300?text=Pragmatic+Dev'),
(1, 'Design Patterns', 'Elements of reusable object-oriented software.', 49.99, 'Books', 12, 'https://via.placeholder.com/300?text=Design+Patterns');