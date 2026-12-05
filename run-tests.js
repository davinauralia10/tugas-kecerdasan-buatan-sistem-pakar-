/**
 * Jalankan: node tests/run-tests.js
 * 1) Memeriksa konsistensi basis pengetahuan (ID unik, premis valid, tanpa aturan ganda, tanpa siklus).
 * 2) Menjalankan seluruh skenario uji terhadap mesin inferensi.
 */
const KB = require("../knowledge_base/rules.js");
const { SKENARIO, jalankanSkenario } = require("./test_cases.js");

function periksaBasis() {
  const masalah = []; let jumlah = 0;
  const cek = (kondisi, pesan) => { jumlah++; if (!kondisi) masalah.push(pesan); };
  const semuaId = [...KB.GEJALA, ...KB.KONDISI, ...KB.PENYAKIT].map((x) => x.id);
  cek(new Set(semuaId).size === semuaId.length, "ID fakta tidak unik");
  cek(new Set(KB.ATURAN.map((r) => r.id)).size === KB.ATURAN.length, "ID aturan tidak unik");
  const tanda = new Set();
  for (const r of KB.ATURAN) {
    cek(r.jika.length > 0 && r.jika.every((p) => semuaId.includes(p)), `${r.id}: premis tidak dikenal`);
    cek(semuaId.includes(r.maka) && !r.maka.startsWith("G"), `${r.id}: kesimpulan tidak valid`);
    cek(r.cf > 0 && r.cf <= 1, `${r.id}: CF pakar di luar (0,1]`);
    const kunci = [...r.jika].sort().join("+") + "=>" + r.maka;
    cek(!tanda.has(kunci), `${r.id}: duplikat aturan lain`); tanda.add(kunci);
  }
  // Tidak boleh ada siklus (kesimpulan yang menjadi premis aturan yang menghasilkannya)
  const hulu = {}; KB.ATURAN.forEach((r) => (hulu[r.maka] = (hulu[r.maka] || []).concat(r.jika)));
  const siklus = (id, jalur = []) => jalur.includes(id) || (hulu[id] || []).some((p) => siklus(p, [...jalur, id]));
  cek(!Object.keys(hulu).some((id) => siklus(id)), "Terdeteksi siklus pada aturan");
  KB.PENYAKIT.forEach((p) => cek(KB.ATURAN.some((r) => r.maka === p.id), `${p.id}: tidak ada aturan yang menyimpulkannya`));
  return { ok: masalah.length === 0, jumlah, masalah };
}

module.exports = { periksaBasis };

if (require.main === module) {
  const b = periksaBasis();
  console.log(`${b.ok ? "LULUS" : "GAGAL"} | Pemeriksaan basis pengetahuan (${b.jumlah} pemeriksaan)${b.masalah.length ? "\n  - " + b.masalah.join("\n  - ") : ""}`);
  let gagal = b.ok ? 0 : 1;
  for (const s of SKENARIO) {
    const { lulus, aktual } = jalankanSkenario(s);
    if (!lulus) gagal++;
    console.log(`${lulus ? "LULUS" : "GAGAL"} | ${s.id} ${s.nama}\n        -> ${aktual}`);
  }
  console.log(`\nRingkasan: ${SKENARIO.filter((s) => jalankanSkenario(s).lulus).length}/${SKENARIO.length} skenario lulus`);
  process.exit(gagal ? 1 : 0);
}
