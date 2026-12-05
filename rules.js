/**
 * rules.js — Basis pengetahuan Sistem Pakar Diagnosis Kesehatan Tanaman Hias "Daunku"
 * Sumber pengetahuan: panduan perawatan tanaman hias (lihat bagian Referensi pada README.md);
 * nilai CF pakar (cf) ditetapkan secara subjektif berdasarkan kekuatan hubungan gejala-penyakit
 * dan WAJIB divalidasi pakar/praktisi apabila dipakai di luar tugas akademik.
 */
(function (root) {
  // Gejala (fakta dasar yang dimasukkan pengguna)
  const GEJALA = [
    { id: "G01", teks: "Daun menguning (terutama daun bagian bawah)", grup: "Daun" },
    { id: "G02", teks: "Ujung atau tepi daun cokelat dan kering", grup: "Daun" },
    { id: "G03", teks: "Bercak cokelat atau hitam di permukaan daun", grup: "Daun" },
    { id: "G04", teks: "Lapisan serbuk putih seperti tepung di permukaan daun", grup: "Daun" },
    { id: "G05", teks: "Media tanam selalu basah atau becek", grup: "Batang dan media tanam" },
    { id: "G06", teks: "Pangkal batang lunak dan berbau busuk", grup: "Batang dan media tanam" },
    { id: "G07", teks: "Daun layu padahal media tanam lembap", grup: "Batang dan media tanam" },
    { id: "G08", teks: "Daun layu dan media tanam kering", grup: "Batang dan media tanam" },
    { id: "G09", teks: "Bintik halus atau jaring tipis di sisi bawah daun", grup: "Hama" },
    { id: "G10", teks: "Serangga kecil seperti kapas putih menempel di batang atau ketiak daun", grup: "Hama" },
    { id: "G11", teks: "Pertumbuhan lambat dan warna daun pucat", grup: "Kondisi umum" },
    { id: "G12", teks: "Daun rontok", grup: "Kondisi umum" },
    { id: "G13", teks: "Cairan lengket pada daun atau batang", grup: "Hama" },
    { id: "G14", teks: "Daun menggulung atau keriting", grup: "Daun" }
  ];

  // Kondisi antara (fakta turunan hasil inferensi tingkat 1)
  const KONDISI = [
    { id: "C1", teks: "Media tanam kelebihan air" },
    { id: "C2", teks: "Gangguan pada perakaran" },
    { id: "C3", teks: "Aktivitas hama penghisap cairan" }
  ];

  // Kesimpulan akhir (penyakit/gangguan) beserta saran penanganan
  const PENYAKIT = [
    { id: "P01", nama: "Busuk akar", penyebab: "Penyiraman berlebihan atau drainase buruk sehingga akar kekurangan oksigen dan diserang jamur.",
      solusi: ["Hentikan penyiraman dan keluarkan tanaman dari pot.", "Potong akar yang lunak, cokelat, atau berbau busuk dengan gunting steril.", "Pindahkan ke media baru yang porous (campuran sekam bakar, pasir, kompos) dan pot berlubang drainase.", "Siram kembali hanya ketika 2–3 cm lapisan atas media sudah kering."] },
    { id: "P02", nama: "Embun tepung (powdery mildew)", penyebab: "Jamur yang berkembang pada kondisi lembap dengan sirkulasi udara buruk.",
      solusi: ["Pisahkan tanaman dari tanaman sehat.", "Buang daun yang tertutup serbuk putih.", "Perbaiki sirkulasi udara dan hindari menyiram dari atas daun.", "Semprot fungisida nabati atau larutan baking soda encer sesuai petunjuk."] },
    { id: "P03", nama: "Tungau laba-laba", penyebab: "Hama sangat kecil yang menghisap cairan daun, berkembang cepat pada udara kering dan panas.",
      solusi: ["Bilas daun, terutama sisi bawah, dengan air mengalir.", "Semprot larutan sabun insektisida atau minyak nimba setiap 5–7 hari.", "Naikkan kelembapan udara di sekitar tanaman.", "Periksa tanaman lain di dekatnya."] },
    { id: "P04", nama: "Kutu putih (mealybug)", penyebab: "Serangga penghisap bertubuh lunak yang menghasilkan embun madu (cairan lengket).",
      solusi: ["Lap serangga dengan kapas yang dibasahi alkohol 70%.", "Semprot sabun insektisida pada seluruh bagian tanaman.", "Karantina tanaman minimal dua minggu.", "Ulangi pemeriksaan tiap minggu."] },
    { id: "P05", nama: "Kekurangan air", penyebab: "Frekuensi penyiraman terlalu jarang atau media tanam cepat kering.",
      solusi: ["Siram perlahan hingga air keluar dari lubang drainase.", "Atur jadwal siram yang konsisten.", "Tambahkan bahan penahan air pada media, misalnya cocopeat.", "Hindari paparan matahari siang yang terlalu terik."] },
    { id: "P06", nama: "Bercak daun (leaf spot)", penyebab: "Infeksi jamur atau bakteri pada daun yang basah dalam waktu lama.",
      solusi: ["Pangkas dan buang daun yang bercak.", "Siram pada media, bukan pada daun.", "Berikan jarak antar tanaman agar sirkulasi baik.", "Gunakan fungisida bila bercak terus meluas."] },
    { id: "P07", nama: "Kekurangan cahaya atau nutrisi", penyebab: "Intensitas cahaya rendah atau media tanam miskin hara.",
      solusi: ["Pindahkan tanaman ke tempat dengan cahaya terang tidak langsung.", "Berikan pupuk seimbang (NPK) dosis rendah tiap 2–4 minggu.", "Ganti sebagian media tanam setiap 6–12 bulan.", "Amati perkembangan daun baru selama 3–4 minggu."] }
  ];

  /**
   * Aturan produksi: JIKA semua premis (AND) MAKA kesimpulan, dengan CF pakar.
   * Tingkat 1: gejala -> kondisi antara. Tingkat 2: gejala/kondisi -> penyakit.
   */
  const ATURAN = [
    { id: "R01", jika: ["G05", "G01"], maka: "C1", cf: 0.8 },
    { id: "R02", jika: ["G07", "G05"], maka: "C2", cf: 0.7 },
    { id: "R03", jika: ["G06"],        maka: "C2", cf: 0.9 },
    { id: "R04", jika: ["G13"],        maka: "C3", cf: 0.6 },
    { id: "R05", jika: ["G09"],        maka: "C3", cf: 0.7 },
    { id: "R06", jika: ["G10"],        maka: "C3", cf: 0.7 },
    { id: "R07", jika: ["C1", "C2"],    maka: "P01", cf: 0.9 },
    { id: "R08", jika: ["C2", "G12"],   maka: "P01", cf: 0.7 },
    { id: "R09", jika: ["G04"],         maka: "P02", cf: 0.9 },
    { id: "R10", jika: ["G04", "G14"],  maka: "P02", cf: 0.8 },
    { id: "R11", jika: ["C3", "G09"],   maka: "P03", cf: 0.85 },
    { id: "R12", jika: ["C3", "G10"],   maka: "P04", cf: 0.85 },
    { id: "R13", jika: ["G08", "G02"],  maka: "P05", cf: 0.8 },
    { id: "R14", jika: ["G08", "G12"],  maka: "P05", cf: 0.7 },
    { id: "R15", jika: ["G03", "G05"],  maka: "P06", cf: 0.75 },
    { id: "R16", jika: ["G03", "G01"],  maka: "P06", cf: 0.6 },
    { id: "R17", jika: ["G11", "G01"],  maka: "P07", cf: 0.6 },
    { id: "R18", jika: ["G11", "G02"],  maka: "P07", cf: 0.5 }
  ];

  // Skala keyakinan pengguna -> nilai CF user
  const SKALA = [
    { nilai: 0,   label: "Tidak ada" },
    { nilai: 0.4, label: "Ragu-ragu" },
    { nilai: 0.6, label: "Cukup yakin" },
    { nilai: 0.8, label: "Yakin" },
    { nilai: 1.0, label: "Sangat yakin" }
  ];

  // Pasangan gejala yang saling bertentangan (dipakai untuk validasi input)
  const KONTRADIKSI = [
    ["G05", "G08", "Media tidak mungkin sekaligus basah/becek (G05) dan kering (G08)."],
    ["G07", "G08", "Daun layu tidak mungkin sekaligus pada media lembap (G07) dan media kering (G08)."]
  ];

  const data = { GEJALA, KONDISI, PENYAKIT, ATURAN, SKALA, KONTRADIKSI };
  if (typeof module !== "undefined" && module.exports) module.exports = data;
  else root.KB = data;
})(typeof window !== "undefined" ? window : globalThis);
