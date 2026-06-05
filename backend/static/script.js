/* ═══════════════════════════════════════════════════════════════════════════
   Music Store Analytics – Dashboard JavaScript
   ════════════════════════════════════════════════════════════════════════════ */

"use strict";

// ─── Chart.js global defaults ────────────────────────────────────────────────
Chart.defaults.color           = "#a0a0c0";
Chart.defaults.font.family     = "'Inter', sans-serif";
Chart.defaults.font.size       = 12;
Chart.defaults.plugins.legend.labels.boxWidth = 14;
Chart.defaults.plugins.legend.labels.padding  = 16;

// ─── Colour palette ───────────────────────────────────────────────────────────
const PALETTE = [
  "#6c63ff","#ff6384","#36d399","#f5a623","#36a2eb",
  "#ff9f40","#c084fc","#fb7185","#4ade80","#facc15"
];

// ─── Utility helpers ──────────────────────────────────────────────────────────
const fmt  = n => Number(n).toLocaleString();
const fmtM = n => (n >= 1_000_000) ? (n/1_000_000).toFixed(1)+"M"
                : (n >= 1_000)     ? (n/1_000).toFixed(1)+"K"
                : String(n);

const genreColors = {
  Pop: "#6c63ff", Rock: "#ff6384", "Hip-Hop": "#36d399",
  "R&B": "#f5a623", Jazz: "#36a2eb", Classical: "#c084fc",
  Electronic: "#fb7185", Country: "#4ade80", Metal: "#facc15",
  Indie: "#ff9f40"
};

// ─── Chart store (for cleanup) ────────────────────────────────────────────────
const charts = {};
function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

// ─── Fetch wrapper ────────────────────────────────────────────────────────────
async function apiFetch(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`API error ${res.status} on ${path}`);
  return res.json();
}

// ═══════════════════════════════════════════════════════════════════════════════
// KPI CARDS
// ═══════════════════════════════════════════════════════════════════════════════
async function loadKPI() {
  const d = await apiFetch("/api/kpi");
  const grid = document.getElementById("kpiGrid");
  const items = [
    { icon:"🎵", label:"Unique Songs",   value: fmt(d.total_songs),   color:"#6c63ff" },
    { icon:"🎤", label:"Artists",        value: fmt(d.total_artists),  color:"#ff6384" },
    { icon:"🛒", label:"Total Sales",    value: fmtM(d.total_sales),   color:"#36d399" },
    { icon:"💰", label:"Total Revenue",  value:"$"+fmtM(d.total_revenue), color:"#f5a623" },
    { icon:"⭐", label:"Avg Rating",     value: d.avg_rating + " / 5", color:"#facc15" },
    { icon:"▶️", label:"Total Streams",  value: fmtM(d.total_streams), color:"#36a2eb" },
  ];
  grid.innerHTML = items.map(i => `
    <div class="kpi-card">
      <div class="kpi-icon" style="background:${i.color}22">${i.icon}</div>
      <span class="kpi-label">${i.label}</span>
      <span class="kpi-value" style="color:${i.color}">${i.value}</span>
    </div>
  `).join("");
}

// ═══════════════════════════════════════════════════════════════════════════════
// TOP SONGS CHART
// ═══════════════════════════════════════════════════════════════════════════════
async function loadTopSongs() {
  const d = await apiFetch("/api/top-songs");
  destroyChart("topSongsChart");
  charts.topSongsChart = new Chart(
    document.getElementById("topSongsChart").getContext("2d"), {
      type: "bar",
      data: {
        labels: d.songs,
        datasets: [{
          label: "Total Sales",
          data: d.sales,
          backgroundColor: PALETTE.map(c => c + "cc"),
          borderColor:     PALETTE,
          borderWidth: 1.5,
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => "  Sales: " + fmt(ctx.raw)
            }
          }
        },
        scales: {
          x: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { callback: v => fmtM(v) } },
          y: { grid: { display: false } }
        }
      }
    }
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// TOP ARTISTS CHART
// ═══════════════════════════════════════════════════════════════════════════════
async function loadTopArtists() {
  const d = await apiFetch("/api/top-artists");
  destroyChart("topArtistsChart");
  charts.topArtistsChart = new Chart(
    document.getElementById("topArtistsChart").getContext("2d"), {
      type: "bar",
      data: {
        labels: d.artists,
        datasets: [{
          label: "Revenue ($)",
          data: d.revenue,
          backgroundColor: PALETTE.slice(0).reverse().map(c => c + "bb"),
          borderColor:     PALETTE.slice(0).reverse(),
          borderWidth: 1.5,
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: "y",
        responsive: true,
        plugins: { legend: { display: false },
          tooltip: { callbacks: { label: ctx => "  $" + fmt(ctx.raw) } }
        },
        scales: {
          x: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { callback: v => "$"+fmtM(v) } },
          y: { grid: { display: false } }
        }
      }
    }
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// GENRE CHARTS (Pie + Bar)
// ═══════════════════════════════════════════════════════════════════════════════
async function loadGenre() {
  const d = await apiFetch("/api/genre-distribution");
  const colors = d.genres.map(g => genreColors[g] || "#6c63ff");

  // Pie
  destroyChart("genrePieChart");
  charts.genrePieChart = new Chart(
    document.getElementById("genrePieChart").getContext("2d"), {
      type: "doughnut",
      data: {
        labels: d.genres,
        datasets: [{
          data: d.revenue,
          backgroundColor: colors.map(c => c + "cc"),
          borderColor: colors,
          borderWidth: 2,
          hoverOffset: 10
        }]
      },
      options: {
        responsive: true,
        cutout: "62%",
        plugins: {
          legend: { position: "right" },
          tooltip: { callbacks: { label: ctx => " $"+fmt(ctx.raw) } }
        }
      }
    }
  );

  // Bar
  destroyChart("genreBarChart");
  charts.genreBarChart = new Chart(
    document.getElementById("genreBarChart").getContext("2d"), {
      type: "bar",
      data: {
        labels: d.genres,
        datasets: [{
          label: "Revenue ($)",
          data: d.revenue,
          backgroundColor: colors.map(c => c + "aa"),
          borderColor: colors,
          borderWidth: 1.5,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false },
          tooltip: { callbacks: { label: ctx => " $"+fmt(ctx.raw) } }
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { callback: v => "$"+fmtM(v) } }
        }
      }
    }
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SALES TREND
// ═══════════════════════════════════════════════════════════════════════════════
async function loadSalesTrend() {
  const d = await apiFetch("/api/sales-trend");
  destroyChart("salesTrendChart");

  const grad = document.getElementById("salesTrendChart").getContext("2d")
    .createLinearGradient(0, 0, 0, 300);
  grad.addColorStop(0, "rgba(108,99,255,0.4)");
  grad.addColorStop(1, "rgba(108,99,255,0.01)");

  charts.salesTrendChart = new Chart(
    document.getElementById("salesTrendChart").getContext("2d"), {
      type: "line",
      data: {
        labels: d.years,
        datasets: [{
          label: "Sales",
          data: d.sales,
          borderColor: "#6c63ff",
          backgroundColor: grad,
          borderWidth: 2.5,
          pointRadius: 4,
          pointBackgroundColor: "#6c63ff",
          tension: 0.4,
          fill: true
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false },
          tooltip: { callbacks: { label: ctx => " Sales: "+fmt(ctx.raw) } }
        },
        scales: {
          x: { grid: { color: "rgba(255,255,255,0.05)" } },
          y: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { callback: v => fmtM(v) } }
        }
      }
    }
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// COUNTRY REVENUE
// ═══════════════════════════════════════════════════════════════════════════════
async function loadCountry() {
  const d = await apiFetch("/api/country-revenue");
  destroyChart("countryChart");
  charts.countryChart = new Chart(
    document.getElementById("countryChart").getContext("2d"), {
      type: "bar",
      data: {
        labels: d.countries,
        datasets: [{
          label: "Revenue ($)",
          data: d.revenue,
          backgroundColor: PALETTE.map(c => c + "99"),
          borderColor: PALETTE,
          borderWidth: 1.5,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false },
          tooltip: { callbacks: { label: ctx => " $"+fmt(ctx.raw) } }
        },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: "rgba(255,255,255,0.05)" }, ticks: { callback: v => "$"+fmtM(v) } }
        }
      }
    }
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DATA TABLE
// ═══════════════════════════════════════════════════════════════════════════════
async function loadFilters() {
  const d = await apiFetch("/api/filters");
  const sel = document.getElementById("filterGenre");
  const predGenre = document.getElementById("pred_genre");
  d.genres.forEach(g => {
    const o1 = new Option(g, g); sel.add(o1);
    const o2 = new Option(g, g); predGenre.add(o2);
  });
}

async function loadTable(genre = "", artist = "") {
  const params = new URLSearchParams();
  if (genre)  params.set("genre",  genre);
  if (artist) params.set("artist", artist);
  const rows = await apiFetch("/api/songs?" + params.toString());

  const tbody = document.getElementById("tableBody");
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="loading-row">No results found.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((r, i) => {
    const gc = genreColors[r.genre] || "#6c63ff";
    return `<tr>
      <td>${i+1}</td>
      <td>${r.song_name}</td>
      <td>${r.artist}</td>
      <td><span class="genre-badge" style="background:${gc}22;color:${gc}">${r.genre}</span></td>
      <td>${r.release_year}</td>
      <td>${fmt(r.sales)}</td>
      <td>${fmtM(r.streams)}</td>
      <td>⭐ ${r.rating}</td>
      <td>$${fmt(r.revenue)}</td>
      <td>${r.country}</td>
    </tr>`;
  }).join("");
}

// ═══════════════════════════════════════════════════════════════════════════════
// AI PREDICTION
// ═══════════════════════════════════════════════════════════════════════════════
let gaugeChart = null;

function drawGauge(value, max = 50000) {
  if (gaugeChart) { gaugeChart.destroy(); }
  const pct = Math.min(value / max, 1);
  gaugeChart = new Chart(
    document.getElementById("predGaugeChart").getContext("2d"), {
      type: "doughnut",
      data: {
        datasets: [{
          data: [pct * 100, (1-pct) * 100],
          backgroundColor: ["#6c63ff", "rgba(255,255,255,0.06)"],
          borderWidth: 0,
          hoverOffset: 0
        }]
      },
      options: {
        rotation: -90,
        circumference: 180,
        cutout: "72%",
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false }
        }
      }
    }
  );
}

async function predictSales() {
  const errEl  = document.getElementById("predError");
  const resEl  = document.getElementById("predResult");
  const btn    = document.getElementById("predictBtn");
  errEl.textContent = "";

  const payload = {
    streams:      parseFloat(document.getElementById("pred_streams").value),
    rating:       parseFloat(document.getElementById("pred_rating").value),
    release_year: parseInt(document.getElementById("pred_year").value),
    genre:        document.getElementById("pred_genre").value,
    country:      document.getElementById("pred_country").value
  };

  // Validation
  if (!payload.streams || !payload.rating || !payload.release_year) {
    errEl.textContent = "⚠️ Please fill in Streams, Rating and Release Year.";
    return;
  }
  if (payload.rating < 0 || payload.rating > 5) {
    errEl.textContent = "⚠️ Rating must be between 0 and 5.";
    return;
  }

  btn.textContent = "⏳ Predicting…";
  btn.disabled = true;

  try {
    const res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.error) { errEl.textContent = "⚠️ " + data.error; return; }

    document.getElementById("resSales").textContent    = fmt(data.predicted_sales);
    document.getElementById("resRevenue").textContent  = "$" + fmt(data.predicted_revenue);

    const badge = document.getElementById("resConfidence");
    badge.textContent = data.confidence;
    badge.className   = "result-badge " + data.confidence.toLowerCase();

    resEl.style.display = "block";
    drawGauge(data.predicted_sales);

    resEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    errEl.textContent = "⚠️ Could not reach the prediction API. Is the server running?";
    console.error(err);
  } finally {
    btn.innerHTML = '<i class="bi bi-lightning-fill"></i> Predict Sales';
    btn.disabled  = false;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// SIDEBAR & NAV
// ═══════════════════════════════════════════════════════════════════════════════
function initSidebar() {
  const toggle  = document.getElementById("sidebarToggle");
  const sidebar = document.getElementById("sidebar");
  toggle.addEventListener("click", () => sidebar.classList.toggle("open"));

  // Active nav on scroll
  const sections = document.querySelectorAll(".section");
  const navItems = document.querySelectorAll(".nav-item");

  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        navItems.forEach(n => n.classList.remove("active"));
        const id = e.target.id;
        const link = document.querySelector(`.nav-item[data-section="${id}"]`);
        if (link) link.classList.add("active");
      }
    });
  }, { threshold: 0.3 });

  sections.forEach(s => observer.observe(s));

  // Close sidebar on nav click (mobile)
  navItems.forEach(n => n.addEventListener("click", () => {
    if (window.innerWidth < 900) sidebar.classList.remove("open");
  }));
}

// ═══════════════════════════════════════════════════════════════════════════════
// FILTER EVENTS
// ═══════════════════════════════════════════════════════════════════════════════
function initFilters() {
  document.getElementById("applyFilters").addEventListener("click", () => {
    const genre  = document.getElementById("filterGenre").value;
    const artist = document.getElementById("filterArtist").value.trim();
    loadTable(genre, artist);
  });
  document.getElementById("clearFilters").addEventListener("click", () => {
    document.getElementById("filterGenre").value  = "";
    document.getElementById("filterArtist").value = "";
    loadTable();
  });
  document.getElementById("predictBtn").addEventListener("click", predictSales);
}

// ═══════════════════════════════════════════════════════════════════════════════
// BOOTSTRAP
// ═══════════════════════════════════════════════════════════════════════════════
async function init() {
  initSidebar();
  initFilters();

  // Load all in parallel
  await Promise.all([
    loadKPI().catch(console.error),
    loadTopSongs().catch(console.error),
    loadTopArtists().catch(console.error),
    loadGenre().catch(console.error),
    loadSalesTrend().catch(console.error),
    loadCountry().catch(console.error),
    loadFilters().catch(console.error),
    loadTable().catch(console.error),
  ]);
}

document.addEventListener("DOMContentLoaded", init);
