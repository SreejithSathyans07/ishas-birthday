(function () {
  "use strict";

  const questions = [
    { id: "manichithrathazhu", emoji: "🔔🖼️🔒", answer: "മണിച്ചിത്രത്താഴ്" },
    { id: "vadhu", emoji: "👰🏻‍♀️🩺", answer: "വധു ഡോക്ടറാണ്" },
    { id: "nadodi", emoji: "🏞️🏃🏻‍♂️💨", answer: "നാടോടിക്കാറ്റ്" },
    { id: "thenmaavu", emoji: "🍯🌳⬆️", answer: "തേൻ മാവിൻ കൊമ്പത്തു" },
    { id: "runbaby", emoji: "🏃🏻‍♂️👶🏻🏃🏻‍♂️", answer: "റൺ ബേബി റൺ" },
    { id: "kilichundan", emoji: "🐥👄🥭", answer: "കിളിച്ചുണ്ടൻ മാമ്പഴം" },
  ];
  const prizes = [
    { id: "artificial-plant-1", name: "Artificial Plant 🪴", available: true },
    { id: "bottle-1", name: "Water Bottle 🥤", available: true },
    { id: "mug-1", name: "Mug ☕️", available: true },
    { id: "artificial-plant-2", name: "Artificial Plant 🪴", available: true },
    { id: "bottle-2", name: "Water Bottle 🥤", available: true },
    { id: "notebook", name: "Notebook 📒", available: true },
    { id: "mug-2", name: "Mug ☕️", available: true },
  ];
  const colors = [
    "#f6b8d2",
    "#cdb8f0",
    "#9fe3df",
    "#ffd0c2",
    "#bbd9f7",
    "#fff0b8",
    "#bfa9ec",
  ];

  window.IshaGames = window.IshaGames || {};
  window.IshaGames.movieMania = {
    id: "movie-mania",
    title: "Movie Mania!",
    description: "Crack the emojis, grab a prize!",
    art: "🎬🍿",
    accent: "#6b349a",
    order: 1,
    enabled: true,
    rules: [
      "ഇമോജിസ് കൂട്ടിയോജിപ്പിച്ചു ശരിയായ സിനിമാപ്പേര് കണ്ടു പിടിക്കുക",
      "ഉത്തരം അറിയാമെങ്കിൽ കൈ പൊക്കുക!",
      "ആദ്യം കൈ പോകുന്ന ആൾക്ക് ഉത്തരം പറയാം ",
      "ഉത്തരം പറയാൻ 60 സെക്കൻഡ് സമയമുണ്ട്!",
      "അവതാരകൻ ഉത്തരം കാണിക്കും. ശരിയാണെങ്കിൽ സമ്മാനച്ചക്രം കറക്കാം!",
    ],
    prizes,
    create(ctx) {
      let timer = null;
      let activeQuestion = null;
      let animationToken = 0;
      let stopped = false;

      const stopAction = {
        id: "stop-round",
        label: "Stop round",
        run: ctx.stopRound,
      };
      function stopTimer() {
        if (!timer) return;
        const pauseAction = timer
          .actions()
          .find((action) => action.id === "timer-pause");
        if (pauseAction) pauseAction.run();
        timer = null;
      }
      function prizeIds() {
        const saved = ctx.get("availablePrizes", null);
        return Array.isArray(saved)
          ? saved
          : prizes.filter((prize) => prize.available).map((prize) => prize.id);
      }
      function usedIds() {
        const saved = ctx.get("movieUsed", []);
        return Array.isArray(saved)
          ? saved.filter((id) =>
              questions.some((question) => question.id === id),
            )
          : [];
      }
      function markQuestionUsed() {
        if (!activeQuestion) return;
        const used = usedIds();
        if (!used.includes(activeQuestion.id))
          ctx.set("movieUsed", [...used, activeQuestion.id]);
        activeQuestion = null;
      }
      function nextQuestion() {
        stopTimer();
        markQuestionUsed();
        ctx.set("moviePending", null);
        showQuestion();
      }
      function finish() {
        ctx.render(
          `<div class="big-art">🎉 🧜‍♀️ 🎁</div><h1>Movie Mania complete!</h1><p class="lead">You cracked every movie clue. Now let’s celebrate!</p>${ctx.button("finish-hub", "Back to Game Hub")}`,
          [{ id: "finish-hub", label: "Back to Game Hub", run: ctx.goHub }],
          { active: false },
        );
        ctx.confetti();
      }
      function prizeAnnouncement(name, persisted) {
        ctx.render(
          `<div class="big-art">🎁</div><p class="eyebrow">You won</p><h1 class="panel" style="--accent:#a8235a">${ctx.escape(name)}</h1><p class="muted">Prize stock is updated for the next spin.</p>${ctx.button("prize-next", "Next question", "#a8235a")}`,
          [
            { id: "prize-next", label: "Next question", run: nextQuestion },
            stopAction,
          ],
          { active: true },
        );
      }
      function showPendingPrize(pending) {
        activeQuestion =
          questions.find((question) => question.id === pending.questionId) ||
          null;
        if (pending.prizeName) prizeAnnouncement(pending.prizeName, true);
        else showQuestion();
      }
      function showQuestion() {
        stopped = false;
        const pending = ctx.get("moviePending", null);
        if (pending && pending.questionId) {
          showPendingPrize(pending);
          return;
        }
        const used = usedIds();
        activeQuestion =
          questions.find((question) => !used.includes(question.id)) || null;
        if (!activeQuestion) {
          finish();
          return;
        }
        timer = ctx.createTimer(syncActions);
        const question = activeQuestion;
        function reveal() {
          stopTimer();
          ctx.render(
            `<p class="eyebrow">The answer is</p><h1 class="panel" style="--accent:#6b349a">${ctx.escape(question.answer)}</h1><p class="lead">Did someone guess it? Spin for a prize — or skip to the next clue.</p><div class="button-row">${ctx.button("spin-wheel", "Spin the wheel", "#a8235a")} ${ctx.button("skip-prize", "No winner — next question")}</div>`,
            [
              {
                id: "spin-wheel",
                label: "Spin the wheel",
                run: async () => {
                  if (
                    await ctx.confirm({
                      title: "Spin for a prize?",
                      message: "Start the prize wheel for this answer?",
                      confirmLabel: "Spin the wheel",
                    })
                  )
                    showWheel();
                },
              },
              {
                id: "skip-prize",
                label: "No winner — next question",
                run: async () => {
                  if (
                    await ctx.confirm({
                      title: "No winner?",
                      message:
                        "Skip the prize wheel and continue to the next clue?",
                      confirmLabel: "Next question",
                    })
                  )
                    nextQuestion();
                },
              },
              stopAction,
            ],
            { active: true },
          );
          ctx.confetti();
        }
        function syncActions() {
          if (!timer) return;
          ctx.updateActions(
            [
              ...timer.actions(),
              { id: "reveal-answer", label: "Reveal answer", run: reveal },
              stopAction,
            ],
            true,
          );
        }
        ctx.render(
          `<p class="eyebrow">Question ${used.length + 1} of ${questions.length}</p><div class="panel big-art" style="--accent:#6b349a;min-width:1100px">${question.emoji}</div>${timer.html}<div class="reveal-button-dock">${ctx.button("reveal-answer", "Reveal answer", "#a8235a")}</div>`,
          [
            ...timer.actions(),
            { id: "reveal-answer", label: "Reveal answer", run: reveal },
            stopAction,
          ],
          { active: true },
        );
      }
      function showWheel() {
        const available = prizes.filter((prize) =>
          prizeIds().includes(prize.id),
        );
        if (!available.length) {
          ctx.render(
            `<div class="big-art">🪸</div><h2>No prizes left in the wheel</h2><p class="lead">The host can update prize stock from the host controls.</p>${ctx.button("no-prize-next", "Next question")}`,
            [
              {
                id: "no-prize-next",
                label: "Next question",
                run: nextQuestion,
              },
              stopAction,
            ],
            { active: true },
          );
          return;
        }
        const step = 360 / available.length;
        const segments = available
          .map(
            (prize, index) =>
              `${colors[index % colors.length]} ${index * step}deg ${(index + 1) * step}deg`,
          )
          .join(", ");
        const labels = available
          .map(
            (prize, index) =>
              `<span class="wheel-label" style="transform:rotate(${index * step + step / 2 - 90}deg) translateX(${Math.min(150, window.innerWidth * 0.19)}px)">${ctx.escape(prize.name)}</span>`,
          )
          .join("");
        let spun = false;
        let chosen = null;
        const token = ++animationToken;
        const spin = () => {
          if (spun || stopped) return;
          spun = true;
          chosen = available[Math.floor(Math.random() * available.length)];
          const remaining = prizeIds().filter((id) => id !== chosen.id);
          ctx.set("availablePrizes", remaining);
          ctx.set("moviePending", {
            questionId: activeQuestion.id,
            prizeName: chosen.name,
          });
          const pointerAngle = available.indexOf(chosen) * step + step / 2;
          const wheel = document.querySelector("#prize-wheel");
          if (!wheel) throw new Error("Prize wheel was not available.");
          ctx.playSound("wheel-start");
          ctx.every(() => ctx.playSound("wheel-tick"), 180);
          wheel.style.transform = `rotate(${1800 - pointerAngle}deg)`;
          ctx.updateActions([stopAction], true);
          ctx.after(() => {
            if (token !== animationToken || stopped) return;
            prizeAnnouncement(chosen.name, true);
            ctx.confetti();
          }, 4200);
        };
        ctx.render(
          `<h2>Wheel of Luck!</h2><div class="wheel-pointer"></div><div id="prize-wheel" class="wheel" style="background:conic-gradient(${segments})">${labels}</div>${ctx.button("spin", "Spin!", "#a8235a")}`,
          [{ id: "spin", label: "Spin the wheel", run: spin }, stopAction],
          { active: true },
        );
      }

      return {
        start: showQuestion,
        stop() {
          stopped = true;
          animationToken += 1;
          timer = null;
        },
      };
    },
  };
})();
