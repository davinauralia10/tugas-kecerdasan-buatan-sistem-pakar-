/**
 * inference_engine.js — Mesin inferensi: Forward Chaining + Certainty Factor (CF).
 *
 * 1. Forward chaining : data (gejala) dipakai memicu aturan, hasil aturan (kondisi antara)
 *    menjadi fakta baru yang memicu aturan tingkat berikutnya, sampai tidak ada aturan baru.
 * 2. Certainty Factor : tiap fakta memiliki derajat keyakinan 0..1.
 *      CF premis (AND)        = min(CF semua premis)
 *      CF aturan              = CF premis x CF pakar
 *      CF gabungan (paralel)  = CFlama + CFbaru x (1 - CFlama)
 */
(function (root) {
  const KB = typeof require !== "undefined" && typeof module !== "undefined" ? require("../knowledge_base/rules.js") : root.KB;

  const bulat = (x) => Math.round(x * 10000) / 10000;
  const adalahGejala = (id) => id.startsWith("G");

  /** Validasi masukan. Mengembalikan daftar pesan kesalahan (kosong = valid). */
  function validasi(masukan) {
    const galat = [];
    if (!masukan || typeof masukan !== "object") return ["Masukan tidak valid."];
    const nama = String(masukan.namaTanaman || "").trim();
    if (nama.length < 2) galat.push("Nama tanaman wajib diisi (minimal 2 karakter).");
    if (nama.length > 40) galat.push("Nama tanaman maksimal 40 karakter.");
    if (nama && !/^[\p{L}\p{N} .\-']+$/u.test(nama)) galat.push("Nama tanaman hanya boleh berisi huruf, angka, spasi, titik, atau tanda hubung.");

    const gejala = masukan.gejala || {};
    const aktif = [];
    for (const [id, nilai] of Object.entries(gejala)) {
      if (!KB.GEJALA.some((g) => g.id === id)) { galat.push(`Gejala ${id} tidak dikenal.`); continue; }
      if (typeof nilai !== "number" || Number.isNaN(nilai) || nilai < 0 || nilai > 1) { galat.push(`Nilai keyakinan untuk ${id} harus berada di antara 0 dan 1.`); continue; }
      if (nilai > 0) aktif.push(id);
    }
    if (aktif.length < 2) galat.push("Pilih minimal 2 gejala yang Anda amati.");
    for (const [a, b, pesan] of KB.KONTRADIKSI) {
      if (aktif.includes(a) && aktif.includes(b)) galat.push(`Gejala bertentangan: ${pesan}`);
    }
    return galat;
  }

  /** Menjalankan forward chaining + CF. */
  function diagnosa(masukan) {
    const galat = validasi(masukan);
    if (galat.length) { const e = new Error("Masukan tidak valid"); e.daftar = galat; throw e; }

    const fakta = {};      // id -> CF
    const langkah = [];    // jejak inferensi
    for (const [id, v] of Object.entries(masukan.gejala)) if (v > 0) fakta[id] = bulat(v);

    const tertunda = KB.ATURAN.slice();      // aturan yang belum diproses
    const adaPenghasil = (id, kecuali) =>
      tertunda.some((x) => x.maka === id && x !== kecuali);
    let putaran = 0, berubah = true;

    while (berubah && tertunda.length) {
      berubah = false; putaran++;
      for (const r of tertunda.slice()) {
        let siap = true, mati = false;
        for (const p of r.jika) {
          if (adalahGejala(p)) {               // premis berupa gejala
            if (!(fakta[p] > 0)) mati = true;
          } else if (adaPenghasil(p, r)) {     // fakta turunan belum final
            siap = false;
          } else if (!(fakta[p] > 0)) {        // final, tetapi tidak terbentuk
            mati = true;
          }
        }
        if (mati) {                            // aturan tidak mungkin terpenuhi
          tertunda.splice(tertunda.indexOf(r), 1); berubah = true; continue;
        }
        if (!siap) continue;

        // Picu aturan: hitung CF, lalu gabungkan bila kesimpulan sudah ada
        const cfPremis = Math.min(...r.jika.map((p) => fakta[p]));
        const cfAturan = bulat(cfPremis * r.cf);
        const lama = fakta[r.maka];
        const baru = lama === undefined
          ? cfAturan
          : bulat(lama + cfAturan * (1 - lama));
        fakta[r.maka] = baru;
        langkah.push({ putaran, aturan: r.id, jika: r.jika, maka: r.maka,
          cfPremis: bulat(cfPremis), cfPakar: r.cf, cfAturan,
          sebelum: lama ?? null, sesudah: baru });
        tertunda.splice(tertunda.indexOf(r), 1);
        berubah = true;
      }
    }

    const hasil = KB.PENYAKIT.filter((p) => fakta[p.id] > 0)
      .map((p) => ({ ...p, cf: fakta[p.id], persen: Math.round(fakta[p.id] * 1000) / 10 }))
      .sort((a, b) => b.cf - a.cf);
    const kondisi = KB.KONDISI.filter((k) => fakta[k.id] > 0).map((k) => ({ ...k, cf: fakta[k.id] }));

    return { namaTanaman: String(masukan.namaTanaman).trim(), fakta, kondisi, hasil, langkah, aturanAktif: langkah.map((l) => l.aturan), diagnosisUtama: hasil[0] || null };
  }

  /** Tingkat keyakinan -> label berbahasa Indonesia */
  function labelCF(cf) {
    if (cf >= 0.8) return "Sangat kuat";
    if (cf >= 0.6) return "Kuat";
    if (cf >= 0.4) return "Sedang";
    return "Lemah";
  }

  const api = { validasi, diagnosa, labelCF };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== "undefined" ? window : globalThis);
