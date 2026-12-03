document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector(".form-rencana");
    const tglInput = document.getElementById("tgl-berangkat");
    const video = document.querySelector(".media-video video");
    const figcaption = document.querySelector(".media-video figcaption");

    // 1. Batasi minimal tanggal keberangkatan ke hari ini (format YYYY-MM-DD lokal)
    if (tglInput) {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        tglInput.min = `${year}-${month}-${day}`;
    }

    // 2. Tangani pengiriman form rencana kunjungan & simpan ringkasan ke localStorage
    if (form) {
        const STORAGE_KEY = "rencana_kunjungan_banda_naira";

        // Buat elemen ringkasan di bawah form
        const ringkasanBox = document.createElement("div");
        ringkasanBox.className = "ringkasan-kunjungan";
        ringkasanBox.setAttribute("aria-live", "polite");
        ringkasanBox.style.marginTop = "16px";
        ringkasanBox.style.padding = "14px";
        ringkasanBox.style.borderRadius = "4px";
        ringkasanBox.style.border = "1px solid #144d66";
        ringkasanBox.style.backgroundColor = "#f2f8fb";
        ringkasanBox.style.display = "none";
        form.insertAdjacentElement("afterend", ringkasanBox);

        const renderRingkasan = (data) => {
            if (!data) {
                ringkasanBox.style.display = "none";
                ringkasanBox.innerHTML = "";
                return;
            }

            const tanggalFormatted = formatTanggalIndonesia(data.tanggal);

            ringkasanBox.innerHTML = `
                <p style="margin-bottom: 6px; font-weight: 700; color: #144d66;">
                    Rencana Kunjungan Tercatat
                </p>
                <p style="margin-bottom: 4px; font-size: 0.93rem;">
                    <strong>Nama:</strong> ${escapeHTML(data.nama)} (${escapeHTML(data.email)})
                </p>
                <p style="margin-bottom: 4px; font-size: 0.93rem;">
                    <strong>Tanggal Berangkat:</strong> ${escapeHTML(tanggalFormatted)}
                </p>
                <p style="margin-bottom: 4px; font-size: 0.93rem;">
                    <strong>Kegiatan:</strong> ${escapeHTML(data.kegiatanLabel)}
                </p>
                ${
                    data.catatan
                        ? `<p style="margin-bottom: 8px; font-size: 0.93rem;"><strong>Catatan:</strong> ${escapeHTML(data.catatan)}</p>`
                        : `<div style="margin-bottom: 8px;"></div>`
                }
                <button type="button" id="hapus-rencana" style="background-color: #ffffff; color: #222831; border: 1px solid #bcc7ce; padding: 5px 10px; border-radius: 4px; font-size: 0.85rem; cursor: pointer;">
                    Hapus Catatan
                </button>
            `;
            ringkasanBox.style.display = "block";

            const hapusBtn = document.getElementById("hapus-rencana");
            if (hapusBtn) {
                hapusBtn.addEventListener("click", () => {
                    localStorage.removeItem(STORAGE_KEY);
                    renderRingkasan(null);
                });
            }
        };

        // Muat data tersimpan jika ada
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                renderRingkasan(JSON.parse(saved));
            }
        } catch (err) {
            console.warn("Gagal membaca data rencana dari localStorage:", err);
        }

        form.addEventListener("submit", (event) => {
            event.preventDefault();

            const nama = document.getElementById("nama-pengunjung")?.value.trim() || "";
            const email = document.getElementById("email-pengunjung")?.value.trim() || "";
            const tanggal = tglInput?.value || "";
            const selectKegiatan = document.getElementById("jenis-kegiatan");
            const kegiatanLabel =
                selectKegiatan?.options[selectKegiatan.selectedIndex]?.text.trim() || "";
            const catatan = document.getElementById("pesan-tambahan")?.value.trim() || "";

            if (!nama || !email || !tanggal) {
                return;
            }

            const payload = {
                nama,
                email,
                tanggal,
                kegiatanLabel,
                catatan
            };

            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
            } catch (err) {
                console.warn("Gagal menyimpan rencana ke localStorage:", err);
            }

            renderRingkasan(payload);
            form.reset();
            ringkasanBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
    }

    // 3. Beri informasi jelas bila file video lokal belum tersedia
    if (video && figcaption) {
        const defaultCaption = figcaption.textContent.trim();
        video.addEventListener(
            "error",
            () => {
                figcaption.textContent = `${defaultCaption} (File video lokal belum ditemukan; gunakan tautan referensi YouTube di bawah.)`;
            },
            true
        );
    }

    // 4. Sorot menu navigasi aktif saat scroll
    const navLinks = Array.from(document.querySelectorAll('.nav-list a[href^="#"]'));
    const sections = navLinks
        .map((link) => document.querySelector(link.getAttribute("href")))
        .filter((el) => el !== null);

    if (navLinks.length > 0 && sections.length > 0 && "IntersectionObserver" in window) {
        const setActiveLink = (id) => {
            navLinks.forEach((link) => {
                const isMatch = link.getAttribute("href") === `#${id}`;
                link.style.backgroundColor = isMatch ? "#d49b4b" : "";
                link.style.color = isMatch ? "#1b2228" : "";
            });
        };

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

                if (visible.length > 0) {
                    setActiveLink(visible[0].target.id);
                }
            },
            {
                rootMargin: "-15% 0px -70% 0px",
                threshold: 0
            }
        );

        sections.forEach((section) => observer.observe(section));
    }
});

function formatTanggalIndonesia(isoDate) {
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    const [y, m, d] = parts.map(Number);
    const dateObj = new Date(y, m - 1, d);
    if (Number.isNaN(dateObj.getTime())) return isoDate;

    return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(dateObj);
}

function escapeHTML(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}