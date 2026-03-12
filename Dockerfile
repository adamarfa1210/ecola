FROM node:20-alpine

# Buat direktori kerja
WORKDIR /usr/src/app

# Salin package.json dan package-lock.json
COPY package*.json ./

# Instal dependensi
RUN npm install

# Salin semua source code
COPY . .

# Ekspos port aplikasi
EXPOSE 3000

# Jalankan perintah awal
CMD ["npm", "run", "dev"]
