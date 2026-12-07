(() => {
  const STORAGE_KEY = "morning-board-clipped-v1";

  const SWATCH_MAP = {
    "raw-chalk": { label: "Raw Chalk", color: "#f3efe6" },
    "matte-sage": { label: "Matte Sage", color: "#b7c4b2" },
    "warm-ochre": { label: "Warm Ochre", color: "#d4a96a" },
    "slate-ash": { label: "Slate Ash", color: "#7b8388" },
    "dried-fig": { label: "Dried Fig", color: "#6e4e52" }
  };

  const mainNotesEl = document.getElementById("main-notes");
  const cubbyListEl = document.getElementById("cubby-list");
  const addCubbyBtn = document.getElementById("add-cubby-btn");
  const swatchGridEl = document.getElementById("swatch-grid");
  const swatchButtons = Array.from(document.querySelectorAll(".swatch-btn"));
  const activeSwatchNameEl = document.getElementById("active-swatch-name");
  const exportBtn = document.getElementById("export-btn");
  const clearBtn = document.getElementById("clear-btn");
  const statusEl = document.getElementById("board-status");

  let statusTimer = null;

  const defaultState = () => ({
    mainNotes: "",
    cubbyNotes: [],
    activeSwatch: "raw-chalk"
  });

  const loadState = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return {
        mainNotes: typeof parsed.mainNotes === "string" ? parsed.mainNotes : "",
        cubbyNotes: Array.isArray(parsed.cubbyNotes) ? parsed.cubbyNotes : [],
        activeSwatch: SWATCH_MAP[parsed.activeSwatch] ? parsed.activeSwatch : "raw-chalk"
      };
    } catch {
      return defaultState();
    }
  };

  let state = loadState();

  const setStatus = (message) => {
    if (!statusEl) return;
    statusEl.textContent = message;
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      statusEl.textContent = "Ready";
    }, 1800);
  };

  const saveState = (statusMessage = "Saved") => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (statusMessage) setStatus(statusMessage);
    } catch {
      setStatus("Storage unavailable");
    }
  };

  const renderSwatches = () => {
    swatchButtons.forEach((btn) => {
      const swatchId = btn.dataset.swatch;
      const isSelected = swatchId === state.activeSwatch;
      btn.setAttribute("aria-checked", String(isSelected));
      btn.classList.toggle("is-active", isSelected);
    });
    const activeInfo = SWATCH_MAP[state.activeSwatch] || SWATCH_MAP["raw-chalk"];
    activeSwatchNameEl.textContent = activeInfo.label;
  };

  const createCubbyElement = (note) => {
    const li = document.createElement("li");
    li.className = "cubby-card";
    li.dataset.id = note.id;

    const swatchInfo = SWATCH_MAP[note.swatch] || SWATCH_MAP["raw-chalk"];

    const header = document.createElement("div");
    header.className = "cubby-card-header";
    header.style.display = "flex";
    header.style.alignItems = "center";
    header.style.justifyContent = "space-between";
    header.style.marginBottom = "0.35rem";

    const badge = document.createElement("span");
    badge.className = "cubby-swatch-dot";
    badge.title = swatchInfo.label;
    badge.style.display = "inline-block";
    badge.style.width = "10px";
    badge.style.height = "10px";
    badge.style.borderRadius = "50%";
    badge.style.backgroundColor = swatchInfo.color;
    badge.style.border = "1px solid rgba(47, 44, 39, 0.25)";

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "cubby-remove-btn";
    removeBtn.setAttribute("aria-label", "Unpin note");
    removeBtn.textContent = "×";
    removeBtn.style.background = "none";
    removeBtn.style.border = "none";
    removeBtn.style.cursor = "pointer";
    removeBtn.style.color = "#6e685f";
    removeBtn.style.fontSize = "1rem";
    removeBtn.style.lineHeight = "1";
    removeBtn.style.padding = "0 0.2rem";

    removeBtn.addEventListener("click", () => {
      state.cubbyNotes = state.cubbyNotes.filter((item) => item.id !== note.id);
      saveState("Note unpinned");
      renderCubbyNotes();
    });

    header.appendChild(badge);
    header.appendChild(removeBtn);

    const textarea = document.createElement("textarea");
    textarea.className = "cubby-textarea";
    textarea.rows = 2;
    textarea.placeholder = "Pin a quiet thought...";
    textarea.value = note.text;
    textarea.setAttribute("aria-label", "Cubby note");
    textarea.style.width = "100%";
    textarea.style.border = "none";
    textarea.style.background = "transparent";
    textarea.style.resize = "vertical";
    textarea.style.fontFamily = "inherit";
    textarea.style.fontSize = "0.9rem";
    textarea.style.color = "#2f2c27";
    textarea.style.outline = "none";

    textarea.addEventListener("input", (event) => {
      const target = state.cubbyNotes.find((item) => item.id === note.id);
      if (target) {
        target.text = event.target.value;
        saveState("Saved");
      }
    });

    li.appendChild(header);
    li.appendChild(textarea);
    return li;
  };

  const renderCubbyNotes = () => {
    cubbyListEl.innerHTML = "";
    state.cubbyNotes.forEach((note) => {
      cubbyListEl.appendChild(createCubbyElement(note));
    });
  };

  const selectSwatch = (swatchId) => {
    if (!SWATCH_MAP[swatchId]) return;
    state.activeSwatch = swatchId;
    renderSwatches();
    saveState("Swatch selected");
  };

  const addCubbyNote = () => {
    const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newNote = {
      id,
      text: "",
      swatch: state.activeSwatch
    };
    state.cubbyNotes.push(newNote);
    saveState("Note pinned");
    renderCubbyNotes();
    const lastTextarea = cubbyListEl.querySelector(`li[data-id="${id}"] textarea`);
    if (lastTextarea) lastTextarea.focus();
  };

  const exportBoardText = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
    const activeLabel = (SWATCH_MAP[state.activeSwatch] || SWATCH_MAP["raw-chalk"]).label;

    const lines = [
      "Morning Board, Clipped",
      `Date: ${dateStr}`,
      `Active Swatch: ${activeLabel}`,
      "",
      "--- Morning Notes ---",
      state.mainNotes.trim() || "(empty)",
      "",
      "--- Cubby Notes ---"
    ];

    if (state.cubbyNotes.length === 0) {
      lines.push("(none)");
    } else {
      state.cubbyNotes.forEach((note, index) => {
        const label = (SWATCH_MAP[note.swatch] || SWATCH_MAP["raw-chalk"]).label;
        const text = note.text.trim() || "(empty)";
        lines.push(`${index + 1}. [${label}] ${text}`);
      });
    }

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "morning-board.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatus("Exported .txt");
  };

  const clearSheet = () => {
    state.mainNotes = "";
    state.cubbyNotes = [];
    mainNotesEl.value = "";
    renderCubbyNotes();
    saveState("Sheet cleared");
  };

  mainNotesEl.value = state.mainNotes;
  renderSwatches();
  renderCubbyNotes();

  mainNotesEl.addEventListener("input", (event) => {
    state.mainNotes = event.target.value;
    saveState("Saved");
  });

  addCubbyBtn.addEventListener("click", addCubbyNote);
  exportBtn.addEventListener("click", exportBoardText);
  clearBtn.addEventListener("click", clearSheet);

  swatchButtons.forEach((btn, index) => {
    btn.addEventListener("click", () => {
      selectSwatch(btn.dataset.swatch);
    });

    btn.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        const next = swatchButtons[(index + 1) % swatchButtons.length];
        next.focus();
        selectSwatch(next.dataset.swatch);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        const prev = swatchButtons[(index - 1 + swatchButtons.length) % swatchButtons.length];
        prev.focus();
        selectSwatch(prev.dataset.swatch);
      }
    });
  });
})();
