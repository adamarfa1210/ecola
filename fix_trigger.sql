USE my_database;

DROP TRIGGER IF EXISTS before_insert_user;

DELIMITER //

CREATE TRIGGER before_insert_user
BEFORE INSERT ON `User`
FOR EACH ROW
BEGIN
  DECLARE next_id INT DEFAULT 1;
  DECLARE prefix VARCHAR(10);
  DECLARE max_seq INT DEFAULT 0;

  -- 1. Tentukan prefix berdasarkan peran
  SET prefix = CASE NEW.peran
    WHEN 'USER'        THEN 'UMKM'
    WHEN 'UMKM'        THEN 'UMKM'
    WHEN 'PENGUMPUL'   THEN 'PGPL'
    WHEN 'ADMIN'       THEN 'ADMIN'
    WHEN 'SUPER_ADMIN' THEN 'SADMIN'
    WHEN 'OWNER'       THEN 'OWNER'
    ELSE 'UMKM'
  END;

  -- 2. Cari angka sequence terbesar khusus untuk prefix ini
  -- Asumsi format SELALU Prefix + Angka (misal: PGPL0001)
  SELECT COALESCE(MAX(CAST(SUBSTRING(user_id, LENGTH(prefix) + 1) AS UNSIGNED)), 0)
  INTO max_seq
  FROM `User`
  WHERE peran = NEW.peran;

  -- Jika belum ada data sama sekali atau pencarian di atas mengembalikan 0 tapi tabel tidak kosong,
  -- mungkin format lama rusak. Namun skrip perbaikan akan mengurus data lama.
  
  -- 3. Set global ID (Numerical Primary Key)
  SELECT COALESCE(MAX(id), 0) + 1 INTO next_id FROM `User`;
  SET NEW.id = next_id;

  -- 4. Set user_id (Role-based ID)
  SET next_id = max_seq + 1;
  
  SET NEW.user_id = CASE prefix
    WHEN 'UMKM'   THEN CONCAT(prefix, LPAD(next_id, 4, '0'))
    WHEN 'PGPL'   THEN CONCAT(prefix, LPAD(next_id, 4, '0'))
    WHEN 'ADMIN'  THEN CONCAT(prefix, LPAD(next_id, 3, '0'))
    WHEN 'SADMIN' THEN CONCAT(prefix, LPAD(next_id, 3, '0'))
    WHEN 'OWNER'  THEN CONCAT(prefix, LPAD(next_id, 3, '0'))
    ELSE CONCAT(prefix, LPAD(next_id, 4, '0'))
  END;

END;
//

DELIMITER ;
