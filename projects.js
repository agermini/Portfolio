/*
  Your projects. One block = one slot on the page, in this order.

  To fill a slot, save your video under the name in "video" (in the videos folder).
  The slot finds it by itself. MP4 (H.264) plays everywhere.
  A full web address to an .mp4 works too.

  Add or delete blocks to change how many slots there are.
  "poster" is optional: an image to show before the video plays.

  "downloads" is optional: leave it out and no links show. For each link, give
  the words to show and the file's address (a file in this site, or a full web address):
    downloads: [{ label: "Download for Windows", file: "Project Downloads/My-Game.zip" }]
*/
window.PROJECTS = [
  {
    title: "Sonic Unity Project",
    text: "This is a prototype for a 3D sonic game made in unity. Try it for yourself!",
    video: "videos/project-1.mp4",
    poster: "",
    downloads: [
      { label: "Download for Windows", file: "Project Downloads/Sonic-Movement-Windows-x64.zip" },
      { label: "Download for Mac", file: "Project Downloads/Sonic-Movement-macOS-Universal.zip" },
    ],
  },
  {
    title: "Grade Tracker",
    text: "A grade tracker app, coming soon to the App Store for iPhone, iPad, and Mac as a paid app, and to Windows and the web for free.",
    image: "images/project-2.png",
  }
];
