(function () {
  "use strict";

  const songs = [
    {
      id: "song-1",
      name: "നീ മധു പകരൂ.. മലർ ചൊരിയൂ",
      info: "",
      file: "games/name-that-tune/songs/song-1.mp3",
      fullFile: "games/name-that-tune/songs/song-1-full.mp3",
    },
    {
      id: "song-2",
      name: "പവിഴമല്ലി പൂത്തുലഞ്ഞ നീല വാനം",
      info: "",
      file: "games/name-that-tune/songs/song-2.mp3",
      fullFile: "games/name-that-tune/songs/song-2-full.mp3",
    },
    {
      id: "song-3",
      name: "ഓലത്തുമ്പത്തിരുന്നൂയലാടും ചെല്ല പൈങ്കിളീ",
      info: "",
      file: "games/name-that-tune/songs/song-3.mp3",
      fullFile: "games/name-that-tune/songs/song-3-full.mp3",
    },
    {
      id: "song-4",
      name: "നിലാവിന്റെ നീല ഭസ്മ കുറിയണിഞ്ഞവളെ",
      info: "",
      file: "games/name-that-tune/songs/song-4.mp3",
      fullFile: "games/name-that-tune/songs/song-4-full.mp3",
    },
    {
      id: "song-5",
      name: "രാര വേണു ഗോപബാല",
      info: "",
      file: "games/name-that-tune/songs/song-5.mp3",
      fullFile: "games/name-that-tune/songs/song-5-full.mp3",
    },
    {
      id: "song-6",
      name: "ഓ സൈനബ.. അഴകുള്ള സൈനബ",
      info: "",
      file: "games/name-that-tune/songs/song-6.mp3",
      fullFile: "games/name-that-tune/songs/song-6-full.mp3",
    },
  ];

  window.IshaGames = window.IshaGames || {};
  window.IshaGames.nameThatTune = {
    id: "name-that-tune",
    title: "Name That Tune!",
    description: "Hear the song, shout its name!",
    art: "🎧🎵",
    accent: "#00696b",
    order: 3,
    enabled: true,
    rules: [
      "ആദ്യത്തെ 20 സെക്കൻഡ് പാട്ട് കേട്ട് ഏത് പാട്ടാണെന്ന് കണ്ടുപിടിക്കണം!",
      "ഉത്തരം പറയാൻ 60 സെക്കൻഡ് സമയമുണ്ട്.",
      "എല്ലാവരും റെഡിയായാൽ അവതാരകൻ  ഉത്തരം വെളിപ്പെടുത്തും!",
    ],
    create(ctx) {
      let timer = null;
      let audio = null;
      let activeSong = null;
      let currentIndex = 0;
      let playback = "stopped";
      let revealed = false;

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

      function songOrder() {
        const used = ctx.get("songUsed", []);
        return songs.filter((song) => !used.includes(song.id));
      }

      function setWave(playing) {
        const wave = document.querySelector(".wave");
        if (wave) wave.classList.toggle("playing", playing);
      }

      function closeAudio() {
        if (audio) {
          audio.onended = null;
          audio.onerror = null;
          audio.ontimeupdate = null;
          audio.pause();
          audio = null;
        }
        playback = "stopped";
        setWave(false);
      }

      function playbackActions() {
        if (playback === "playing")
          return [
            { id: "pause-audio", label: "Pause audio", run: pauseAudio },
            { id: "stop-audio", label: "Stop audio", run: stopAudio },
          ];
        if (playback === "paused")
          return [
            { id: "resume-audio", label: "Resume audio", run: resumeAudio },
            { id: "stop-audio", label: "Stop audio", run: stopAudio },
          ];
        return revealed
          ? [
              {
                id: "play-full-song",
                label: "Play full song (up to 1 minute)",
                run: () => playAudio(60, activeSong.fullFile),
              },
            ]
          : [
              {
                id: "play-clip",
                label: "Play first 20 seconds",
                run: () => playAudio(20),
              },
            ];
      }

      function screenActions() {
        return [
          ...playbackActions(),
          ...(timer ? timer.actions() : []),
          ...(revealed
            ? [{ id: "next-song", label: "Next song", run: showNext }]
            : [{ id: "reveal-song", label: "Reveal answer", run: reveal }]),
          stopAction,
        ];
      }

      function syncActions() {
        ctx.updateActions(screenActions(), true);
      }

      function showNext() {
        closeAudio();
        const used = ctx.get("songUsed", []);
        if (!used.includes(activeSong.id))
          ctx.set("songUsed", [...used, activeSong.id]);
        stopTimer();
        revealed = false;
        startSong();
      }

      function reveal() {
        closeAudio();
        stopTimer();
        revealed = true;
        ctx.render(
          `<p class="eyebrow">The song was</p><h1 class="panel" style="--accent:#00696b">${ctx.escape(activeSong.name)}</h1>${activeSong.info ? `<p class="lead">${ctx.escape(activeSong.info)}</p>` : ""}<div class="wave" aria-label="Audio waveform">${"<i></i>".repeat(24)}</div><p id="audio-note" class="muted"></p><div class="button-row tune-play-controls">${ctx.button("play-full-song", "Play full song (up to 1 minute)", "#00696b")} ${ctx.button("pause-audio", "Pause audio", "#00696b")} ${ctx.button("resume-audio", "Resume audio", "#00696b")} ${ctx.button("stop-audio", "Stop audio", "#00696b")}</div>${ctx.button("next-song", "Next song", "#00696b")}`,
          screenActions(),
          { active: true },
        );
        ctx.confetti();
      }

      function finish() {
        ctx.render(
          `<div class="big-art">🎉 🎵 🎂</div><h1>Tune time complete!</h1><p class="lead">You heard it, you nailed it! Time to cut the cake!</p>${ctx.button("tune-hub", "Back to Game Hub")}`,
          [{ id: "tune-hub", label: "Back to Game Hub", run: ctx.goHub }],
          { active: false },
        );
        ctx.confetti();
      }

      function handleAudioEnd() {
        closeAudio();
        syncActions();
      }

      function stopAudio() {
        closeAudio();
        syncActions();
      }

      function playAudio(maxDuration, file = activeSong.file) {
        closeAudio();
        const note = document.querySelector("#audio-note");
        if (note) note.textContent = "";
        if (!file) {
          if (note)
            note.textContent = "No audio file is configured for this song.";
          return;
        }
        audio = new Audio(file);
        audio.onended = handleAudioEnd;
        audio.onerror = () => {
          const message = document.querySelector("#audio-note");
          if (message)
            message.textContent = `Could not load ${file}. Check that the file exists and is a supported audio format.`;
          handleAudioEnd();
        };
        audio.ontimeupdate = () => {
          if (audio && maxDuration !== null && audio.currentTime >= maxDuration)
            handleAudioEnd();
        };
        playback = "playing";
        setWave(true);
        audio
          .play()
          .then(() => {
            syncActions();
          })
          .catch((error) => {
            const message = document.querySelector("#audio-note");
            if (message)
              message.textContent =
                "Could not play this song. Try again and check the browser’s audio permissions.";
            handleAudioEnd();
            console.error("Could not start tune playback:", error);
          });
        syncActions();
      }

      function pauseAudio() {
        if (playback !== "playing") return;
        if (audio) audio.pause();
        playback = "paused";
        setWave(false);
        syncActions();
      }

      function resumeAudio() {
        if (playback !== "paused") return;
        if (audio) {
          audio
            .play()
            .then(() => {
              playback = "playing";
              setWave(true);
              syncActions();
            })
            .catch((error) => {
              const message = document.querySelector("#audio-note");
              if (message)
                message.textContent =
                  "Could not resume this clip. Try replay or skip.";
              console.error("Could not resume song clip:", error);
            });
          return;
        }
      }

      function startSong() {
        const remaining = songOrder();
        if (!remaining.length) {
          finish();
          return;
        }
        activeSong = remaining[0];
        currentIndex = songs.indexOf(activeSong);
        playback = "stopped";
        revealed = false;
        timer = ctx.createTimer(syncActions);
        ctx.render(
          `<p class="eyebrow">Song ${currentIndex + 1} of ${songs.length}</p><div class="big-art">🎧 🎵</div><div class="wave" aria-label="Audio waveform">${"<i></i>".repeat(24)}</div><p id="audio-note" class="muted"></p><div class="button-row tune-play-controls">${ctx.button("play-clip", "Play first 20 seconds", "#00696b")} ${ctx.button("pause-audio", "Pause audio", "#00696b")} ${ctx.button("resume-audio", "Resume audio", "#00696b")} ${ctx.button("stop-audio", "Stop audio", "#00696b")}</div>${timer.html}<div class="reveal-button-dock">${ctx.button("reveal-song", "Reveal answer", "#a8235a")}</div>`,
          screenActions(),
          { active: true },
        );
      }

      return {
        start: startSong,
        stop() {
          closeAudio();
          timer = null;
          revealed = false;
        },
      };
    },
  };
})();
