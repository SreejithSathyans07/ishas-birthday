(function () {
  "use strict";

  const stage = document.querySelector("#stage");
  const stageContent = document.querySelector("#stage-content");
  const view = document.querySelector("#view");
  const drawer = document.querySelector("#drawer");
  const homeButton = document.querySelector("#home-button");
  const resetButton = document.querySelector("#reset-button");
  const status = document.querySelector("#status");
  const confirmDialog = document.querySelector("#confirm-dialog");
  const confirmTitle = document.querySelector("#confirm-title");
  const confirmMessage = document.querySelector("#confirm-message");
  const confirmAccept = document.querySelector("#confirm-accept");
  const STORAGE_KEY = "isha-birthday-game-hub-v1";
  const defaults = { movieUsed: [], songUsed: [], cardsPlayed: 0, availablePrizes: null };
  const registry = [];
  let progress = { ...defaults };
  let currentGame = null;
  let controller = null;
  let currentActions = [];
  let roundActive = false;
  let drawerOpen = false;
  let page = 0;
  let scheduled = [];
  let resolveConfirmation = null;
  let soundContext = null;

  confirmDialog.addEventListener("close", () => {
    if (!resolveConfirmation) return;
    resolveConfirmation(confirmDialog.returnValue === "confirm");
    resolveConfirmation = null;
  });

  function confirmInPage({ title, message, confirmLabel }) {
    confirmTitle.textContent = title;
    confirmMessage.textContent = message;
    confirmAccept.textContent = confirmLabel;
    return new Promise(resolve => {
      resolveConfirmation = resolve;
      confirmDialog.showModal();
      confirmAccept.focus();
    });
  }

  function setStatus(message, isError) {
    status.textContent = message;
    status.style.color = isError ? "#8a123c" : "";
  }

  function loadProgress() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) progress = { ...defaults, ...JSON.parse(saved) };
    } catch (error) {
      progress = { ...defaults };
      setStatus("Progress storage is unavailable. This run may not be saved.", true);
      console.error("Could not load game progress:", error);
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      return true;
    } catch (error) {
      setStatus("Could not save progress. Check browser storage before continuing.", true);
      console.error("Could not save game progress:", error);
      return false;
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function button(id, label, accent) {
    return `<button type="button" data-action="${escapeHtml(id)}"${accent ? ` style="--accent:${escapeHtml(accent)}"` : ""}>${escapeHtml(label)}</button>`;
  }

  function clearScheduled() {
    scheduled.forEach(({ id, interval }) => interval ? clearInterval(id) : clearTimeout(id));
    scheduled = [];
  }

  function bindActionButtons() {
    const actionMap = new Map(currentActions.map(action => [action.id, action]));
    view.querySelectorAll("[data-action]").forEach(element => {
      const action = actionMap.get(element.dataset.action);
      element.hidden = !action || action.enabled === false;
      if (action && action.enabled !== false) {
        element.onclick = () => runAction(action);
      } else {
        element.onclick = null;
      }
    });
  }

  async function runAction(action) {
    if (action.enabled === false) return;
    const revealAction =
      /(?:^|\s)(?:reveal-answer|reveal-song)(?:\s|$)/i.test(
        `${action.id || ""} ${action.label || ""}`
      ) ||
      /\breveal(?:\s+the)?\s+answer\b/i.test(action.label || "");
    try {
      if (revealAction && !(await confirmInPage({
        title: "Ready to reveal?",
        message: "Reveal the answer?",
        confirmLabel: "Reveal answer"
      }))) return;
      setStatus("");
      action.run();
    } catch (error) {
      setStatus(`Something went wrong: ${error.message || error}`, true);
      console.error(`Game action "${action.label}" failed:`, error);
    }
  }

  function drawDrawer() {
    drawer.innerHTML = "";
    drawer.classList.toggle("open", drawerOpen);
    drawer.setAttribute("aria-hidden", String(!drawerOpen));
    if (!drawerOpen) return;

    const title = document.createElement("h2");
    title.textContent = "Host controls";
    drawer.append(title);
    const close = document.createElement("button");
    close.type = "button";
    close.className = "drawer-close";
    close.textContent = "Close  ×";
    close.setAttribute("aria-label", "Close host controls");
    close.onclick = () => toggleDrawer(false);
    drawer.append(close);

    currentActions.filter(action => action.enabled !== false).forEach(action => {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = action.label;
      item.onclick = () => runAction(action);
      drawer.append(item);
    });
    const divider = document.createElement("div");
    divider.className = "drawer-divider";
    drawer.append(divider);
    [
      ["Game Hub", requestHub],
      ["Prize stock", openPrizeStock],
      ["Toggle fullscreen", toggleFullscreen],
      ["Reset progress", resetProgress]
    ].forEach(([label, callback]) => {
      const item = document.createElement("button");
      item.type = "button";
      item.textContent = label;
      item.onclick = callback;
      drawer.append(item);
    });
    const hint = document.createElement("p");
    hint.textContent = "Press H to close controls · Esc also closes";
    drawer.append(hint);
  }

  function render(html, actions, options) {
    clearScheduled();
    view.innerHTML = html;
    currentActions = actions || [];
    roundActive = Boolean(options && options.active);
    bindActionButtons();
    drawDrawer();
    homeButton.hidden = !currentGame;
  }

  function updateActions(actions, active) {
    currentActions = actions || [];
    if (typeof active === "boolean") roundActive = active;
    bindActionButtons();
    drawDrawer();
  }

  function toggleDrawer(force) {
    drawerOpen = typeof force === "boolean" ? force : !drawerOpen;
    drawDrawer();
  }

  function stopController() {
    clearScheduled();
    if (controller && typeof controller.stop === "function") controller.stop();
  }

  function renderIntro(game) {
    render(
      `<div class="big-art">${game.art}</div><h1 style="color:${escapeHtml(game.accent)}">${escapeHtml(game.title)}</h1><p class="lead">${escapeHtml(game.description)}</p><div class="button-row">${button("begin-game", "Start game", game.accent)}</div>`,
      [
        { id: "begin-game", label: "Start game", run: () => renderRules(game) },
        { id: "intro-hub", label: "Game Hub", run: requestHub }
      ],
      { active: false }
    );
  }

  function renderRules(game) {
    const rules = game.rules.map((rule, index) =>
      `<div class="screen-card">${index + 1}. ${escapeHtml(rule)}</div>`
    ).join("");
    render(
      `<h2 style="color:${escapeHtml(game.accent)}">How to play</h2><div class="rules-list">${rules}</div><div class="button-row">${button("start-round", "Let’s play!", game.accent)}</div>`,
      [
        { id: "start-round", label: "Let’s play!", run: () => controller.start() },
        { id: "back-intro", label: "Back", run: () => renderIntro(game) },
        { id: "rules-hub", label: "Game Hub", run: requestHub }
      ],
      { active: false }
    );
  }

  function requestHub() {
    if (roundActive && !window.confirm("Stop this round and return to the Game Hub?")) return;
    stopController();
    controller = null;
    currentGame = null;
    roundActive = false;
    drawerOpen = false;
    renderHub();
  }

  function enterGame(game) {
    currentGame = game;
    controller = game.create(makeContext());
    renderIntro(game);
  }

  function registerGames(games) {
    games.forEach(game => {
      if (!game || !game.id || !game.title || typeof game.create !== "function") {
        throw new Error("Every game registry entry needs an id, title, and create function.");
      }
      if (registry.some(item => item.id === game.id)) throw new Error(`Duplicate game id: ${game.id}`);
      registry.push(game);
    });
    registry.sort((first, second) => first.order - second.order);
    renderHub();
  }

  function renderHub() {
    const enabled = registry.filter(game => game.enabled !== false);
    const pageSize = 6;
    const pageCount = Math.max(1, Math.ceil(enabled.length / pageSize));
    page = Math.min(page, pageCount - 1);
    const games = enabled.slice(page * pageSize, (page + 1) * pageSize);
    const tiles = games.map(game =>
      `<button type="button" class="game-tile" data-action="game-${escapeHtml(game.id)}" style="--accent:${escapeHtml(game.accent)}"><span class="tile-art">${game.art}</span><span class="tile-title">${escapeHtml(game.title)}</span><span class="tile-desc">${escapeHtml(game.description)}</span></button>`
    ).join("");
    const pageControls = pageCount > 1
      ? `<div class="row pager">${button("previous-page", "← Previous", "#6b349a")}<span>Page ${page + 1} of ${pageCount}</span>${button("next-page", "Next →", "#6b349a")}</div>`
      : "";
    render(
      `<header class="hub-heading"><h1 aria-label="Madhutty's and Dhanu's Birthday Bash"><span class="hub-title-base" aria-hidden="true">Madhutty's and Dhanu's Birthday Bash</span><span class="hub-title-sheen" aria-hidden="true">Madhutty's and Dhanu's Birthday Bash</span></h1><p>Laugh, play and win prizes!</p></header><div class="tile-grid" style="grid-template-columns:repeat(${Math.min(3, games.length)}, minmax(0, 1fr));grid-template-rows:repeat(${Math.ceil(games.length / 3)}, minmax(0, 1fr))">${tiles}</div>${pageControls}`,
      [
        ...games.map(game => ({ id: `game-${game.id}`, label: game.title, run: () => enterGame(game) })),
        ...(pageCount > 1 ? [
          { id: "previous-page", label: "Previous page", run: () => { page = (page + pageCount - 1) % pageCount; renderHub(); } },
          { id: "next-page", label: "Next page", run: () => { page = (page + 1) % pageCount; renderHub(); } }
        ] : [])
      ],
      { active: false }
    );
    homeButton.hidden = true;
  }

  function getPrizeList() {
    const game = registry.find(item => item.id === "movie-mania");
    return game ? game.prizes : [];
  }

  function openPrizeStock() {
    if (currentGame && roundActive && !window.confirm("Leave this round to manage prize stock?")) return;
    stopController();
    controller = null;
    currentGame = null;
    roundActive = false;
    drawerOpen = false;
    const prizes = getPrizeList();
    const current = Array.isArray(progress.availablePrizes)
      ? progress.availablePrizes
      : prizes.filter(prize => prize.available !== false).map(prize => prize.id);
    const rows = prizes.map(prize => {
      const available = current.includes(prize.id);
      return `<div class="stock-row"><span>${escapeHtml(prize.name)}</span>${button(`stock-${prize.id}`, available ? "In stock" : "Out of stock", available ? "#00696b" : "#6b349a")}</div>`;
    }).join("");
    const actions = prizes.map(prize => ({
      id: `stock-${prize.id}`,
      label: `${prize.name}: ${current.includes(prize.id) ? "mark out of stock" : "mark in stock"}`,
      run: () => {
        const next = Array.isArray(progress.availablePrizes)
          ? [...progress.availablePrizes]
          : prizes.filter(item => item.available !== false).map(item => item.id);
        const index = next.indexOf(prize.id);
        if (index >= 0) next.splice(index, 1);
        else next.push(prize.id);
        progress.availablePrizes = next;
        saveProgress();
        openPrizeStock();
      }
    }));
    render(
      `<h1>Prize stock</h1><p class="lead">Switch off prizes that have run out.</p><div class="stock-list">${rows}</div><div class="button-row">${button("stock-done", "Done")}</div>`,
      [...actions, { id: "stock-done", label: "Done", run: renderHub }],
      { active: false }
    );
  }

  async function resetProgress() {
    const confirmed = await confirmInPage({
      title: "Reset all games?",
      message: "This clears saved game progress and prize stock. This cannot be undone.",
      confirmLabel: "Reset all games"
    });
    if (!confirmed) return;
    stopController();
    controller = null;
    currentGame = null;
    roundActive = false;
    progress = { ...defaults };
    stageContent.querySelectorAll(".confetti").forEach(piece => piece.remove());
    saveProgress();
    drawerOpen = false;
    renderHub();
  }

  function toggleFullscreen() {
    const result = document.fullscreenElement
      ? document.exitFullscreen()
      : stage.requestFullscreen();
    if (result && typeof result.catch === "function") {
      result.catch(error => {
        setStatus(`Could not change fullscreen mode: ${error.message}`, true);
        console.error("Fullscreen request failed:", error);
      });
    }
  }

  function confetti() {
    playSound("confetti-blast");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#a8235a", "#6b349a", "#00969a", "#ffc83d"];
    for (let index = 0; index < 180; index += 1) {
      const piece = document.createElement("i");
      piece.className = "confetti";
      piece.style.left = `${Math.random() * 1920}px`;
      piece.style.background = colors[index % colors.length];
      piece.style.animationDelay = `${Math.random()}s`;
      stageContent.append(piece);
      window.setTimeout(() => piece.remove(), 4200);
    }
  }

  function makeContext() {
    return {
      get: (key, fallback) => progress[key] === undefined || progress[key] === null ? fallback : progress[key],
      set: (key, value) => { progress[key] = value; return saveProgress(); },
      confirm: confirmInPage,
      playSound: playSound,
      button,
      escape: escapeHtml,
      render,
      updateActions,
      after(callback, milliseconds) {
        const id = window.setTimeout(callback, milliseconds);
        scheduled.push({ id, interval: false });
        return id;
      },
      every(callback, milliseconds) {
        const id = window.setInterval(callback, milliseconds);
        scheduled.push({ id, interval: true });
        return id;
      },
      cancel(id) {
        const timer = scheduled.find(item => item.id === id);
        if (!timer) return;
        timer.interval ? clearInterval(id) : clearTimeout(id);
        scheduled = scheduled.filter(item => item.id !== id);
      },
      createTimer: makeTimer,
      confetti,
      stopRound() {
        if (controller && typeof controller.stop === "function") controller.stop();
        renderIntro(currentGame);
      },
      goHub: requestHub,
      setStatus
    };
  }

  function playSound(effect) {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;

    const sounds = {
      "card-shuffle": { start: 520, end: 180, duration: 0.18, type: "triangle", volume: 0.42 },
      "wheel-start": { start: 680, end: 120, duration: 0.55, type: "sawtooth", volume: 0.3 },
      "wheel-tick": { start: 880, end: 420, duration: 0.09, type: "square", volume: 0.24 },
      "ui-click": { start: 880, end: 620, duration: 0.07, type: "triangle", volume: 0.13 },
      "confetti-blast": { start: 125, end: 38, duration: 0.42, type: "sine", volume: 0.7 }
    };
    const sound = sounds[effect];
    if (!sound) return;

    try {
      if (!soundContext || soundContext.state === "closed") {
        soundContext = new AudioContextConstructor();
      }
      const context = soundContext;
      const play = () => {
        if (context !== soundContext || context.state === "closed") return;
        if (effect === "confetti-blast") {
          const startAt = context.currentTime + 0.01;
          const duration = 0.38;
          const buffer = context.createBuffer(
            1,
            Math.ceil(context.sampleRate * duration),
            context.sampleRate,
          );
          const samples = buffer.getChannelData(0);
          for (let index = 0; index < samples.length; index += 1)
            samples[index] = Math.random() * 2 - 1;

          const noise = context.createBufferSource();
          const noiseGain = context.createGain();
          noise.buffer = buffer;
          noiseGain.gain.setValueAtTime(0.55, startAt);
          noiseGain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
          noise.connect(noiseGain).connect(context.destination);
          noise.start(startAt);

          const boom = context.createOscillator();
          const boomGain = context.createGain();
          boom.type = "sine";
          boom.frequency.setValueAtTime(125, startAt);
          boom.frequency.exponentialRampToValueAtTime(38, startAt + 0.42);
          boomGain.gain.setValueAtTime(0.7, startAt);
          boomGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.42);
          boom.connect(boomGain).connect(context.destination);
          boom.start(startAt);
          boom.stop(startAt + 0.42);
          return;
        }
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const startAt = context.currentTime + 0.01;
        oscillator.type = sound.type;
        oscillator.frequency.setValueAtTime(sound.start, startAt);
        oscillator.frequency.exponentialRampToValueAtTime(sound.end, startAt + sound.duration);
        gain.gain.setValueAtTime(sound.volume, startAt);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + sound.duration);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(startAt);
        oscillator.stop(startAt + sound.duration);
      };

      if (context.state === "running") play();
      else context.resume().then(play).catch(error => console.error("Could not resume sound effects:", error));
    } catch (error) {
      console.error("Could not play sound effect:", error);
    }
  }

  function makeTimer(onChange) {
    const duration = 60;
    let left = duration;
    let interval = null;

    function draw() {
      const number = view.querySelector(".timer-value");
      const fill = view.querySelector(".timer-fill");
      if (number) number.textContent = String(left);
      if (fill) fill.style.width = `${left / duration * 100}%`;
    }

    function notify() {
      if (typeof onChange === "function") onChange();
    }

    function pause() {
      if (interval === null) return;
      clearInterval(interval);
      scheduled = scheduled.filter(item => item.id !== interval);
      interval = null;
      notify();
    }

    function start() {
      if (interval !== null || left === 0) return;
      interval = window.setInterval(() => {
        left = Math.max(0, left - 1);
        draw();
        if (left === 0) pause();
      }, 1000);
      scheduled.push({ id: interval, interval: true });
      notify();
    }

    function reset() {
      if (interval !== null) {
        clearInterval(interval);
        scheduled = scheduled.filter(item => item.id !== interval);
        interval = null;
      }
      left = duration;
      draw();
      notify();
    }

    return {
      html: `<div class="timer"><span class="timer-value">${duration}</span><div class="timer-track"><div class="timer-fill"></div></div></div><div class="button-row timer-controls">${button("timer-start", "Start timer")} ${button("timer-pause", "Pause")} ${button("timer-resume", "Resume")} ${button("timer-stop", "Reset timer")}</div>`,
      actions() {
        if (left === 0) return [{ id: "timer-stop", label: "Reset timer", run: reset }];
        if (interval !== null) return [
          { id: "timer-pause", label: "Pause timer", run: pause },
          { id: "timer-stop", label: "Reset timer", run: reset }
        ];
        if (left !== duration) return [
          { id: "timer-resume", label: "Resume timer", run: start },
          { id: "timer-stop", label: "Reset timer", run: reset }
        ];
        return [
          { id: "timer-start", label: "Start timer", run: start },
          { id: "timer-stop", label: "Reset timer", run: reset }
        ];
      },
      get remaining() { return left; },
      get running() { return interval !== null; }
    };
  }

  document.addEventListener("click", event => {
    if (event.target instanceof Element && event.target.closest("button:not(:disabled)"))
      playSound("ui-click");
  }, true);
  homeButton.addEventListener("click", requestHub);
  resetButton.addEventListener("click", resetProgress);
  window.addEventListener("keydown", event => {
    if (event.key.toLowerCase() === "h" && !event.repeat) toggleDrawer();
    if (event.key === "Escape") toggleDrawer(false);
  });
  window.addEventListener("resize", fitStage);

  function fitStage() {
    if (window.matchMedia("(max-width: 900px)").matches) {
      stageContent.style.transform = "none";
      return;
    }
    stageContent.style.transform = `translate(-50%, -50%) scale(${Math.max(window.innerWidth / 1920, window.innerHeight / 1080)})`;
  }

  loadProgress();
  fitStage();
  window.IshaGameHub = {
    registerGames,
    get: (key, fallback) => progress[key] === undefined || progress[key] === null ? fallback : progress[key],
    setStatus
  };
})();
