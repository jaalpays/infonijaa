(function () {
  const songs = Array.isArray(window.FAVORITE_SONGS) ? window.FAVORITE_SONGS : [];
  const songsList = document.getElementById("songsList");
  const audioEl = document.getElementById("sharedAudio");
  const floatingPlayer = document.getElementById("floatingPlayer");
  const fpDiscBtn = document.getElementById("fpDiscBtn");
  const fpCover = document.getElementById("fpCover");
  const fpTitle = document.getElementById("fpTitle");
  const fpArtist = document.getElementById("fpArtist");
  const fpSeek = document.getElementById("fpSeek");
  const fpPlayBtn = document.getElementById("fpPlayBtn");
  const fpShuffleBtn = document.getElementById("fpShuffleBtn");

  if (!songsList || !audioEl || !songs.length) return;

  function escapeText(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  songsList.innerHTML = songs
    .map(
      (song, idx) => `
      <div class="song-card" data-index="${idx}" data-src="${escapeText(song.src)}" data-cover="${escapeText(song.cover || "profile.jpg")}">
        <div class="song-top">
          <img class="song-cover" src="${escapeText(song.cover || "profile.jpg")}" alt="${escapeText(song.title)} cover" onerror="this.src='profile.jpg'" />
          <div class="song-meta">
            <div class="song-line">
              <span class="song-artist">${escapeText(song.artist)}</span>
              <span class="song-sep">•</span>
              <span class="song-title">${escapeText(song.title)}</span>
            </div>
          </div>
          <button class="song-play-btn" type="button" aria-label="Play or pause Song">
            <i class="fas fa-play"></i>
          </button>
        </div>
        <div class="song-progress-wrap">
          <input class="song-seek" type="range" min="0" max="100" value="0" step="0.1" aria-label="Seek Song" />
          <span class="song-time">0:00</span>
        </div>
      </div>
    `
    )
    .join("");

  const songCards = Array.from(songsList.querySelectorAll(".song-card"));
  let activeCard = null;
  let fpCollapseTimer = null;

  function getSongInfo(card) {
    const idx = Number(card.dataset.index);
    const item = songs[idx] || {};
    return {
      src: item.src || card.dataset.src,
      cover: item.cover || card.dataset.cover || "profile.jpg",
      title: item.title || "Unknown Track",
      artist: item.artist || "Unknown Artist"
    };
  }

  function showFloatingNotification(autoHideMs = 4500) {
    if (!floatingPlayer) return;
    floatingPlayer.classList.add("expanded");
    if (fpCollapseTimer) clearTimeout(fpCollapseTimer);
    if (autoHideMs > 0) {
      fpCollapseTimer = setTimeout(() => {
        floatingPlayer.classList.remove("expanded");
      }, autoHideMs);
    }
  }

  function syncFloatingPlayerUI(isPlaying) {
    if (!floatingPlayer) return;
    floatingPlayer.classList.toggle("playing", isPlaying);
    if (fpPlayBtn) fpPlayBtn.querySelector("i").className = isPlaying ? "fas fa-pause" : "fas fa-play";
    if (activeCard) {
      const info = getSongInfo(activeCard);
      if (fpTitle) fpTitle.textContent = info.title;
      if (fpArtist) fpArtist.textContent = info.artist;
      if (fpCover) {
        fpCover.src = info.cover;
        fpCover.alt = `${info.title} cover`;
      }
    }
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }

  function resetCardsUI(exceptCard = null) {
    songCards.forEach((card) => {
      if (card === exceptCard) return;
      card.classList.remove("playing");
      const icon = card.querySelector(".song-play-btn i");
      if (icon) icon.className = "fas fa-play";
      const seek = card.querySelector(".song-seek");
      if (seek) seek.value = 0;
      const time = card.querySelector(".song-time");
      if (time) time.textContent = "0:00";
    });
  }

  function updateSongMarquees() {
    songCards.forEach((card) => {
      const meta = card.querySelector(".song-meta");
      const line = card.querySelector(".song-line");
      if (!meta || !line) return;
      line.classList.remove("marquee");
      const overflow = line.scrollWidth - meta.clientWidth;
      if (overflow > 4) {
        const duration = Math.max(5, Math.min(16, overflow / 18 + 4));
        line.style.setProperty("--slide-distance", `${overflow + 8}px`);
        line.style.setProperty("--slide-duration", `${duration}s`);
        line.classList.add("marquee");
      }
    });
  }

  function playSongCard(card, showNotif = true) {
    if (!card) return;
    const info = getSongInfo(card);
    const isSameCard = activeCard === card;

    if (!isSameCard) {
      resetCardsUI(card);
      activeCard = card;
      audioEl.src = info.src;
      audioEl.currentTime = 0;
      if (fpSeek) fpSeek.value = 0;
    }

    syncFloatingPlayerUI(!audioEl.paused);

    audioEl.play().then(() => {
      card.classList.add("playing");
      const btnIcon = card.querySelector(".song-play-btn i");
      if (btnIcon) btnIcon.className = "fas fa-pause";
      syncFloatingPlayerUI(true);
      if (showNotif) showFloatingNotification(4500);
    }).catch(() => {
      const titleEl = card.querySelector(".song-title");
      if (titleEl) {
        titleEl.textContent = `Missing "${info.src}"`;
        updateSongMarquees();
      }
      if (fpTitle) fpTitle.textContent = `Missing ${info.src}`;
      if (fpArtist) fpArtist.textContent = "Check file name";
      if (fpCover) fpCover.src = info.cover;
      syncFloatingPlayerUI(false);
      if (showNotif) showFloatingNotification(3500);
    });
  }

  function playRandomSong(avoidCurrent = false) {
    let pool = songCards;
    if (avoidCurrent && songCards.length > 1 && activeCard) {
      pool = songCards.filter((c) => c !== activeCard);
    }
    const picked = pool[Math.floor(Math.random() * pool.length)];
    playSongCard(picked, true);
  }

  songCards.forEach((card) => {
    const btn = card.querySelector(".song-play-btn");
    const seek = card.querySelector(".song-seek");

    btn.addEventListener("click", () => {
      if (activeCard === card && !audioEl.paused) {
        audioEl.pause();
        card.classList.remove("playing");
        btn.querySelector("i").className = "fas fa-play";
        syncFloatingPlayerUI(false);
        return;
      }
      playSongCard(card, true);
    });

    seek.addEventListener("input", () => {
      if (activeCard === card && audioEl.duration) {
        audioEl.currentTime = (Number(seek.value) / 100) * audioEl.duration;
      }
    });
  });

  fpDiscBtn?.addEventListener("click", () => {
    if (!activeCard && songCards.length) {
      activeCard = songCards[0];
      syncFloatingPlayerUI(false);
    }
    showFloatingNotification(5000);
  });

  fpPlayBtn?.addEventListener("click", () => {
    if (!activeCard) return playRandomSong(false);
    if (audioEl.paused) {
      playSongCard(activeCard, true);
    } else {
      audioEl.pause();
      activeCard.classList.remove("playing");
      activeCard.querySelector(".song-play-btn i").className = "fas fa-play";
      syncFloatingPlayerUI(false);
      showFloatingNotification(4000);
    }
  });

  fpShuffleBtn?.addEventListener("click", () => playRandomSong(true));

  fpSeek?.addEventListener("input", () => {
    if (activeCard && audioEl.duration) {
      audioEl.currentTime = (Number(fpSeek.value) / 100) * audioEl.duration;
    }
    showFloatingNotification(5000);
  });

  floatingPlayer?.addEventListener("pointerdown", () => {
    if (floatingPlayer.classList.contains("expanded")) showFloatingNotification(5000);
  });

  audioEl.addEventListener("timeupdate", () => {
    if (!activeCard || !audioEl.duration) return;
    const pct = (audioEl.currentTime / audioEl.duration) * 100;
    const seek = activeCard.querySelector(".song-seek");
    const time = activeCard.querySelector(".song-time");
    if (seek) seek.value = pct;
    if (time) time.textContent = formatTime(audioEl.currentTime);
    if (fpSeek) fpSeek.value = pct;
  });

  audioEl.addEventListener("ended", () => playRandomSong(true));

  window.addEventListener("resize", updateSongMarquees);
  window.MusicPlayer = {
    playRandom: playRandomSong,
    refreshMarquees: updateSongMarquees
  };
  setTimeout(updateSongMarquees, 200);
})();
