/** main.js — Antarmuka Daunku: navigasi, form konsultasi, tampilan hasil, basis pengetahuan, dan uji skenario. */
(function () {
  const { GEJALA, KONDISI, PENYAKIT, ATURAN, SKALA } = window.KB;
  const $ = (s, r = document) => r.querySelector(s);
  const namaFakta = (id) => (GEJALA.find((g) => g.id === id) || KONDISI.find((k) => k.id === id) || PENYAKIT.find((p) => p.id === id) || {}).teks
    || (PENYAKIT.find((p) => p.id === id) || {}).nama || id;
  const pct = (x) => (Math.round(x * 1000) / 10).toString().replace(".", ",") + "%";
  const angka = (x) => String(x).replace(".", ",");

  /** Pembuat elemen DOM yang aman (teks selalu lewat textContent). */
  function h(tag, attr, ...anak) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attr || {})) {
      if (k === "class") el.className = v; else if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v);
    }
    for (const a of anak.flat()) if (a != null) el.append(a.nodeType ? a : document.createTextNode(a));
    return el;
  }

  // ---------- Navigasi ----------
  function buka(id) {
    document.querySelectorAll(".halaman").forEach((s) => (s.hidden = s.id !== id));
    document.querySelectorAll("nav button").forEach((b) => { if (b.dataset.go === (id === "hasil" ? "konsultasi" : id)) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    window.scrollTo({ top: 0 });
    $("#app").focus({ preventScroll: true });
    if (id === "basis") tampilBasis();
  }
  document.addEventListener("click", (e) => { const t = e.target.closest("[data-go]"); if (t) { e.preventDefault(); buka(t.dataset.go); } });

  // ---------- Form ----------
  const grup = [...new Set(GEJALA.map((g) => g.grup))];
  const wadah = $("#daftar-gejala");
  grup.forEach((nm) => {
    const fs = h("fieldset", {}, h("legend", {}, nm));
    GEJALA.filter((g) => g.grup === nm).forEach((g) => {
      const sel = h("select", { id: "sel-" + g.id, "aria-label": g.teks, "data-gejala": g.id }, SKALA.map((s) => h("option", { value: s.nilai }, s.label)));
      fs.append(h("div", { class: "gejala" }, h("label", { for: "sel-" + g.id }, h("span", { class: "kode" }, g.id), g.teks), sel));
    });
    wadah.append(fs);
  });
  const selContoh = $("#contoh");
  SKENARIO.filter((s) => s.harapan.jenis === "diagnosa" || s.id === "S7").forEach((s) => selContoh.append(h("option", { value: s.id }, `${s.id} — ${s.nama}`)));

  function isiForm(masukan) {
    $("#nama").value = masukan.namaTanaman || "";
    document.querySelectorAll("[data-gejala]").forEach((s) => (s.value = String((masukan.gejala || {})[s.dataset.gejala] ?? 0)));
  }
  function bacaForm() {
    const gejala = {};
    document.querySelectorAll("[data-gejala]").forEach((s) => { gejala[s.dataset.gejala] = parseFloat(s.value); });
    return { namaTanaman: $("#nama").value, gejala };
  }
  function tampilGalat(daftar) {
    const kotak = $("#galat");
    kotak.replaceChildren(h("b", {}, "Periksa kembali isian Anda:"), h("ul", {}, daftar.map((d) => h("li", {}, d))));
    kotak.hidden = false; kotak.scrollIntoView({ block: "center" });
    $("#nama").classList.toggle("invalid", daftar.some((d) => d.includes("Nama tanaman")));
  }
  function bersihGalat() { $("#galat").hidden = true; $("#nama").classList.remove("invalid"); }

  selContoh.addEventListener("change", () => { const s = SKENARIO.find((x) => x.id === selContoh.value); if (s) { isiForm(s.masukan); bersihGalat(); } });
  $("#kosongkan").addEventListener("click", () => { isiForm({}); selContoh.value = ""; bersihGalat(); });
  $("#form").addEventListener("submit", (e) => {
    e.preventDefault(); bersihGalat();
    try { tampilHasil(Engine.diagnosa(bacaForm())); }
    catch (err) { if (err.daftar) tampilGalat(err.daftar); else tampilGalat(["Terjadi kesalahan tak terduga: " + err.message]); }
  });

  // ---------- Hasil ----------
  function tampilHasil(r) {
    const s = $("#hasil");
    const u = r.diagnosisUtama;
    const bagian = [];
    bagian.push(h("h1", {}, "Hasil konsultasi: " + r.namaTanaman));

    if (!u) {
      bagian.push(h("div", { class: "panel panel--pink" }, h("h2", {}, "Belum ditemukan dugaan penyebab"),
        h("p", {}, "Kombinasi gejala yang Anda pilih belum memenuhi aturan mana pun dalam basis pengetahuan. Coba tambahkan gejala lain yang terlihat, atau konsultasikan dengan penjual atau ahli tanaman.")));
    } else {
      bagian.push(h("div", { class: "panel panel--sage utama" },
        h("div", { class: "angka" }, pct(u.cf), h("small", {}, "keyakinan")),
        h("div", {}, h("p", { class: "catatan" }, "Dugaan utama"), h("h2", {}, u.nama), h("p", {}, "Tingkat keyakinan: " + Engine.labelCF(u.cf) + ". " + u.penyebab))));

      bagian.push(h("div", { class: "bagian" }, h("h2", {}, "Semua kemungkinan"),
        h("ul", { class: "daftar-hasil" }, r.hasil.map((x, i) => h("li", {}, h("span", {}, x.nama), h("div", { class: "bar" + (i ? " bar--pink" : ""), role: "img", "aria-label": x.nama + " " + pct(x.cf) }, h("i", { style: `width:${x.persen}%` })), h("b", {}, pct(x.cf)))))));

      bagian.push(h("div", { class: "bagian panel" }, h("h2", {}, "Saran perawatan untuk " + u.nama.toLowerCase()), h("ol", { class: "solusi" }, u.solusi.map((x) => h("li", {}, x)))));
    }

    // Alasan: gejala masukan + kondisi antara
    const gejalaMasuk = Object.entries(r.fakta).filter(([k]) => k.startsWith("G"));
    bagian.push(h("div", { class: "bagian" }, h("h2", {}, "Mengapa hasilnya begini?"),
      h("p", {}, "Gejala yang Anda laporkan: ", gejalaMasuk.map(([k, v]) => h("span", { class: "chip" }, `${namaFakta(k)} (${angka(v)})`))),
      r.kondisi.length ? h("p", {}, "Kesimpulan antara yang terbentuk: ", r.kondisi.map((k) => h("span", { class: "chip" }, `${k.teks} (${angka(k.cf)})`))) : null));

    // Jejak inferensi
    bagian.push(h("div", { class: "bagian" }, h("h2", {}, "Langkah inferensi (forward chaining)"),
      h("p", { class: "catatan" }, "Aturan dipicu dari gejala menuju kesimpulan. CF aturan = CF premis terkecil × CF pakar. Bila satu kesimpulan didukung beberapa aturan, CF digabung: CF lama + CF baru × (1 − CF lama)."),
      h("div", { class: "gulir" }, h("table", { class: "tabel" },
        h("thead", {}, h("tr", {}, ["Putaran", "Aturan", "JIKA", "MAKA", "CF premis × CF pakar", "CF aturan", "CF setelah digabung"].map((t) => h("th", {}, t)))),
        h("tbody", {}, r.langkah.map((l) => h("tr", {},
          h("td", {}, String(l.putaran)), h("td", {}, l.aturan),
          h("td", {}, l.jika.map((p) => h("span", { class: "chip" }, p + " " + namaFakta(p)))),
          h("td", {}, h("span", { class: "chip" }, l.maka + " " + namaFakta(l.maka))),
          h("td", { class: "rumus" }, `${angka(l.cfPremis)} × ${angka(l.cfPakar)}`),
          h("td", { class: "rumus" }, angka(l.cfAturan)),
          h("td", { class: "rumus" }, l.sebelum === null ? angka(l.sesudah) : `${angka(l.sebelum)} + ${angka(l.cfAturan)}×(1−${angka(l.sebelum)}) = ${angka(l.sesudah)}`)))))),
      h("p", { class: "catatan" }, "Aturan aktif: " + (r.aturanAktif.join(", ") || "tidak ada") + ".")));

    bagian.push(h("p", { class: "catatan" }, "Hasil ini merupakan prototipe akademik dan bukan pengganti pemeriksaan oleh ahli tanaman."));
    bagian.push(h("div", { class: "aksi" },
      h("button", { class: "btn btn--utama", onclick: () => { isiForm({}); selContoh.value = ""; bersihGalat(); buka("konsultasi"); } }, "Konsultasi baru"),
      h("button", { class: "btn", onclick: () => buka("konsultasi") }, "Ubah gejala"),
      h("button", { class: "btn", onclick: () => window.print() }, "Cetak hasil")));
    s.replaceChildren(...bagian);
    buka("hasil");
  }

  // ---------- Basis pengetahuan ----------
  function tabel(kepala, baris) {
    return h("div", { class: "gulir" }, h("table", { class: "tabel" }, h("thead", {}, h("tr", {}, kepala.map((k) => h("th", {}, k)))), h("tbody", {}, baris.map((b) => h("tr", {}, b.map((c) => h("td", {}, c)))))));
  }
  let basisSiap = false;
  function tampilBasis() {
    if (basisSiap) return; basisSiap = true;
    $("#isi-basis").append(
      h("div", { class: "bagian" }, h("h2", {}, "Gejala (" + GEJALA.length + ")"), tabel(["Kode", "Gejala", "Kelompok"], GEJALA.map((g) => [g.id, g.teks, g.grup]))),
      h("div", { class: "bagian" }, h("h2", {}, "Kesimpulan (" + PENYAKIT.length + " gangguan, " + KONDISI.length + " kondisi antara)"),
        tabel(["Kode", "Nama", "Penyebab"], [...KONDISI.map((k) => [k.id, k.teks, "Kondisi antara (hasil inferensi tingkat 1)"]), ...PENYAKIT.map((p) => [p.id, p.nama, p.penyebab])])),
      h("div", { class: "bagian" }, h("h2", {}, "Aturan (" + ATURAN.length + ")"),
        tabel(["Aturan", "JIKA (semua terpenuhi)", "MAKA", "CF pakar"], ATURAN.map((r) => [r.id, r.jika.map((p) => p + " " + namaFakta(p)).join("  DAN  "), r.maka + " " + namaFakta(r.maka), angka(r.cf)]))));
  }

  // ---------- Uji skenario ----------
  function harapanTeks(hp) {
    if (hp.jenis === "galat") return "Masukan ditolak dengan pesan kesalahan";
    if (!hp.utama) return "Tidak ada diagnosis";
    return "Diagnosis utama: " + PENYAKIT.find((p) => p.id === hp.utama).nama;
  }
  function jalankanSemua() {
    const t = $("#tabel-uji"); let lulus = 0;
    const baris = SKENARIO.map((s) => {
      const r = jalankanSkenario(s); if (r.lulus) lulus++;
      const gejala = Object.entries(s.masukan.gejala).map(([k, v]) => h("span", { class: "chip" }, `${k}=${angka(v)}`));
      return h("tr", {}, h("td", {}, s.id), h("td", {}, h("b", {}, s.nama), h("br"), s.deskripsi), h("td", {}, gejala), h("td", {}, harapanTeks(s.harapan)), h("td", {}, r.aktual),
        h("td", { class: r.lulus ? "lulus" : "gagal" }, r.lulus ? "Sesuai" : "Tidak sesuai"),
        h("td", {}, h("button", { class: "btn", onclick: () => { isiForm(s.masukan); bersihGalat(); buka("konsultasi"); } }, "Coba di form")));
    });
    t.replaceChildren(h("thead", {}, h("tr", {}, ["ID", "Skenario", "Input", "Hasil diharapkan", "Hasil aktual", "Status", ""].map((x) => h("th", {}, x)))), h("tbody", {}, baris));
    $("#ringkas-uji").textContent = `${lulus} dari ${SKENARIO.length} skenario sesuai harapan.`;
  }
  $("#jalankan-uji").addEventListener("click", jalankanSemua);

  buka("beranda");
})();
