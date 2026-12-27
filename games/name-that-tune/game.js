(function () {
  "use strict";

  const songs = [
    { id: "twinkle", name: "Twinkle Twinkle Little Star", info: "Nursery rhyme", notes: [262, 262, 392, 392, 440, 440, 392, 0, 349, 349, 330, 330, 294, 294, 262] },
    { id: "ode-to-joy", name: "Ode to Joy", info: "Ludwig van Beethoven", notes: [330, 330, 349, 392, 392, 349, 330, 294, 262, 262, 294, 330, 330, 294, 294] },
    { id: "mary-lamb", name: "Mary Had a Little Lamb", info: "Traditional nursery rhyme", notes: [330, 294, 262, 294, 330, 330, 330, 294, 294, 294, 330, 392, 392] }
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
      "Listen to the short tune and guess the song.",
      "You have 60 seconds. The timer does not reset on replay.",
      "The host reveals the answer when the room is ready!"
    ],
    create(ctx) {
      let timer = null;
      let audio = null;
      let activeSong = null;
      let currentIndex = 0;
      let playback = "stopped";
      let audioContext = null;
      let oscillatorTimeout = null;

      const stopAction = { id: "stop-round", label: "Stop round", run: ctx.stopRound };

      function songOrder() {
        const used = ctx.get("songUsed", []);
        return songs.filter(song => !used.includes(song.id));
      }

      function setWave(playing) {
        const wave = document.querySelector(".wave");
        if (wave) wave.classList.toggle("playing", playing);
      }

      function closeAudio() {
        if (audio) {
          audio.onended = null;
          audio.onerror = null;
          audio.pause();
          audio = null;
        }
        if (oscillatorTimeout !== null) {
          clearTimeout(oscillatorTimeout);
          oscillatorTimeout = null;
        }
        if (audioContext) {
          const oldContext = audioContext;
          audioContext = null;
          oldContext.close().catch(error => {
            console.error("Could not close audio context:", error);
          });
        }
        playback = "stopped";
        setWave(false);
      }

      function playbackActions() {
        if (playback === "playing") return [
          { id: "pause-audio", label: "Pause audio", run: pauseAudio },
          { id: "stop-audio", label: "Stop audio", run: closeAudio }
        ];
        if (playback === "paused") return [
          { id: "resume-audio", label: "Resume audio", run: resumeAudio },
          { id: "stop-audio", label: "Stop audio", run: closeAudio }
        ];
        return [{ id: "replay-audio", label: "Play / replay", run: playAudio }];
      }

      function screenActions() {
        return [
          ...playbackActions(),
          ...timer.actions(),
          { id: "reveal-song", label: "Reveal answer", run: reveal },
          stopAction
        ];
      }

      function syncActions() {
        ctx.updateActions(screenActions(), true);
      }

      function showNext() {
        closeAudio();
        const used = ctx.get("songUsed", []);
        if (!used.includes(activeSong.id)) ctx.set("songUsed", [...used, activeSong.id]);
        timer = null;
        startSong();
      }

      function reveal() {
        closeAudio();
        timer = null;
        ctx.render(
          `<p class="eyebrow">The song was</p><h1 class="panel" style="--accent:#00696b">${ctx.escape(activeSong.name)}</h1><p class="lead">${ctx.escape(activeSong.info)}</p>${ctx.button("next-song", "Next song", "#00696b")}`,
          [{ id: "next-song", label: "Next song", run: showNext }, stopAction],
          { active: true }
        );
      }

      function finish() {
        ctx.render(
          `<div class="big-art">🎉 🎵 🎂</div><h1>Tune time complete!</h1><p class="lead">You heard it, you nailed it! Time to cut the cake!</p>${ctx.button("tune-hub", "Back to Game Hub")}`,
          [{ id: "tune-hub", label: "Back to Game Hub", run: ctx.goHub }],
          { active: false }
        );
        ctx.confetti();
      }

      function handleAudioEnd() {
        playback = "stopped";
        setWave(false);
        syncActions();
      }

      function playAudio() {
        closeAudio();
        const note = document.querySelector("#audio-note");
        if (note) note.textContent = "";
        if (activeSong.file) {
          audio = new Audio(activeSong.file);
          audio.onended = handleAudioEnd;
          audio.onerror = () => {
            handleAudioEnd();
            const message = document.querySelector("#audio-note");
            if (message) message.textContent = "Could not play this clip. Skip to the next song.";
          };
          playback = "playing";
          audio.play().then(() => {
            setWave(true);
            syncActions();
          }).catch(error => {
            handleAudioEnd();
            const message = document.querySelector("#audio-note");
            if (message) message.textContent = "Could not play this clip. Skip to the next song.";
            console.error("Could not play song clip:", error);
          });
          syncActions();
          return;
        }
        if (typeof AudioContext === "undefined" && typeof webkitAudioContext === "undefined") {
          if (note) note.textContent = "Audio is not supported in this browser. Skip to the next song.";
          return;
        }
        const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
        audioContext = new AudioContextConstructor();
        const startAt = audioContext.currentTime + 0.05;
        activeSong.notes.forEach((frequency, index) => {
          if (!frequency) return;
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          const at = startAt + index * 0.4;
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0.22, at);
          gain.gain.exponentialRampToValueAtTime(0.001, at + 0.36);
          oscillator.connect(gain).connect(audioContext.destination);
          oscillator.start(at);
          oscillator.stop(at + 0.4);
        });
        playback = "playing";
        setWave(true);
        audioContext.resume().catch(error => {
          handleAudioEnd();
          const message = document.querySelector("#audio-note");
          if (message) message.textContent = "Could not play this tune. Try again or skip to the next song.";
          console.error("Could not start tune playback:", error);
        });
        oscillatorTimeout = window.setTimeout(handleAudioEnd, activeSong.notes.length * 400);
        syncActions();
      }

      function pauseAudio() {
        if (playback !== "playing") return;
        if (audio) audio.pause();
        if (audioContext) audioContext.suspend().catch(error => {
          console.error("Could not pause audio context:", error);
        });
        playback = "paused";
        setWave(false);
        syncActions();
      }

      function resumeAudio() {
        if (playback !== "paused") return;
        if (audio) {
          audio.play().then(() => {
            playback = "playing";
            setWave(true);
            syncActions();
          }).catch(error => {
            const message = document.querySelector("#audio-note");
            if (message) message.textContent = "Could not resume this clip. Try replay or skip.";
            console.error("Could not resume song clip:", error);
          });
          return;
        }
        if (audioContext) {
          audioContext.resume().then(() => {
            playback = "playing";
            setWave(true);
            syncActions();
          }).catch(error => {
            console.error("Could not resume audio context:", error);
          });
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
        timer = ctx.createTimer(syncActions);
        ctx.render(
          `<p class="eyebrow">Song ${currentIndex + 1} of ${songs.length}</p><div class="big-art">🎧 🎵</div><div class="wave" aria-label="Audio waveform">${"<i></i>".repeat(24)}</div><p id="audio-note" class="muted"></p>${timer.html}<div class="button-row">${ctx.button("replay-audio", "Play / replay", "#00696b")} ${ctx.button("pause-audio", "Pause audio", "#00696b")} ${ctx.button("resume-audio", "Resume audio", "#00696b")} ${ctx.button("stop-audio", "Stop audio", "#00696b")} ${ctx.button("reveal-song", "Reveal answer", "#a8235a")}</div>`,
          screenActions(),
          { active: true }
        );
      }

      return {
        start: startSong,
        stop() {
          closeAudio();
          timer = null;
        }
      };
    }
  };
})();
