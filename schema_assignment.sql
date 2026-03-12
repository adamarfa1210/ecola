-- Create Lokasi table
CREATE TABLE IF NOT EXISTS Lokasi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    alamat TEXT NOT NULL,
    koordinat VARCHAR(100) NOT NULL
);

-- Create Penugasan table
CREATE TABLE IF NOT EXISTS Penugasan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_lokasi INT NOT NULL,
    pengumpul_id VARCHAR(50) NOT NULL,
    tanggal DATE NOT NULL,
    shift ENUM('1', '2') NOT NULL,
    status_kehadiran ENUM('Hadir', 'Telat', 'Tidak Hadir', 'Belum Absen') DEFAULT 'Belum Absen',
    waktu_absen DATETIME NULL,
    FOREIGN KEY (id_lokasi) REFERENCES Lokasi(id),
    FOREIGN KEY (pengumpul_id) REFERENCES User(user_id)
);
