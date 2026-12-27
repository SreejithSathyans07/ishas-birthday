(function () {
  "use strict";

  const GIFT_COUNT = 3;
  const CARD_COUNT = 6;
  const CARD_ROUNDS = 6;
  const SWAP_COUNT = 8;
  const SWAP_MS = 800;
  const CARD_WIDTH = 230;

  window.IshaGames = window.IshaGames || {};
  window.IshaGames.luckyCards = {
    id: "lucky-cards",
    title: "Lucky Cards!",
    description: "Watch closely, then pick!",
    art: "🃏🎁",
    accent: "#a8235a",
    order: 2,
    enabled: true,
    rules: [
      "ആറ് കാർഡുകളുണ്ട്. മൂന്നെണ്ണത്തിൽ സമ്മാനവും ബാക്കി മൂന്നെണ്ണത്തിൽ ഒന്നുമില്ല!",
      "കാർഡുകൾ അങ്ങോട്ടും ഇങ്ങോട്ടും മാറുന്നത് ശ്രദ്ധിച്ച് നോക്കുക!",
      "ഒരു നമ്പർ വിളിച്ച് ഒരു കാർഡ് തിരഞ്ഞെടുക്കാം. ഓരോ റൗണ്ടിലും ഒരവസരം മാത്രം!",
    ],
    create(ctx) {
      let cards = [];
      let phase = "idle";
      let swapCount = 0;
      let runId = 0;

      const stopAction = {
        id: "stop-round",
        label: "Stop round",
        run: ctx.stopRound,
      };
      const isCompactBoard = () => window.matchMedia("(max-width: 900px)").matches;
      const slotLeft = slot => isCompactBoard()
        ? `${slot % 3 * 33.333}%`
        : `${slot * CARD_WIDTH}px`;
      const slotTop = slot => isCompactBoard() ? `${Math.floor(slot / 3) * 155}px` : "0";
      const playedRounds = () => {
        const count = ctx.get("cardsPlayed", 0);
        return Number.isInteger(count) && count >= 0 ? count : 0;
      };

      function actions() {
        if (phase === "mock-ready")
          return [
            {
              id: "mock-shuffle",
              label: "Start mock shuffle",
              run: () => shuffle(true),
            },
            {
              id: "start-real-round",
              label: "Skip demo — start real round",
              run: newRound,
            },
            stopAction,
          ];
        if (phase === "mock-mixing") return [stopAction];
        if (phase === "mock-reveal")
          return [
            {
              id: "reveal-mock-cards",
              label: "Reveal mock cards",
              run: revealMockCards,
            },
            stopAction,
          ];
        if (phase === "mock-result")
          return [
            {
              id: "start-real-round",
              label: "Start real round",
              run: newRound,
            },
            stopAction,
          ];
        if (phase === "idle" || phase === "show")
          return [
            { id: "shuffle-cards", label: "Shuffle", run: shuffle },
            { id: "new-round", label: "New round", run: newRound },
            stopAction,
          ];
        if (phase === "mixing") return [stopAction];
        if (phase === "guess") return [stopAction];
        if (phase === "result")
          return [
            {
              id: "new-round",
              label:
                playedRounds() >= CARD_ROUNDS ? "Finish game" : "Next round",
              run: () =>
                playedRounds() >= CARD_ROUNDS ? finish() : newRound(),
            },
            { id: "finish-cards", label: "Finish game", run: finish },
            stopAction,
          ];
        return [stopAction];
      }

      function syncActions() {
        ctx.updateActions(actions(), phase !== "idle");
      }

      function drawCard(card, faceUp, number) {
        card.element.classList.toggle("is-open", faceUp);
        card.element.style.left = slotLeft(card.slot);
        card.element.style.top = slotTop(card.slot);
        card.element.style.setProperty(
          "--accent",
          faceUp ? "#fffdfa" : "#6b349a",
        );
        card.element.style.background = faceUp ? "#fffdfa" : "#6b349a";
        card.element.style.color = faceUp ? "#2e1a52" : "#fff";
        card.element.innerHTML = `<span class="card-mark">${faceUp ? (card.gift ? "🎁" : "○") : "?"}</span><small>${number || (faceUp ? (card.gift ? "Gift" : "Empty") : "")}</small>`;
        card.element.disabled = phase !== "guess";
      }

      function setMessage(message) {
        const element = document.querySelector("#cards-message");
        if (element) element.textContent = message;
      }

      function finish() {
        phase = "complete";
        ctx.render(
          `<div class="big-art">🎉 🧜‍♀️ 🎁</div><h1>Lucky Cards complete!</h1><p class="lead">Thanks for playing. Time to celebrate!</p>${ctx.button("cards-hub", "Back to Game Hub")}`,
          [{ id: "cards-hub", label: "Back to Game Hub", run: ctx.goHub }],
          { active: false },
        );
        ctx.confetti();
      }

      function showMockShuffle() {
        swapCount = 0;
        cards = Array.from({ length: CARD_COUNT }, (_, index) => ({
          id: index,
          gift: index < GIFT_COUNT,
          slot: index,
          element: null,
        }));
        renderBoard("Watch a mock shuffle first — no prize is awarded.", true);
      }

      function completeMockShuffle() {
        phase = "mock-reveal";
        cards.forEach((card) => drawCard(card, false, card.slot + 1));
        setMessage(
          "Mock shuffle complete. Click when you’re ready to reveal the cards.",
        );
        syncActions();
      }

      function revealMockCards() {
        if (phase !== "mock-reveal") return;
        phase = "mock-result";
        cards.forEach((card) => drawCard(card, true, card.slot + 1));
        setMessage("That was the mock shuffle. Now the real round begins!");
        const startButton = document.querySelector(
          '[data-action="start-real-round"]',
        );
        if (startButton) startButton.textContent = "Start real round";
        const instructions = document.querySelector("#cards-instructions");
        if (instructions)
          instructions.textContent =
            "The cards are shown face up to explain the shuffle. The real round will start fresh.";
        syncActions();
      }

      function renderBoard(message, mock) {
        phase = mock ? "mock-ready" : "show";
        const controls = mock
          ? `${ctx.button("mock-shuffle", "Start mock shuffle", "#a8235a")} ${ctx.button("reveal-mock-cards", "Reveal mock cards")} ${ctx.button("start-real-round", "Skip demo — start real round")}`
          : `${ctx.button("shuffle-cards", "Shuffle", "#a8235a")} ${ctx.button("new-round", "New round")}`;
        ctx.render(
          `<h2 id="cards-message">${ctx.escape(message)}</h2><div class="cards-board">${cards.map((card) => `<button type="button" class="memory-card" data-card="${card.id}" aria-label="Card ${card.id + 1}"></button>`).join("")}</div><p id="cards-instructions" class="muted">${mock ? "Watch how the face-down cards move. This demonstration does not award a prize." : `Round ${playedRounds() + 1} of ${CARD_ROUNDS} · Gifts: ${GIFT_COUNT} · No gifts: ${CARD_COUNT - GIFT_COUNT} · Swaps: ${SWAP_COUNT}`}</p><div class="button-row">${controls}</div>`,
          actions(),
          { active: mock },
        );
        cards.forEach((card) => {
          card.element = document.querySelector(`[data-card="${card.id}"]`);
          drawCard(card, true);
          card.element.onclick = () => choose(card);
        });
      }

      function newRound() {
        if (playedRounds() >= CARD_ROUNDS) {
          finish();
          return;
        }
        runId += 1;
        phase = "show";
        swapCount = 0;
        const shuffled = Array.from({ length: CARD_COUNT }, (_, index) => ({
          id: index,
          gift: index < GIFT_COUNT,
          slot: index,
          element: null,
        }));
        for (let index = shuffled.length - 1; index > 0; index -= 1) {
          const swapIndex = Math.floor(Math.random() * (index + 1));
          [shuffled[index], shuffled[swapIndex]] = [
            shuffled[swapIndex],
            shuffled[index],
          ];
        }
        cards = shuffled;
        renderBoard("Remember where the gifts are!", false);
      }

      function shuffle(mock) {
        if (mock ? phase !== "mock-ready" : phase !== "show") return;
        phase = mock ? "mock-mixing" : "mixing";
        const currentRun = ++runId;
        setMessage(mock ? "Mock shuffle — watch closely!" : "Keep watching...");
        cards.forEach((card) => drawCard(card, false));
        syncActions();

        function swapNext() {
          if (
            currentRun !== runId ||
            phase !== (mock ? "mock-mixing" : "mixing")
          )
            return;
          if (swapCount >= SWAP_COUNT) {
            if (mock) {
              completeMockShuffle();
              return;
            }
            phase = "guess";
            setMessage("Which number has a gift? Call one number!");
            cards.forEach((card) => drawCard(card, false, card.slot + 1));
            syncActions();
            return;
          }
          const first = Math.floor(Math.random() * CARD_COUNT);
          const second =
            (first + 1 + Math.floor(Math.random() * (CARD_COUNT - 1))) %
            CARD_COUNT;
          ctx.playSound("card-shuffle");
          const left = cards.find((card) => card.slot === first);
          const right = cards.find((card) => card.slot === second);
          [left.slot, right.slot] = [right.slot, left.slot];
          [left, right].forEach((card, index) => {
            card.element.style.transitionDuration = `${SWAP_MS}ms, 350ms`;
            card.element.style.transform = `translateY(${index ? 35 : -35}px)`;
            card.element.style.left = slotLeft(card.slot);
            card.element.style.top = slotTop(card.slot);
          });
          swapCount += 1;
          ctx.after(() => {
            cards.forEach((card) => {
              card.element.style.transform = "";
            });
            swapNext();
          }, SWAP_MS);
        }
        swapNext();
      }

      function choose(card) {
        if (phase !== "guess") return;
        phase = "result";
        cards.forEach((item) => {
          item.element.disabled = true;
        });
        drawCard(card, true, card.slot + 1);
        setMessage(card.gift ? "You won a gift! 🎁" : "No gift this time! 🫧");
        const roundsCompleted = playedRounds() + 1;
        ctx.set("cardsPlayed", roundsCompleted);
        const instructions = document.querySelector("#cards-instructions");
        if (instructions)
          instructions.textContent = `Round ${roundsCompleted} of ${CARD_ROUNDS} complete · Gifts: ${GIFT_COUNT} · No gifts: ${CARD_COUNT - GIFT_COUNT}`;
        const nextButton = document.querySelector('[data-action="new-round"]');
        if (nextButton)
          nextButton.textContent =
            roundsCompleted >= CARD_ROUNDS ? "Finish game" : "Next round";
        syncActions();
        if (card.gift) ctx.confetti();
      }

      return {
        start: () =>
          playedRounds() >= CARD_ROUNDS ? finish() : showMockShuffle(),
        stop() {
          runId += 1;
          phase = "idle";
        },
      };
    },
  };
})();
