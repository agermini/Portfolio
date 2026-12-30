/* Builds one video slot per entry in projects.js. */
{
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const videos = [];

  PROJECTS.forEach((p, i) => {
    const slot = el("article", "slot");
    const frame = el("div", "frame");

    // Shown until a video is found at the project's address.
    const empty = el("div", "empty");
    empty.append(el("strong", "", `Video slot ${i + 1}`), el("span", "", `Save a video as ${p.video}`));
    frame.append(empty);

    const video = el("video");
    video.playsInline = true;
    video.preload = "metadata";
    if (p.poster) video.poster = p.poster;
    const play = el("button", "play", "Play");
    play.type = "button";
    play.setAttribute("aria-label", `Play ${p.title}`);

    video.addEventListener("loadedmetadata", () => {
      if (!video.videoWidth) return;
      frame.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`;
      slot.style.setProperty("--ratio", video.videoWidth / video.videoHeight);
      slot.classList.toggle("tall", video.videoHeight > video.videoWidth);
      empty.replaceWith(video, play);
    }, { once: true });
    play.addEventListener("click", () => {
      video.controls = true;
      play.hidden = true;
      if (video.currentTime < 0.2) video.currentTime = 0;
      video.play();
      video.focus();
    });
    // One at a time.
    video.addEventListener("play", () => videos.forEach((v) => v !== video && v.pause()));
    videos.push(video);
    // "#t=0.1" makes phones show the first frame instead of an empty box.
    if (p.video) video.src = p.video + (p.poster ? "" : "#t=0.1");

    const title = el("h3", "", p.title), year = el("span", "year", p.year), text = el("p", "", p.text);
    for (const n of [title, year, text]) n.dataset.clear = "";
    const caption = el("div", "caption");
    caption.append(title, year, text);
    if (p.downloads?.length) {
      const downloads = el("div", "downloads");
      for (const d of p.downloads) {
        const link = el("a", "", d.label);
        link.href = d.file;
        link.download = "";
        link.dataset.clear = "";
        downloads.append(link);
      }
      caption.append(downloads);
    }
    slot.append(frame, caption);
    document.getElementById("slots").append(slot);
  });
}
