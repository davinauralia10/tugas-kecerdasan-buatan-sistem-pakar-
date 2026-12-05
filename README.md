# Daunku — Sistem Pakar Diagnosis Kesehatan Tanaman Hias

Aplikasi sistem pakar berbasis aturan (**forward chaining + Certainty Factor**) untuk menduga penyebab masalah pada tanaman hias dari gejala yang diamati, lengkap dengan alasan, tingkat keyakinan, dan saran perawatan.

## 1. Judul, Deskripsi, dan Identitas

| | |
|---|---|
| Nama aplikasi | Daunku |
| Domain | Identifikasi penyakit dan gangguan tanaman hias daun dalam ruangan |
| Nama | Davina Auralia Fahtur Salsabil |
| NIM | 241011403320 |
| Kelas | 05TPLP013/V.410 |
| Mata kuliah | Kecerdasan Buatan |
| Dosen pengampu | Hardiansyah, S.Kom., M.M., M.Kom |

**Fungsi.** Pengguna memilih gejala dan seberapa yakin ia melihatnya. Sistem menalar dengan aturan JIKA–MAKA, lalu menampilkan diagnosis berperingkat, aturan yang aktif, jejak perhitungan, dan saran perawatan.

> **Disclaimer.** Aplikasi ini bersifat edukatif dan prototipe akademik. Hasilnya adalah dugaan awal, bukan pengganti pemeriksaan oleh ahli tanaman. Nilai CF pakar ditetapkan pengembang berdasarkan literatur dan belum divalidasi pakar.

## 2. Teknologi dan Cara Menjalankan

**Teknologi:** JavaScript (tanpa framework), HTML5, CSS3. **Tidak ada dependensi** yang perlu diinstal.

**Prasyarat**

- Peramban modern (Chrome, Edge, atau Firefox) untuk menjalankan aplikasi.
- Node.js 18 atau lebih baru, *hanya* bila ingin menjalankan pengujian otomatis.

**Menjalankan aplikasi**

1. Unduh atau *clone* repositori: `git clone <url-repositori>`
2. Masuk ke folder proyek: `cd daunku-sistem-pakar`
3. Buka `index.html` dengan klik ganda (atau buka `app/index.html`).
4. Alternatif lewat server lokal: `python -m http.server 8000`, lalu buka http://localhost:8000.

**Menjalankan pengujian otomatis**

```bash
node tests/run-tests.js
```

**Struktur direktori**

```
daunku-sistem-pakar/
├── README.md                    # dokumentasi utama
├── index.html                   # pengalih ke app/index.html
├── knowledge_base/
│   └── rules.js                 # basis pengetahuan: gejala, kondisi, gangguan, aturan + CF
├── engine/
│   └── inference_engine.js      # validasi, forward chaining, Certainty Factor, jejak inferensi
├── app/
│   ├── index.html               # antarmuka web
│   ├── main.js                  # logika antarmuka (form, hasil, uji skenario)
│   └── style.css
├── tests/
│   ├── test_cases.js            # skenario uji + fungsi penjalan skenario
│   └── run-tests.js             # pemeriksaan basis pengetahuan dan pengujian otomatis (CLI)
└── docs/img/                    # tangkapan layar dan diagram
```

Pemisahan tanggung jawab: basis pengetahuan (`knowledge_base`), mesin inferensi (`engine`), dan antarmuka (`app`) berada di modul terpisah. Mesin inferensi tidak bergantung pada antarmuka sehingga dapat diuji lewat CLI.

## 3. Basis Pengetahuan (Knowledge Base)

**Sumber rujukan:** Agrios (2005) *Plant Pathology*; Kusumadewi (2003); Russell & Norvig (2021); Shortliffe & Buchanan (1975) untuk CF. Hubungan gejala–gangguan dirangkum dari literatur fitopatologi dan hortikultura umum, lalu diformalkan menjadi aturan oleh pengembang. Lihat bagian [Referensi](#referensi).

**Skala keyakinan pengguna (CF user):** Tidak ada = 0; Ragu-ragu = 0,4; Cukup yakin = 0,6; Yakin = 0,8; Sangat yakin = 1,0.

### Gejala (14)

| Kode | Gejala | Kelompok |
|---|---|---|
| G01 | Daun menguning (terutama daun bagian bawah) | Daun |
| G02 | Ujung atau tepi daun cokelat dan kering | Daun |
| G03 | Bercak cokelat atau hitam di permukaan daun | Daun |
| G04 | Lapisan serbuk putih seperti tepung di permukaan daun | Daun |
| G05 | Media tanam selalu basah atau becek | Batang dan media tanam |
| G06 | Pangkal batang lunak dan berbau busuk | Batang dan media tanam |
| G07 | Daun layu padahal media tanam lembap | Batang dan media tanam |
| G08 | Daun layu dan media tanam kering | Batang dan media tanam |
| G09 | Bintik halus atau jaring tipis di sisi bawah daun | Hama |
| G10 | Serangga kecil seperti kapas putih menempel di batang atau ketiak daun | Hama |
| G11 | Pertumbuhan lambat dan warna daun pucat | Kondisi umum |
| G12 | Daun rontok | Kondisi umum |
| G13 | Cairan lengket pada daun atau batang | Hama |
| G14 | Daun menggulung atau keriting | Daun |

### Kondisi antara dan kesimpulan (3 + 7)

| Kode | Nama | Keterangan |
|---|---|---|
| C1 | Media tanam kelebihan air | Kondisi antara (hasil inferensi tingkat 1) |
| C2 | Gangguan pada perakaran | Kondisi antara (hasil inferensi tingkat 1) |
| C3 | Aktivitas hama penghisap cairan | Kondisi antara (hasil inferensi tingkat 1) |
| P01 | Busuk akar | Penyiraman berlebihan atau drainase buruk sehingga akar kekurangan oksigen dan diserang jamur. |
| P02 | Embun tepung (powdery mildew) | Jamur yang berkembang pada kondisi lembap dengan sirkulasi udara buruk. |
| P03 | Tungau laba-laba | Hama sangat kecil yang menghisap cairan daun, berkembang cepat pada udara kering dan panas. |
| P04 | Kutu putih (mealybug) | Serangga penghisap bertubuh lunak yang menghasilkan embun madu (cairan lengket). |
| P05 | Kekurangan air | Frekuensi penyiraman terlalu jarang atau media tanam cepat kering. |
| P06 | Bercak daun (leaf spot) | Infeksi jamur atau bakteri pada daun yang basah dalam waktu lama. |
| P07 | Kekurangan cahaya atau nutrisi | Intensitas cahaya rendah atau media tanam miskin hara. |

### Aturan IF-THEN (18) beserta CF pakar

| Aturan | JIKA (semua terpenuhi) | MAKA | CF pakar |
|---|---|---|---|
| R01 | G05 Media tanam selalu basah atau becek **DAN** G01 Daun menguning (terutama daun bagian bawah) | C1 Media tanam kelebihan air | 0,8 |
| R02 | G07 Daun layu padahal media tanam lembap **DAN** G05 Media tanam selalu basah atau becek | C2 Gangguan pada perakaran | 0,7 |
| R03 | G06 Pangkal batang lunak dan berbau busuk | C2 Gangguan pada perakaran | 0,9 |
| R04 | G13 Cairan lengket pada daun atau batang | C3 Aktivitas hama penghisap cairan | 0,6 |
| R05 | G09 Bintik halus atau jaring tipis di sisi bawah daun | C3 Aktivitas hama penghisap cairan | 0,7 |
| R06 | G10 Serangga kecil seperti kapas putih menempel di batang atau ketiak daun | C3 Aktivitas hama penghisap cairan | 0,7 |
| R07 | C1 Media tanam kelebihan air **DAN** C2 Gangguan pada perakaran | P01 Busuk akar | 0,9 |
| R08 | C2 Gangguan pada perakaran **DAN** G12 Daun rontok | P01 Busuk akar | 0,7 |
| R09 | G04 Lapisan serbuk putih seperti tepung di permukaan daun | P02 Embun tepung (powdery mildew) | 0,9 |
| R10 | G04 Lapisan serbuk putih seperti tepung di permukaan daun **DAN** G14 Daun menggulung atau keriting | P02 Embun tepung (powdery mildew) | 0,8 |
| R11 | C3 Aktivitas hama penghisap cairan **DAN** G09 Bintik halus atau jaring tipis di sisi bawah daun | P03 Tungau laba-laba | 0,85 |
| R12 | C3 Aktivitas hama penghisap cairan **DAN** G10 Serangga kecil seperti kapas putih menempel di batang atau ketiak daun | P04 Kutu putih (mealybug) | 0,85 |
| R13 | G08 Daun layu dan media tanam kering **DAN** G02 Ujung atau tepi daun cokelat dan kering | P05 Kekurangan air | 0,8 |
| R14 | G08 Daun layu dan media tanam kering **DAN** G12 Daun rontok | P05 Kekurangan air | 0,7 |
| R15 | G03 Bercak cokelat atau hitam di permukaan daun **DAN** G05 Media tanam selalu basah atau becek | P06 Bercak daun (leaf spot) | 0,75 |
| R16 | G03 Bercak cokelat atau hitam di permukaan daun **DAN** G01 Daun menguning (terutama daun bagian bawah) | P06 Bercak daun (leaf spot) | 0,6 |
| R17 | G11 Pertumbuhan lambat dan warna daun pucat **DAN** G01 Daun menguning (terutama daun bagian bawah) | P07 Kekurangan cahaya atau nutrisi | 0,6 |
| R18 | G11 Pertumbuhan lambat dan warna daun pucat **DAN** G02 Ujung atau tepi daun cokelat dan kering | P07 Kekurangan cahaya atau nutrisi | 0,5 |

**Konsistensi basis pengetahuan.** `node tests/run-tests.js` memeriksa 82 hal secara otomatis: ID unik, semua premis dan kesimpulan terdaftar, CF pakar valid, tidak ada aturan ganda, tidak ada siklus, dan setiap kesimpulan punya aturan. Hasil terakhir: **lulus semua**. Pasangan gejala yang saling bertentangan (G05–G08 dan G07–G08) ditolak saat input.

## 4. Metode Inferensi dan Contoh Perhitungan

**Forward chaining.** Dimulai dari gejala pada memori kerja. Mesin berulang mencari aturan yang semua premisnya terpenuhi, memicunya, dan menambahkan kesimpulannya sebagai fakta baru (misalnya C1 menjadi premis R07). Aturan baru dipicu setelah fakta turunan yang menjadi premisnya *final*, yaitu tidak ada lagi aturan yang belum diproses yang menghasilkannya. Aturan yang premis gejalanya tidak ada akan dibuang.

**Certainty Factor.**

- CF premis = min(CF semua premis)
- CF aturan = CF premis × CF pakar
- CF gabungan (beberapa aturan, kesimpulan sama) = CF_lama + CF_baru × (1 − CF_lama)

![Diagram alir inferensi](docs/img/fig-flowchart.png)

### Contoh penelusuran (skenario S1: Busuk akar klasik)

Input: G05 = 0,8; G01 = 0,8; G06 = 1; G12 = 0,6

1. **R01**: JIKA G05 (Media tanam selalu basah atau becek) DAN G01 (Daun menguning (terutama daun bagian bawah)) MAKA C1 (Media tanam kelebihan air)  
   CF premis = min(0,8; 0,8) = 0,8; CF aturan = 0,8 × 0,8 = **0,64**  
   Fakta baru: C1 = 0,64
2. **R03**: JIKA G06 (Pangkal batang lunak dan berbau busuk) MAKA C2 (Gangguan pada perakaran)  
   CF premis = min(1) = 1; CF aturan = 1 × 0,9 = **0,9**  
   Fakta baru: C2 = 0,9
3. **R07**: JIKA C1 (Media tanam kelebihan air) DAN C2 (Gangguan pada perakaran) MAKA P01 (Busuk akar)  
   CF premis = min(0,64; 0,9) = 0,64; CF aturan = 0,64 × 0,9 = **0,576**  
   Fakta baru: P01 = 0,576
4. **R08**: JIKA C2 (Gangguan pada perakaran) DAN G12 (Daun rontok) MAKA P01 (Busuk akar)  
   CF premis = min(0,9; 0,6) = 0,6; CF aturan = 0,6 × 0,7 = **0,42**  
   Kesimpulan sudah ada (0,576), digabung: 0,576 + 0,42 × (1 − 0,576) = **0,7541**

Hasil akhir: **Busuk akar = 0,7541 (75,4%)**. Aturan R02 tidak dipicu karena G07 tidak dilaporkan.

## 5. Fitur Penjelasan (Explanation Facility)

Setelah tombol **Diagnosa** ditekan, halaman hasil menampilkan:

- **Dugaan utama** beserta persentase dan label keyakinan, serta **semua kemungkinan** yang terurut menurut CF.
- **Fakta terpenuhi**: gejala yang dilaporkan beserta CF-nya, dan kondisi antara yang terbentuk.
- **Aturan aktif (fired rules)** dan **tabel langkah inferensi** berisi aturan, premis, kesimpulan, perhitungan CF premis × CF pakar, dan penggabungan CF.
- **Saran perawatan** dan penyebab untuk diagnosis utama.
- Bila tidak ada aturan yang cocok, sistem menyatakan belum ditemukan dugaan, tidak memaksakan jawaban.

![Halaman hasil](docs/img/03-hasil.png)

Halaman **Basis Pengetahuan** menampilkan seluruh gejala dan aturan, dan halaman **Uji Skenario** menjalankan semua skenario dari browser.

## 6. Skenario Pengujian

Dijalankan dengan `node tests/run-tests.js` dan halaman *Uji Skenario*. Keduanya memakai fungsi yang sama (`tests/test_cases.js`). Hasil: **9/9 sesuai**.

| ID | Skenario | Input (gejala dan CF) | Hasil diharapkan | Keluaran aplikasi | Status |
|---|---|---|---|---|---|
| S1 | Busuk akar klasik | G05 (0,8), G01 (0,8), G06 (1), G12 (0,6) | Diagnosis utama: Busuk akar | Busuk akar (75,4%) | Sesuai |
| S2 | Embun tepung | G04 (1), G14 (0,8) | Diagnosis utama: Embun tepung (powdery mildew) | Embun tepung (powdery mildew) (96,4%) | Sesuai |
| S3 | Tungau laba-laba | G09 (1), G14 (0,6) | Diagnosis utama: Tungau laba-laba | Tungau laba-laba (59,5%) | Sesuai |
| S4 | Kutu putih | G10 (1), G13 (0,8) | Diagnosis utama: Kutu putih (mealybug) | Kutu putih (mealybug) (71,7%) | Sesuai |
| S5 | Kekurangan air | G08 (1), G02 (0,8) | Diagnosis utama: Kekurangan air | Kekurangan air (64%) | Sesuai |
| S6 | Gejala campuran (bercak dan menguning) | G03 (0,8), G01 (0,6), G05 (0,6), G11 (0,8) | Diagnosis utama: Bercak daun (leaf spot) | Bercak daun (leaf spot) (64,8%); Kekurangan cahaya atau nutrisi (36%) | Sesuai |
| S7 | Validasi: gejala bertentangan | G05 (0,8), G08 (0,8) | Masukan ditolak dengan pesan kesalahan | Ditolak: Gejala bertentangan: Media tidak mungkin sekaligus basah/becek (G05) dan kering (G08). | Sesuai |
| S8 | Validasi: gejala kurang dari dua | G01 (0,8) | Masukan ditolak dengan pesan kesalahan | Ditolak: Pilih minimal 2 gejala yang Anda amati. | Sesuai |
| S9 | Tidak ada aturan yang cocok | G12 (0,8), G14 (0,8) | Tidak ada diagnosis | Tidak ada diagnosis | Sesuai |

Catatan: skenario disusun pengembang, jadi hasil ini menunjukkan implementasi konsisten dengan basis pengetahuan, bukan akurasi pada kasus tanaman nyata.

**Penanganan input dan error:** nama kosong atau tidak valid, kurang dari dua gejala, nilai di luar 0–1, gejala tidak dikenal, dan gejala bertentangan ditolak dengan pesan yang jelas (S7, S8). Kasus tanpa aturan yang cocok menghasilkan pesan "belum ditemukan dugaan" tanpa crash (S9).

## Keterbatasan

- Nilai CF pakar subjektif dan belum divalidasi pakar.
- Cakupan kecil (14 gejala, 7 gangguan); premis hanya memakai operator DAN.
- Belum ada riwayat konsultasi dan uji kepada pengguna nyata.

## Pengungkapan Penggunaan AI Generatif

Alat: Claude (Anthropic). Tujuan: membantu merancang dan memperbaiki kode program, menyusun serta merapikan dokumentasi proyek, dan membantu mengatasi kendala selama pengembangan. Seluruh keluaran telah diperiksa dan diuji oleh pemilik proyek.

## Referensi

- Agrios, G. N. (2005). *Plant Pathology* (5th ed.). Elsevier Academic Press.
- Kusumadewi, S. (2003). *Artificial Intelligence (Teknik dan Aplikasinya)*. Graha Ilmu.
- Russell, S., & Norvig, P. (2021). *Artificial Intelligence: A Modern Approach* (4th ed.). Pearson.
- Shortliffe, E. H., & Buchanan, B. G. (1975). A model of inexact reasoning in medicine. *Mathematical Biosciences, 23*(3–4), 351–379.
- Turban, E., Aronson, J. E., & Liang, T.-P. (2005). *Decision Support Systems and Intelligent Systems* (7th ed.). Pearson Prentice Hall.
