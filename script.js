const STORAGE_KEY = "rap-career-save-v1";
const ENERGY_COST = 15;

const state = loadState();

const refs = {
  tabs: [...document.querySelectorAll(".tab")],
  views: [...document.querySelectorAll(".view")],
  form: document.getElementById("trackForm"),
  titleInput: document.getElementById("titleInput"),
  genreInput: document.getElementById("genreInput"),
  moodInput: document.getElementById("moodInput"),
  durationInput: document.getElementById("durationInput"),
  noteInput: document.getElementById("noteInput"),
  demoList: document.getElementById("demoList"),
  releaseList: document.getElementById("releaseList"),
  releaseSingleBtn: document.getElementById("releaseSingleBtn"),
  releaseAlbumBtn: document.getElementById("releaseAlbumBtn"),
  albumTitleInput: document.getElementById("albumTitleInput"),
  energyBar: document.getElementById("energyBar"),
  energyValue: document.getElementById("energyValue"),
  recoverEnergyBtn: document.getElementById("recoverEnergyBtn"),
  resetGameBtn: document.getElementById("resetGameBtn"),
  demoCount: document.getElementById("demoCount"),
  releaseCount: document.getElementById("releaseCount"),
  totalStreams: document.getElementById("totalStreams"),
  toast: document.getElementById("toast"),
};

function loadState() {
  const empty = {
    energy: 100,
    maxEnergy: 100,
    demos: [],
    releases: [],
    seq: 1,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function showToast(message, color = "var(--ok)") {
  refs.toast.textContent = message;
  refs.toast.style.borderLeftColor = color;
  refs.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => refs.toast.classList.remove("show"), 1800);
}

function setActiveView(viewId) {
  refs.tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.view === viewId));
  refs.views.forEach((view) => view.classList.toggle("active", view.id === viewId));
}

function formatStreams(value) {
  return new Intl.NumberFormat("ru-RU").format(value);
}

function randomStreams(track) {
  const genreMultiplier = {
    Trap: 1.4,
    Drill: 1.25,
    "Boom Bap": 1.1,
    "Cloud Rap": 1.2,
    "Old School": 1,
  };
  const moodBoost = {
    Агрессивное: 1.2,
    Лиричное: 1.05,
    Мрачное: 1.1,
    Мотивационное: 1.15,
  };

  const base = 2500 + Math.floor(Math.random() * 7000);
  return Math.floor(base * (genreMultiplier[track.genre] || 1) * (moodBoost[track.mood] || 1));
}

function getSelectedDemoIds() {
  return [...document.querySelectorAll(".demo-check:checked")].map((input) => Number(input.value));
}

function renderEnergy() {
  const percent = Math.max(0, Math.round((state.energy / state.maxEnergy) * 100));
  refs.energyBar.style.width = `${percent}%`;
  refs.energyValue.textContent = `${state.energy} / ${state.maxEnergy}`;
}

function renderDemos() {
  refs.demoList.innerHTML = "";
  if (state.demos.length === 0) {
    refs.demoList.innerHTML = '<div class="card">Пока нет демок. Создай первую запись.</div>';
    return;
  }

  state.demos.forEach((demo) => {
    const card = document.createElement("article");
    card.className = "card track-card";
    card.innerHTML = `
      <div class="track-meta">
        <strong>${demo.title}</strong>
        <span class="meta-line">${demo.genre} • ${demo.mood} • ${demo.duration}s</span>
        <span class="meta-line">${demo.note || "Без комментария"}</span>
      </div>
      <label>
        <input class="demo-check" type="checkbox" value="${demo.id}" />
        Выбрать
      </label>
    `;
    refs.demoList.append(card);
  });
}

function renderReleases() {
  refs.releaseList.innerHTML = "";
  if (state.releases.length === 0) {
    refs.releaseList.innerHTML = '<div class="card">Релизов пока нет.</div>';
    return;
  }

  state.releases
    .slice()
    .reverse()
    .forEach((release) => {
      const card = document.createElement("article");
      card.className = "card release-card";

      if (release.type === "single") {
        const track = release.tracks[0];
        card.innerHTML = `
          <strong>Сингл: ${track.title}</strong>
          <div class="meta-line">${track.genre} • ${track.mood}</div>
          <div class="meta-line">Прослушивания: ${formatStreams(release.streams)}</div>
        `;
      } else {
        card.innerHTML = `
          <strong>Альбом: ${release.title}</strong>
          <div class="meta-line">Треков: ${release.tracks.length}</div>
          <div class="meta-line">Общие прослушивания: ${formatStreams(release.streams)}</div>
          <div class="release-tracks"></div>
        `;
        const tracksWrap = card.querySelector(".release-tracks");
        release.tracks.forEach((track) => {
          const row = document.createElement("div");
          row.className = "meta-line";
          row.textContent = `${track.title}: ${formatStreams(track.streams)} прослушиваний`;
          tracksWrap.append(row);
        });

        card.addEventListener("click", () => {
          card.classList.toggle("open");
        });
      }
      refs.releaseList.append(card);
    });
}

function renderDashboard() {
  refs.demoCount.textContent = String(state.demos.length);
  refs.releaseCount.textContent = String(state.releases.length);
  const total = state.releases.reduce((acc, rel) => acc + rel.streams, 0);
  refs.totalStreams.textContent = formatStreams(total);
}

function renderAll() {
  renderEnergy();
  renderDemos();
  renderReleases();
  renderDashboard();
  saveState();
}

refs.tabs.forEach((tab) => {
  tab.addEventListener("click", () => setActiveView(tab.dataset.view));
});

refs.form.addEventListener("submit", (e) => {
  e.preventDefault();

  if (state.energy < ENERGY_COST) {
    showToast("Недостаточно энергии", "var(--danger)");
    return;
  }

  const title = refs.titleInput.value.trim();
  if (!title) {
    showToast("Добавь название трека", "var(--danger)");
    return;
  }

  const track = {
    id: state.seq++,
    title,
    genre: refs.genreInput.value,
    mood: refs.moodInput.value,
    duration: Number(refs.durationInput.value || 180),
    note: refs.noteInput.value.trim(),
    createdAt: Date.now(),
  };

  state.demos.push(track);
  state.energy -= ENERGY_COST;
  refs.form.reset();
  refs.durationInput.value = 180;
  showToast(`Создано демо: ${track.title}`);
  renderAll();
});

refs.releaseSingleBtn.addEventListener("click", () => {
  const selectedIds = getSelectedDemoIds();
  if (selectedIds.length !== 1) {
    showToast("Для сингла выбери ровно один трек", "var(--danger)");
    return;
  }

  const track = state.demos.find((demo) => demo.id === selectedIds[0]);
  if (!track) return;

  const streams = randomStreams(track);
  state.releases.push({
    id: state.seq++,
    type: "single",
    title: track.title,
    tracks: [{ ...track, streams }],
    streams,
    releasedAt: Date.now(),
  });
  state.demos = state.demos.filter((demo) => demo.id !== track.id);
  showToast(`Вышел сингл: ${track.title}`);
  renderAll();
});

refs.releaseAlbumBtn.addEventListener("click", () => {
  const selectedIds = getSelectedDemoIds();
  if (selectedIds.length < 2) {
    showToast("Для альбома нужно выбрать минимум 2 трека", "var(--danger)");
    return;
  }

  const albumTitle = refs.albumTitleInput.value.trim();
  if (!albumTitle) {
    showToast("Введи название альбома", "var(--danger)");
    return;
  }

  const tracks = state.demos.filter((demo) => selectedIds.includes(demo.id));
  const tracksWithStreams = tracks.map((track) => ({ ...track, streams: randomStreams(track) }));
  const totalStreams = tracksWithStreams.reduce((sum, track) => sum + track.streams, 0);

  state.releases.push({
    id: state.seq++,
    type: "album",
    title: albumTitle,
    tracks: tracksWithStreams,
    streams: totalStreams,
    releasedAt: Date.now(),
  });

  state.demos = state.demos.filter((demo) => !selectedIds.includes(demo.id));
  refs.albumTitleInput.value = "";
  showToast(`Вышел альбом: ${albumTitle}`);
  renderAll();
});

refs.recoverEnergyBtn.addEventListener("click", () => {
  state.energy = state.maxEnergy;
  showToast("Энергия восстановлена");
  renderAll();
});

refs.resetGameBtn.addEventListener("click", () => {
  if (!confirm("Сбросить весь прогресс?")) return;
  localStorage.removeItem(STORAGE_KEY);
  Object.assign(state, {
    energy: 100,
    maxEnergy: 100,
    demos: [],
    releases: [],
    seq: 1,
  });
  showToast("Прогресс сброшен", "var(--danger)");
  renderAll();
});

renderAll();
