-- =====================================================================
--  KEDAI RUMBUR - POS & Inventory (BOM)
--  Skema database MySQL / MariaDB (Laragon)
--  Dijalankan otomatis oleh:  npm run db:setup
--  Atau import manual di HeidiSQL / phpMyAdmin: schema.sql dulu, lalu seed.sql
-- =====================================================================

CREATE DATABASE IF NOT EXISTS rumbur_pos
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE rumbur_pos;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS stock_movements;
DROP TABLE IF EXISTS transaction_items;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS shifts;
DROP TABLE IF EXISTS recipes;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS materials;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. PENGGUNA (kasir & owner) ------------------------------------------
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,            -- hash scrypt, BUKAN teks asli
  role          ENUM('owner','kasir') NOT NULL DEFAULT 'kasir',
  active        TINYINT(1) NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. BAHAN BAKU --------------------------------------------------------
--  tag = penanda bahan khusus untuk aturan modifier BOM:
--   milk_regular -> diganti milk_oat bila pelanggan pilih Oat Milk
--   milk_oat     -> bahan pengganti susu
--   cup_regular  -> diganti cup_large bila pelanggan pilih Large
--   cup_large    -> bahan pengganti cup
--   shot_bean    -> biji kopi yang terpotong untuk Extra Shot (9 g)
CREATE TABLE materials (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  category      VARCHAR(60)  NOT NULL,
  unit          VARCHAR(20)  NOT NULL,            -- g, ml, pcs, botol
  stock         DECIMAL(12,2) NOT NULL DEFAULT 0,
  min_stock     DECIMAL(12,2) NOT NULL DEFAULT 0, -- batas stok menipis
  cost_per_unit DECIMAL(12,2) NOT NULL DEFAULT 0, -- dasar hitung HPP
  tag           VARCHAR(30) NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. MENU / PRODUK -----------------------------------------------------
CREATE TABLE products (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  category    VARCHAR(60)  NOT NULL,
  price       INT UNSIGNED NOT NULL,
  available   TINYINT(1) NOT NULL DEFAULT 1,
  image       MEDIUMTEXT NULL,                    -- URL atau data-URL foto
  description VARCHAR(255) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. RESEP / BILL OF MATERIALS (produk -> bahan) -------------------------
CREATE TABLE recipes (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  product_id  INT UNSIGNED NOT NULL,
  material_id INT UNSIGNED NOT NULL,
  quantity    DECIMAL(12,2) NOT NULL,             -- takaran per 1 porsi
  UNIQUE KEY uq_recipe (product_id, material_id),
  CONSTRAINT fk_recipe_product  FOREIGN KEY (product_id)  REFERENCES products(id)  ON DELETE CASCADE,
  CONSTRAINT fk_recipe_material FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. SHIFT KASIR & LACI UANG --------------------------------------------
CREATE TABLE shifts (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  opened_by      INT UNSIGNED NULL,
  opened_by_name VARCHAR(100) NOT NULL,
  opened_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  starting_cash  INT UNSIGNED NOT NULL DEFAULT 0,
  notes          VARCHAR(255) NULL,
  is_open        TINYINT(1) NOT NULL DEFAULT 1,
  closed_at      DATETIME NULL,
  expected_cash  INT NULL,
  actual_cash    INT NULL,
  discrepancy    INT NULL,                        -- + kelebihan / - kekurangan
  CONSTRAINT fk_shift_user FOREIGN KEY (opened_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 6. TRANSAKSI ---------------------------------------------------------
CREATE TABLE transactions (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code           VARCHAR(20) NULL UNIQUE,         -- TRX-1001, dst.
  order_number   VARCHAR(10) NOT NULL,            -- #01 (reset tiap hari)
  user_id        INT UNSIGNED NULL,
  shift_id       INT UNSIGNED NULL,
  cashier_name   VARCHAR(100) NOT NULL,
  order_type     VARCHAR(40)  NOT NULL,           -- Dine-In (Meja 02) / Takeaway
  customer_name  VARCHAR(100) NOT NULL DEFAULT 'Pelanggan',
  subtotal       INT UNSIGNED NOT NULL,
  tax            INT UNSIGNED NOT NULL,           -- PB1 10%
  total          INT UNSIGNED NOT NULL,
  payment_method ENUM('Tunai','QRIS','Transfer Bank','E-Wallet') NOT NULL,
  cash_received  INT UNSIGNED NOT NULL DEFAULT 0,
  change_amount  INT UNSIGNED NOT NULL DEFAULT 0,
  status         VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_trx_created (created_at),
  CONSTRAINT fk_trx_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE SET NULL,
  CONSTRAINT fk_trx_shift FOREIGN KEY (shift_id) REFERENCES shifts(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE transaction_items (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  transaction_id INT UNSIGNED NOT NULL,
  product_id     INT UNSIGNED NULL,
  name           VARCHAR(120) NOT NULL,           -- disalin agar riwayat tidak berubah
  unit_price     INT UNSIGNED NOT NULL,           -- sudah termasuk tambahan modifier
  quantity       INT UNSIGNED NOT NULL,
  subtotal       INT UNSIGNED NOT NULL,
  size           VARCHAR(20) NULL,
  milk           VARCHAR(30) NULL,
  sugar          VARCHAR(30) NULL,
  ice            VARCHAR(30) NULL,
  extra_shot     TINYINT(1) NOT NULL DEFAULT 0,
  notes          VARCHAR(255) NULL,
  CONSTRAINT fk_item_trx     FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
  CONSTRAINT fk_item_product FOREIGN KEY (product_id)     REFERENCES products(id)     ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. RIWAYAT PERGERAKAN STOK (jejak audit) --------------------------------
CREATE TABLE stock_movements (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  material_id    INT UNSIGNED NOT NULL,
  type           ENUM('sale','restock','adjust') NOT NULL,
  change_qty     DECIMAL(12,2) NOT NULL,          -- negatif = keluar
  balance_after  DECIMAL(12,2) NOT NULL,
  transaction_id INT UNSIGNED NULL,
  user_id        INT UNSIGNED NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_mov_material (material_id, created_at),
  CONSTRAINT fk_mov_material FOREIGN KEY (material_id)    REFERENCES materials(id)    ON DELETE CASCADE,
  CONSTRAINT fk_mov_trx      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
  CONSTRAINT fk_mov_user     FOREIGN KEY (user_id)        REFERENCES users(id)        ON DELETE SET NULL
) ENGINE=InnoDB;
