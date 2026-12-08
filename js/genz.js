// Fitur ala Gen Z: mode gelap, progress bar, simpan favorit, kata berganti, konfeti
(() => {
  const simpan = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const baca = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const root = document.documentElement;
  const gelap = baca("tema") ? baca("tema") === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  if (gelap) root.dataset.theme = "dark";

  const toast = document.createElement("div");
  toast.id = "toast"; toast.setAttribute("role", "status"); document.body.append(toast);
  let tt;
  const info = t => { toast.textContent = t; toast.classList.add("tampil"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("tampil"), 1800); };

  // Tombol tema
  const t = document.createElement("button");
  t.id = "tema"; t.setAttribute("aria-label", "Ganti mode terang/gelap");
  const ikon = () => t.textContent = root.dataset.theme === "dark" ? "☀️" : "🌙";
  ikon();
  t.onclick = () => { const g = root.dataset.theme === "dark"; if (g) delete root.dataset.theme; else root.dataset.theme = "dark"; simpan("tema", g ? "light" : "dark"); ikon(); info(g ? "Mode terang ☀️" : "Mode gelap 🌙"); };
  document.querySelector("header").insertBefore(t, document.getElementById("tombolMenu"));

  // Progress scroll
  const p = document.createElement("div"); p.id = "progres"; document.body.prepend(p);
  addEventListener("scroll", () => p.style.width = (scrollY / (document.body.scrollHeight - innerHeight || 1) * 100) + "%", { passive: true });

  // Tombol simpan favorit
  const fav = new Set(JSON.parse(baca("favorit") || "[]"));
  document.querySelectorAll(".kartu").forEach(k => {
    const h = k.querySelector("h3"); if (!h) return;
    const nama = h.textContent, b = document.createElement("button");
    b.className = "love" + (fav.has(nama) ? " on" : ""); b.textContent = fav.has(nama) ? "❤️" : "🤍";
    b.setAttribute("aria-label", "Simpan " + nama);
    b.onclick = () => {
      const on = !fav.has(nama); on ? fav.add(nama) : fav.delete(nama);
      b.classList.toggle("on", on); b.textContent = on ? "❤️" : "🤍";
      simpan("favorit", JSON.stringify([...fav]));
      info(on ? `${nama} masuk wishlist ✨` : "Dihapus dari wishlist");
    };
    k.append(b);
  });

  // Kata berganti di hero
  const g = document.getElementById("ganti");
  if (g && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const kata = ["Bali", "Raja Ampat", "Bromo", "Labuan Bajo", "Jogja", "Danau Toba"]; let i = 0;
    setInterval(() => { g.classList.add("out"); setTimeout(() => { i = (i + 1) % kata.length; g.textContent = kata[i]; g.classList.remove("out"); }, 250); }, 2200);
  }

  // Konfeti saat pesanan berhasil
  const bukti = document.getElementById("bukti");
  if (bukti) new MutationObserver(() => {
    if (bukti.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const w = ["#ff5fa2", "#c6ff3d", "#ffd23f", "#4cc9f0", "#7b5cff"];
    for (let n = 0; n < 60; n++) {
      const c = document.createElement("i"); c.className = "konfeti";
      c.style.cssText = `left:${Math.random() * 100}vw;background:${w[n % 5]};animation-duration:${1.6 + Math.random() * 1.8}s;animation-delay:${Math.random() * .5}s`;
      document.body.append(c); setTimeout(() => c.remove(), 4200);
    }
    info("Pesanan masuk! Gaskeun 🎉");
  }).observe(bukti, { attributes: true, attributeFilter: ["hidden"] });
})();
