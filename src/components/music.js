// Background music from a URL (config.musicUrl).
// One <audio> element lives for the whole visit, so the song keeps playing while
// scrolling and never restarts between sections.
// No URL, or a broken URL: the player says so and the website keeps working silently.

export const isRealUrl = (u) =>
  typeof u === "string" && u.trim() !== "" && !/^(PASTE|YOUR|PHOTO_URL)|_HERE$/i.test(u.trim());

export class Music {
  constructor(url, title = "Birthday Song") {
    this.title = title;
    this.url = isRealUrl(url) ? url.trim() : "";
    this.status = this.url ? "ready" : "none"; // none | ready | error
    this.playing = false;
    this.muted = false;
    this.listeners = [];
    this.audio = null;

    if (this.url) {
      const a = new Audio();
      a.loop = true;
      a.preload = "auto";
      a.addEventListener("error", () => {
        this.status = "error";
        this.playing = false;
        this.emit();
      });
      a.addEventListener("playing", () => {
        this.status = "ready";
        this.playing = true;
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

  onChange(fn) {
    this.listeners.push(fn);
  }
  emit() {
    this.listeners.forEach((fn) => fn(this));
  }

  async play() {
    if (!this.audio) return;
    if (this.status === "error") {
      // try once more (e.g. connection came back)
      this.status = "ready";
      this.audio.load();
    }
    try {
      await this.audio.play();
    } catch (e) {
      // NotAllowedError = browser wants another tap; anything else = bad file
      if (!e || e.name !== "NotAllowedError") this.status = "error";
      this.playing = false;
      this.emit();
    }
  }

  pause() {
    if (this.audio) this.audio.pause();
  }

  toggle() {
    return this.playing ? this.pause() : this.play();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.audio) this.audio.muted = this.muted;
    this.emit();
  }
}

/** Wire the on-screen player (see index.html) to a Music instance. */
export function bindPlayer(music, root) {
  const play = root.querySelector("#m-play");
  const mute = root.querySelector("#m-mute");
  const title = root.querySelector(".music-title");
  const render = () => {
    root.classList.toggle("is-playing", music.playing);
    root.dataset.state = music.status;
    title.textContent =
      music.status === "none" ? "Add music link" : music.status === "error" ? "Music unavailable" : music.title;
    play.textContent = music.playing ? "❚❚" : "▶";
    play.setAttribute("aria-label", music.playing ? "Pause music" : "Play music");
    play.disabled = music.status === "none";
    mute.textContent = music.muted ? "🔇" : "🔊";
    mute.setAttribute("aria-label", music.muted ? "Unmute" : "Mute");
  };
  play.addEventListener("click", () => music.toggle());
  mute.addEventListener("click", () => music.toggleMute());
  music.onChange(render);
  render();
}
