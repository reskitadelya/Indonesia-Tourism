// Pemuat foto.
// Urutan: (1) file lokal di img/  ->  (2) artikel Wikipedia (boleh beberapa, pisahkan dengan |)
//         (3) pencarian Wikipedia  ->  (4) pencarian Wikimedia Commons  ->  (5) ikon emoji tetap tampil.
// Atribut di HTML:  data-nama (wajib) · data-lokal · data-wiki="id:Judul|en:Title" · data-cari="kata kunci"

const SUMBER = {
  id: "https://id.wikipedia.org/w/api.php",
  en: "https://en.wikipedia.org/w/api.php",
  commons: "https://commons.wikimedia.org/w/api.php"
};
let adaGagal = false;

async function panggil(basis, params) {
  const u = new URL(basis);
  Object.entries({ format: "json", origin: "*", ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  const res = await fetch(u);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

const urut = data => Object.values((data.query || {}).pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
const laman = (bhs, judul) => `https://${bhs}.wikipedia.org/wiki/${encodeURIComponent(judul.replace(/ /g, "_"))}`;

function muat(src, alt) {
  return new Promise(ok => {
    const img = new Image();
    img.alt = alt || "";
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = src;
  });
}

// Mengembalikan daftar calon foto { src, laman } dari tiap langkah
async function calonWiki(bhs, judul, lebar) {
  const d = await panggil(SUMBER[bhs], { action: "query", titles: judul, redirects: 1, prop: "pageimages", piprop: "thumbnail", pithumbsize: lebar });
  return urut(d).filter(p => p.thumbnail).map(p => ({ src: p.thumbnail.source, laman: laman(bhs, p.title) }));
}
async function calonCariWiki(bhs, kata, lebar) {
  const d = await panggil(SUMBER[bhs], { action: "query", generator: "search", gsrsearch: kata, gsrlimit: 5, prop: "pageimages", piprop: "thumbnail", pithumbsize: lebar });
  return urut(d).filter(p => p.thumbnail).map(p => ({ src: p.thumbnail.source, laman: laman(bhs, p.title) }));
}
async function calonCommons(kata, lebar) {
  const d = await panggil(SUMBER.commons, { action: "query", generator: "search", gsrnamespace: 6, gsrsearch: kata, gsrlimit: 8, prop: "imageinfo", iiprop: "url|mime", iiurlwidth: lebar });
  return urut(d)
    .map(p => (p.imageinfo || [])[0])
    .filter(i => i && i.thumburl && /^image\/(jpeg|png)$/.test(i.mime))
    .map(i => ({ src: i.thumburl, laman: i.descriptionurl }));
}

// Cari satu foto yang benar-benar bisa dimuat
async function cariFoto({ nama, wiki = "", cari = "", lebar = 800 }) {
  const langkah = [];
  wiki.split("|").map(s => s.trim()).filter(Boolean).forEach(w => {
    const [bhs, ...sisa] = w.split(":");
    if (SUMBER[bhs]) langkah.push(() => calonWiki(bhs, sisa.join(":"), lebar));
  });
  const kata = cari || nama;
  langkah.push(() => calonCariWiki("id", kata, lebar), () => calonCariWiki("en", kata, lebar), () => calonCommons(kata, lebar));

  for (const ambil of langkah) {
    try {
      for (const c of await ambil()) {
        const img = await muat(c.src, nama);
        if (img) return { ...c, img };
      }
    } catch (e) { /* lanjut ke langkah berikutnya */ }
  }
  return null;
}

// Foto pada kartu
document.querySelectorAll(".gambar[data-nama]").forEach(async kotak => {
  const d = kotak.dataset;
  if (d.lokal) {
    const lokal = await muat(d.lokal, d.nama);
    if (lokal) { kotak.replaceChildren(lokal); return; }
  }
  const hasil = await cariFoto({ nama: d.nama, wiki: d.wiki, cari: d.cari });
  if (!hasil) { adaGagal = true; return; }
  const sumber = document.createElement("a");
  sumber.href = hasil.laman;
  sumber.target = "_blank";
  sumber.rel = "noopener";
  sumber.textContent = "Sumber: Wikipedia";
  kotak.replaceChildren(hasil.img, sumber);
});

// Slideshow di bagian atas beranda
const slide = document.getElementById("slide");
if (slide) (async () => {
  const kredit = document.getElementById("kredit");
  const daftar = [
    { nama: "Borobudur", wiki: "en:Borobudur|id:Borobudur", cari: "Borobudur temple" },
    { nama: "Gunung Bromo", wiki: "en:Mount Bromo|id:Gunung Bromo", cari: "Mount Bromo" },
    { nama: "Danau Toba", wiki: "en:Lake Toba|id:Danau Toba", cari: "Lake Toba" },
    { nama: "Raja Ampat", wiki: "en:Raja Ampat Islands|id:Kepulauan Raja Ampat", cari: "Raja Ampat" }
  ];
  const foto = (await Promise.all(daftar.map(f => cariFoto({ ...f, lebar: 1600 })))).filter(Boolean);
  if (!foto.length) { adaGagal = true; return; } // tetap memakai latar batik

  const lapisan = foto.map(f => {
    const d = document.createElement("div");
    d.style.backgroundImage = `url("${f.src}")`;
    slide.appendChild(d);
    return d;
  });
  let i = 0;
  const tampil = () => {
    lapisan.forEach((d, n) => d.classList.toggle("tampak", n === i));
    kredit.href = foto[i].laman;
    kredit.hidden = false;
  };
  tampil();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    setInterval(() => { i = (i + 1) % foto.length; tampil(); }, 5000);
})();

// Jika tadi offline lalu internet menyala, muat ulang agar foto tampil
window.addEventListener("online", () => { if (adaGagal) location.reload(); });
