// Background music from a URL (config.musicUrl).
// - Nothing is ever played until play() is called, and main.js only calls it from the YES tap.
// - One <audio> element lives for the whole visit, so the song keeps playing while
//   scrolling and never restarts between sections.
// - If the browser blocks playback, the player shows a pulsing play button and the
//   next tap anywhere on the page starts the music.
// - No URL, or a broken URL: the player says so and the website keeps working silently.

export const isRealUrl = (u) =>
  typeof u === "string" && u.trim() !== "" && !/^(PASTE|YOUR|PHOTO_URL)|_HERE$/i.test(u.trim());

export class Music {
  constructor(url, title = "Birthday Song") {
    this.title = title;
    this.url = isRealUrl(url) ? url.trim() : "";
    this.status = this.url ? "ready" : "none"; // none | ready | error
    this.playing = false; // audio is really playing
    this.pending = false; // play() was requested and is starting
    this.blocked = false; // the browser refused to start playback (needs another tap)
    this.userPaused = false; // the listener pressed pause on purpose
    this.muted = false;
    this.listeners = [];
    this.audio = null;

    if (this.url) {
      const a = new Audio();
      a.loop = true;
      a.preload = "auto"; // downloads quietly, does NOT play
      a.addEventListener("error", () => {
        this.status = "error";
        this.playing = this.pending = false;
        this.emit();
      });
      a.addEventListener("playing", () => {
        this.status = "ready";
        this.playing = true;
        this.pending = this.blocked = false;
        this.emit();
      });
      a.addEventListener("pause", () => {
        this.playing = false;
        this.emit();
      });
      a.src = this.url;
      this.audio = a;
    }
  }

  /** What the play/pause button should show. */
  get active() {
    return this.playing || this.pending;
  }

  onChange(fn) {
    this.listeners.push(fn);
  }
  emit() {
    this.listeners.forEach((fn) => fn(this));
  }

  async play() {
    if (!this.audio) return;
    this.userPaused = false;
    if (this.status === "error") {
      // try once more (e.g. the connection came back)
      this.status = "ready";
      this.audio.load();
    }
    this.pending = true;
    this.emit();
    try {
      await this.audio.play();
    } catch (e) {
      this.pending = false;
      this.playing = false;
      if (e && e.name === "NotAllowedError") this.blocked = true; // needs another tap
      else if (!e || e.name !== "AbortError") this.status = "error";
      this.emit();
    }
  }

  pause() {
    this.userPaused = true;
    this.pending = false;
    if (this.audio) this.audio.pause();
    this.emit();
  }

  toggle() {
    return this.active ? this.pause() : this.play();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.audio) this.audio.muted = this.muted;
    this.emit();
  }

  /**
   * If the browser blocked the first start, begin playing on the next tap or click
   * anywhere on the page (except the player's own buttons) unless she paused on purpose.
   */
  retryOnNextTap(ignoreEl) {
    const handler = (e) => {
      if (ignoreEl && ignoreEl.contains(e.target)) return;
      if (this.blocked && !this.playing && !this.pending && !this.userPaused) this.play();
    };
    addEventListener("pointerdown", handler, { passive: true });
  }
}

/** Wire the on-screen player (see index.html) to a Music instance. */
export function bindPlayer(music, root) {
  const play = root.querySelector("#m-play");
  const mute = root.querySelector("#m-mute");
  const title = root.querySelector(".music-title");
  const render = () => {
    const on = music.active;
    root.classList.toggle("is-playing", music.playing);
    root.classList.toggle("needs-tap", music.blocked && !on);
    root.dataset.state = music.status;
    title.textContent =
      music.status === "none"
        ? "Add music link"
        : music.status === "error"
        ? "Music unavailable"
        : music.blocked && !on
        ? "Tap ▶ for music"
        : music.title;
    play.textContent = on ? "❚❚" : "▶";
    play.setAttribute("aria-label", on ? "Pause music" : "Play music");
    play.disabled = music.status === "none";
    mute.textContent = music.muted ? "🔇" : "🔊";
    mute.setAttribute("aria-label", music.muted ? "Unmute" : "Mute");
  };
  play.addEventListener("click", () => music.toggle());
  mute.addEventListener("click", () => music.toggleMute());
  music.onChange(render);
  render();
}
