-- Data awal Kedai Rumbur (dibuat oleh scripts/gen-seed.js)
USE rumbur_pos;
SET NAMES utf8mb4;
SET time_zone = '+07:00';

-- PENGGUNA (PIN default: owner=9999, kasir=1234 -> WAJIB diganti saat dipakai sungguhan)
INSERT INTO users (id, name, username, password_hash, role) VALUES
  (1, 'Raka (Owner / Manager)', 'owner', '3d4365488b61e05ca4a7f709e9889599:96e988795a9850603378a7ea69fefe1d457ffef44ffdcefa3f1f58538f4231c24e93e73c52280abb9973681b6c5ce29908c1286c45186e9f21561ea7d10310d6', 'owner'),
  (2, 'Bima (Barista)', 'kasir', 'ab69672176e462012de936f74acd0371:441cdffdd298376edebcc4815d95865a5cbf2abb3b7bdf22e4c2dd86c94cab01d066b7979f62aa84807f22abb2d451b3569c6af00fd9643792426b6175d14143', 'kasir');

-- BAHAN BAKU
INSERT INTO materials (id, name, category, unit, stock, min_stock, cost_per_unit, tag) VALUES
  (1, 'Biji Kopi Arabica Gayo', 'Biji Kopi', 'g', 2450, 500, 250, 'shot_bean'),
  (2, 'Biji Kopi Robusta Dampit', 'Biji Kopi', 'g', 1800, 500, 180, NULL),
  (3, 'Fresh Milk Ultra', 'Susu & Dairy', 'ml', 8500, 2000, 22, 'milk_regular'),
  (4, 'Oat Milk Oatly', 'Susu & Dairy', 'ml', 950, 1500, 48, 'milk_oat'),
  (5, 'Sirup Gula Aren Asli', 'Sirup & Pemanis', 'ml', 1200, 500, 35, NULL),
  (6, 'Sirup Vanilla Monin', 'Sirup & Pemanis', 'ml', 400, 500, 70, NULL),
  (7, 'Bubuk Cokelat Dark Premium', 'Powder', 'g', 1200, 400, 90, NULL),
  (8, 'Bubuk Matcha Uji Premium', 'Powder', 'g', 650, 300, 150, NULL),
  (9, 'Paper Cup 12oz Regular', 'Kemasan', 'pcs', 180, 50, 450, 'cup_regular'),
  (10, 'Paper Cup 16oz Large', 'Kemasan', 'pcs', 35, 50, 550, 'cup_large'),
  (11, 'Cup Lid (Tutup Cup)', 'Kemasan', 'pcs', 210, 60, 250, NULL),
  (12, 'Sedotan Ramah Lingkungan', 'Kemasan', 'pcs', 340, 80, 100, NULL),
  (13, 'Butter Croissant Dough (Frozen)', 'Pastry', 'pcs', 24, 10, 8000, NULL),
  (14, 'Fudge Brownies Slice', 'Pastry', 'pcs', 18, 8, 9000, NULL);

-- MENU
INSERT INTO products (id, name, category, price, available, image, description) VALUES
  (1, 'Caffè Latte', 'Espresso Based', 25000, 1, 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=500&auto=format&fit=crop&q=80', 'Espresso kaya rasa dipadu dengan steamed fresh milk yang lembut dengan microfoam halus.'),
  (2, 'Kopi Susu Gula Aren', 'Espresso Based', 22000, 1, 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=500&auto=format&fit=crop&q=80', 'Signature Kopi Lokal: Double shot espresso, fresh milk creamy, dan sirup gula aren organik harum.'),
  (3, 'Americano / Long Black', 'Espresso Based', 18000, 1, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=500&auto=format&fit=crop&q=80', 'Espresso Arabica murni dengan air mineral panas atau dingin, rasa bersih dan segar.'),
  (4, 'Cappuccino', 'Espresso Based', 26000, 1, 'https://images.unsplash.com/photo-1534778101976-62847782c213?w=500&auto=format&fit=crop&q=80', 'Komposisi seimbang espresso, steamed milk, dan foam tebal bertabur bubuk cokelat.'),
  (5, 'Caramel Macchiato', 'Espresso Based', 29000, 1, 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=500&auto=format&fit=crop&q=80', 'Fresh milk dingin dengan sirup vanilla, espresso poured over, dan drizzle caramel lezat.'),
  (6, 'Manual Brew V60 Gayo', 'Manual Brew', 28000, 1, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=500&auto=format&fit=crop&q=80', 'Single origin Arabica Aceh Gayo diseduh perlahan dengan V60. Notes buah tropis dan aftertaste manis.'),
  (7, 'Japanese Iced Drip', 'Manual Brew', 30000, 1, 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=500&auto=format&fit=crop&q=80', 'Seduhan pour-over langsung jatuh di atas es batu, mengunci aroma cerah kopi Arabica.'),
  (8, 'Matcha Uji Latte', 'Non-Coffee', 27000, 1, 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=500&auto=format&fit=crop&q=80', 'Authentic ceremonial grade Matcha dari Kyoto dipadu dengan fresh milk lembut.'),
  (9, 'Signature Dark Chocolate', 'Non-Coffee', 25000, 1, 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=500&auto=format&fit=crop&q=80', 'Kakao artisan Indonesia 70% dengan susu segar, tebal dan tidak terlalu manis.'),
  (10, 'Butter Croissant Crispy', 'Snacks / Pastry', 20000, 1, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=500&auto=format&fit=crop&q=80', 'Croissant flaky berlapis mentega Prancis murni, dipanggang hangat setiap pagi.'),
  (11, 'Espresso Fudge Brownies', 'Snacks / Pastry', 22000, 1, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=500&auto=format&fit=crop&q=80', 'Brownies padat berkilau dengan sentuhan espresso shot dan taburan sea salt.');

-- RESEP (BOM)
INSERT INTO recipes (product_id, material_id, quantity) VALUES
  (1, 1, 18),
  (1, 3, 150),
  (1, 9, 1),
  (1, 11, 1),
  (2, 1, 18),
  (2, 3, 120),
  (2, 5, 25),
  (2, 9, 1),
  (2, 11, 1),
  (2, 12, 1),
  (3, 1, 18),
  (3, 9, 1),
  (3, 11, 1),
  (4, 1, 18),
  (4, 3, 130),
  (4, 7, 2),
  (4, 9, 1),
  (4, 11, 1),
  (5, 1, 18),
  (5, 3, 140),
  (5, 6, 20),
  (5, 9, 1),
  (5, 11, 1),
  (6, 1, 15),
  (6, 9, 1),
  (6, 11, 1),
  (7, 1, 18),
  (7, 9, 1),
  (7, 11, 1),
  (7, 12, 1),
  (8, 8, 8),
  (8, 3, 150),
  (8, 9, 1),
  (8, 11, 1),
  (9, 7, 25),
  (9, 3, 150),
  (9, 9, 1),
  (9, 11, 1),
  (10, 13, 1),
  (11, 14, 1);

-- SHIFT AKTIF (dibuka 5 jam lalu oleh kasir)
INSERT INTO shifts (id, opened_by, opened_by_name, opened_at, starting_cash, notes, is_open) VALUES
  (1, 2, 'Bima (Barista)', DATE_SUB(NOW(), INTERVAL 5 HOUR), 250000, 'Modal laci pagi pecahan 10k, 20k, 50k', 1);

-- CONTOH TRANSAKSI HARI INI
INSERT INTO transactions (id, code, order_number, user_id, shift_id, cashier_name, order_type, customer_name, subtotal, tax, total, payment_method, cash_received, change_amount, status, created_at) VALUES
  (1, 'TRX-1001', '#01', 2, 1, 'Bima (Barista)', 'Dine-In (Meja 02)', 'Arya', 64000, 6400, 70400, 'QRIS', 70400, 0, 'COMPLETED', DATE_SUB(NOW(), INTERVAL 210 MINUTE));
INSERT INTO transaction_items (transaction_id, product_id, name, unit_price, quantity, subtotal, size, milk, sugar, ice, extra_shot, notes) VALUES
  (1, 2, 'Kopi Susu Gula Aren', 22000, 2, 44000, 'Regular', 'Fresh Milk', 'Normal', 'Normal Ice', 0, NULL),
  (1, 10, 'Butter Croissant Crispy', 20000, 1, 20000, 'Regular', 'None', 'None', 'None', 0, 'Dipanaskan');

INSERT INTO transactions (id, code, order_number, user_id, shift_id, cashier_name, order_type, customer_name, subtotal, tax, total, payment_method, cash_received, change_amount, status, created_at) VALUES
  (2, 'TRX-1002', '#02', 2, 1, 'Bima (Barista)', 'Takeaway', 'Siti Rahma', 31000, 3100, 34100, 'Tunai', 50000, 15900, 'COMPLETED', DATE_SUB(NOW(), INTERVAL 132 MINUTE));
INSERT INTO transaction_items (transaction_id, product_id, name, unit_price, quantity, subtotal, size, milk, sugar, ice, extra_shot, notes) VALUES
  (2, 1, 'Caffè Latte', 31000, 1, 31000, 'Large', 'Oat Milk', 'Less Sugar', 'Less Ice', 0, 'Less ice please');

INSERT INTO transactions (id, code, order_number, user_id, shift_id, cashier_name, order_type, customer_name, subtotal, tax, total, payment_method, cash_received, change_amount, status, created_at) VALUES
  (3, 'TRX-1003', '#03', 2, 1, 'Bima (Barista)', 'Dine-In (Meja 05)', 'Doni', 50000, 5000, 55000, 'E-Wallet', 55000, 0, 'COMPLETED', DATE_SUB(NOW(), INTERVAL 66 MINUTE));
INSERT INTO transaction_items (transaction_id, product_id, name, unit_price, quantity, subtotal, size, milk, sugar, ice, extra_shot, notes) VALUES
  (3, 6, 'Manual Brew V60 Gayo', 28000, 1, 28000, 'Regular', 'None', 'None', 'Hot', 0, 'Hot brew'),
  (3, 11, 'Espresso Fudge Brownies', 22000, 1, 22000, 'Regular', 'None', 'None', 'None', 0, NULL);

