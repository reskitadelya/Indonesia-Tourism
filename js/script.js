// Menu navigasi untuk layar kecil
document.getElementById("tombolMenu").addEventListener("click", () =>
  document.getElementById("menu").classList.toggle("buka"));

// Filter kategori dan pencarian (halaman Budaya & Wisata)
const cari = document.getElementById("cari");
let kategori = "semua";
function saring() {
  const kata = cari ? cari.value.toLowerCase().trim() : "";
  let jumlah = 0;
  document.querySelectorAll(".kartu").forEach(k => {
    const cocok = (kategori === "semua" || k.dataset.kategori === kategori)
      && k.textContent.toLowerCase().includes(kata);
    k.hidden = !cocok;
    if (cocok) jumlah++;
  });
  const kosong = document.getElementById("kosong");
  if (kosong) kosong.hidden = jumlah > 0;
}
document.querySelectorAll("[data-filter]").forEach(t => t.addEventListener("click", () => {
  kategori = t.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach(x => x.classList.toggle("aktif", x === t));
  saring();
}));
if (cari) cari.addEventListener("input", saring);

// Transaksi
const form = document.getElementById("formPesan");
if (form) {
  const $ = id => document.getElementById(id);
  const rupiah = n => "Rp " + Math.round(n).toLocaleString("id-ID");
  const aman = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

  HOTEL.forEach((h, i) => $("hotel").add(new Option(`${h.nama} - ${rupiah(h.harga)}`, i)));
  PAKET.forEach((p, i) => $("paket").add(new Option(`${p.nama} - ${rupiah(p.harga)}`, i)));

  const pilihan = new URLSearchParams(location.search).get("hotel");
  if (HOTEL[pilihan]) $("hotel").value = pilihan;
  const turDipilih = new URLSearchParams(location.search).get("paket");
  if (PAKET[turDipilih]) $("paket").value = turDipilih;

  const tanggalLokal = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $("masuk").min = tanggalLokal(new Date());
  $("keluar").min = $("masuk").min;

  function hitungMalam() {
    const selisih = (new Date($("keluar").value) - new Date($("masuk").value)) / 86400000;
    return selisih > 0 ? selisih : 0;
  }

  function hitungBiaya() {
    const malam = hitungMalam();
    const kamar = Math.max(0, Number($("kamar").value));
    const orang = Math.max(0, Number($("orang").value));
    const hotel = HOTEL[$("hotel").value].harga * malam * kamar;
    const tur = PAKET[$("paket").value].harga * orang;
    const jemput = $("jemput").checked ? JEMPUT : 0;
    const subtotal = hotel + tur + jemput;
    const pajak = subtotal * PAJAK;
    return { malam, hotel, tur, jemput, pajak, total: subtotal + pajak };
  }

  function tampilkanRincian() {
    const b = hitungBiaya();
    $("rincian").innerHTML = `
      <p>Hotel (${b.malam} malam): <b>${rupiah(b.hotel)}</b></p>
      <p>Paket tur: <b>${rupiah(b.tur)}</b></p>
      <p>Antar-jemput: <b>${rupiah(b.jemput)}</b></p>
      <p>Pajak 11%: <b>${rupiah(b.pajak)}</b></p>
      <p class="harga">Total: ${rupiah(b.total)}</p>`;
  }

  function ambilRiwayat() {
    try { return JSON.parse(localStorage.getItem("pesanan")) || []; }
    catch (e) { return []; }
  }
  function simpanRiwayat(data) {
    try { localStorage.setItem("pesanan", JSON.stringify(data)); } catch (e) {}
  }
  function tampilkanRiwayat() {
    const data = ambilRiwayat();
    $("riwayat").innerHTML = data.length
      ? "<ul>" + data.map(p => `<li><b>${aman(p.kode)}</b> - ${aman(p.nama)}, ${aman(p.hotel)}, ${aman(p.masuk)} s.d. ${aman(p.keluar)}, ${rupiah(p.total)}</li>`).join("") + "</ul>"
      : "<p>Belum ada pesanan.</p>";
  }

  function prosesTransaksi(event) {
    event.preventDefault();
    $("pesanError").textContent = "";
    if (!$("nama").value.trim()) { $("pesanError").textContent = "Nama tidak boleh kosong."; return; }
    const b = hitungBiaya();
    if (b.malam < 1) { $("pesanError").textContent = "Tanggal check-out harus setelah check-in."; return; }

    const p = {
      kode: "IT-" + Date.now().toString().slice(-8),
      nama: $("nama").value.trim(),
      hotel: HOTEL[$("hotel").value].nama,
      masuk: $("masuk").value,
      keluar: $("keluar").value,
      total: b.total
    };
    simpanRiwayat([p, ...ambilRiwayat()]);

    $("bukti").hidden = false;
    $("bukti").innerHTML = `
      <h3>Pesanan tercatat (SIMULASI)</h3>
      <p>Kode: <b>${p.kode}</b><br>Nama: ${aman(p.nama)}<br>Hotel: ${aman(p.hotel)}<br>
      Paket: ${aman(PAKET[$("paket").value].nama)}<br>Wisatawan: ${aman($("orang").value)} orang, ${aman($("kamar").value)} kamar<br>
      Pembayaran: ${aman($("bayar").value)}<br>Total: <b>${rupiah(p.total)}</b></p>
      <button type="button" class="tombol" onclick="window.print()">Cetak Bukti</button>`;
    tampilkanRiwayat();
    $("bukti").scrollIntoView({ behavior: "smooth" });
  }

  form.addEventListener("input", tampilkanRincian);
  form.addEventListener("change", tampilkanRincian);
  $("masuk").addEventListener("change", () => {
    if (!$("masuk").value) return;
    const besok = new Date($("masuk").value);
    besok.setDate(besok.getDate() + 1);
    $("keluar").min = besok.toISOString().slice(0, 10);
  });
  form.addEventListener("submit", prosesTransaksi);
  $("hapus").addEventListener("click", () => {
    if (confirm("Hapus semua riwayat pesanan?")) { simpanRiwayat([]); $("bukti").hidden = true; tampilkanRiwayat(); }
  });
  tampilkanRincian();
  tampilkanRiwayat();
}

// Tombol kembali ke atas
const keAtas = document.getElementById("keAtas");
window.addEventListener("scroll", () => keAtas.hidden = window.scrollY < 300);
keAtas.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

// Formulir kontak (simulasi)
const kontak = document.getElementById("formKontak");
if (kontak) kontak.addEventListener("submit", e => {
  e.preventDefault();
  kontak.reset();
  document.getElementById("statusKontak").textContent = "Terima kasih! (Simulasi: pesan tidak benar-benar dikirim.)";
});

// Animasi muncul saat elemen terlihat
if ("IntersectionObserver" in window) {
  const pengamat = new IntersectionObserver(daftar => daftar.forEach(d => {
    if (!d.isIntersecting) return;
    d.target.classList.add("muncul");
    d.target.addEventListener("animationend", () => d.target.classList.remove("muncul"), { once: true });
    pengamat.unobserve(d.target);
  }));
  document.querySelectorAll(".kartu, .statistik div").forEach(el => pengamat.observe(el));
}
