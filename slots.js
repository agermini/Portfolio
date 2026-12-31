/* Builds one slot per entry in projects.js: its video, or its image if there is no video. */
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

    // Shown until a video or image is found at the project's address.
    const empty = el("div", "empty");
    empty.append(el("strong", "", `Project slot ${i + 1}`), el("span", "", `Save a file as ${[p.video, p.image].filter(Boolean).join(" or ")}`));
    frame.append(empty);

    // Fits the slot to the picture's shape and puts it in place of the empty box.
    const fill = (w, h, ...nodes) => {
      frame.style.aspectRatio = `${w} / ${h}`;
      slot.style.setProperty("--ratio", w / h);
      slot.classList.toggle("tall", h > w);
      empty.replaceWith(...nodes);
    };
    const showImage = () => {
      if (!p.image) return;
      const image = el("img");
      image.alt = p.imageAlt || p.title;
      image.addEventListener("load", () => fill(image.naturalWidth, image.naturalHeight, image), { once: true });
      image.src = p.image;
    };

    const video = el("video");
    video.playsInline = true;
    video.preload = "metadata";
    if (p.poster) video.poster = p.poster;
    const play = el("button", "play", "Play");
    play.type = "button";
    play.setAttribute("aria-label", `Play ${p.title}`);

    video.addEventListener("loadedmetadata", () => {
      if (video.videoWidth) fill(video.videoWidth, video.videoHeight, video, play);
    }, { once: true });
    // No video at that address: use the image instead.
    video.addEventListener("error", () => { if (!video.isConnected) showImage(); }, { once: true });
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
    else showImage();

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

    // CSS leaves a wrapped paragraph at its full width, so shrink its black box to the longest line.
    const fit = () => {
      text.style.width = "";
      const range = document.createRange();
      range.selectNodeContents(text);
      const style = getComputedStyle(text);
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      text.style.width = `${Math.ceil(range.getBoundingClientRect().width + padding) + 1}px`;
    };
    new ResizeObserver(fit).observe(slot);
    document.fonts.ready.then(fit);
  });
}
