USE my_database;

-- Disable trigger while we update
-- Because MySQL doesn't have ALTER TRIGGER or DISABLE TRIGGER, we just temporarily drop it 
-- but we just recreated it in fix_trigger, so we will do a manual update without firing it anyway.
-- Wait, update statements DO NOT fire BEFORE INSERT triggers, so we're safe.

-- 1. Create a temporary mapping table to hold the new sequential IDs
DROP TEMPORARY TABLE IF EXISTS TempUserIds;
CREATE TEMPORARY TABLE TempUserIds (
  id INT PRIMARY KEY,
  peran VARCHAR(50),
  new_seq INT
);

-- 2. Populate the temporary table with a calculated sequence number partitioned by 'peran'
-- We use a variable to keep track of the sequence per role.
SET @row_num := 0;
SET @current_role := '';

INSERT INTO TempUserIds (id, peran, new_seq)
SELECT 
  id, 
  peran,
  @row_num := IF(@current_role = peran, @row_num + 1, 1) AS new_seq,
  @current_role := peran
FROM (
  SELECT id, peran 
  FROM `User` 
  ORDER BY peran, id
) AS sorted_users;

-- 3. Update the main table using the temporary sequence mapping
UPDATE `User` u
JOIN TempUserIds t ON u.id = t.id
SET u.user_id = CASE 
  WHEN u.peran IN ('USER', 'UMKM') THEN CONCAT('UMKM', LPAD(t.new_seq, 4, '0'))
  WHEN u.peran = 'PENGUMPUL'       THEN CONCAT('PGPL', LPAD(t.new_seq, 4, '0'))
  WHEN u.peran = 'ADMIN'           THEN CONCAT('ADMIN', LPAD(t.new_seq, 3, '0'))
  WHEN u.peran = 'SUPER_ADMIN'     THEN CONCAT('SADMIN', LPAD(t.new_seq, 3, '0'))
  WHEN u.peran = 'OWNER'           THEN CONCAT('OWNER', LPAD(t.new_seq, 3, '0'))
  ELSE CONCAT('UMKM', LPAD(t.new_seq, 4, '0'))
END;

-- Clean up
DROP TEMPORARY TABLE TempUserIds;
