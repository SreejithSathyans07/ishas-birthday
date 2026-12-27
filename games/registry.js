(function () {
  "use strict";

  const entries = [
    { key: "movieMania", script: "./games/movie-mania/game.js" },
    { key: "luckyCards", script: "./games/lucky-cards/game.js" },
    { key: "nameThatTune", script: "./games/name-that-tune/game.js" }
  ];

  function loadEntry(entry) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = entry.script;
      script.onload = () => {
        const game = window.IshaGames && window.IshaGames[entry.key];
        if (!game) {
          reject(new Error(`The ${entry.key} module did not register a game.`));
          return;
        }
        resolve(game);
      };
      script.onerror = () => reject(new Error(`Could not load ${entry.script}.`));
      document.head.append(script);
    });
  }

  Promise.all(entries.map(entry => loadEntry(entry).catch(error => {
    console.error("Game module failed to load:", error);
    return null;
  }))).then(games => {
    window.IshaGameHub.registerGames(games.filter(Boolean));
    if (games.some(game => game === null)) {
      window.IshaGameHub.setStatus("One or more games could not load. The other games are still available.", true);
    }
  }).catch(error => {
    console.error("Could not initialize the game registry:", error);
    window.IshaGameHub.setStatus(`Could not initialize games: ${error.message}`, true);
  });
})();
