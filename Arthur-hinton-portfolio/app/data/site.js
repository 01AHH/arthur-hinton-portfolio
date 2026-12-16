/* All the words on the site live here. Edit this file, not the components. */

export const profile = {
  name: "Arthur Hinton",
  email: "arthur.h.hinton@gmail.com",
  linkedin: "https://www.linkedin.com/in/arthur-hinton/",
  github: "https://github.com/01AHH",
  githubUser: "01AHH",
  location: "Melbourne",
  tagline: "Building. Writing. Running.",
  intro: [
    "I'm Arthur. I work in growth, and I like the part of a company where nobody has worked out the answer yet.",
    "Outside the day job I buy and rebuild small businesses with Empty Labs, write about work and ambition, and build small tools for myself in the open.",
    "I do ultra running: 3+ ultra marathons and 5+ marathons so far. I'm now moving onto cycling, tennis and bouldering more. If you want to go for a ride, hit or climb sometime, HMU.",
  ],
  now: "Leading growth at InvestorHub, partnering at Empty Labs, and shipping small Mac tools on GitHub.",
};

/* Newest first. `roles` lets one company hold several positions. */
export const experience = [
  {
    company: "InvestorHub",
    logo: "/logos/investorhub.svg",
    href: "/investorhub",
    roles: [{ title: "Growth Lead", start: "Jun 2026", end: "Present" }],
    summary:
      "Growth for a B2B SaaS platform that lets listed companies talk to their investors directly, across the ASX and LSE.",
  },
  {
    company: "Empty Labs",
    logo: "/logos/empty-labs.png",
    own: true,
    href: "/empty-labs",
    roles: [{ title: "Partner", start: "Dec 2025", end: "Present" }],
    summary:
      "We acquire small businesses and rebuild them around service, and build growth strategies for other companies.",
    links: [
      { label: "The Removalist Melbourne", href: "https://theremovalistmelbourne.com" },
      { label: "A Piece of Cake", href: "https://apieceofcake.au" },
      { label: "Float Media", href: "https://floatmedia.com.au" },
    ],
  },
  {
    company: "Startmate",
    logo: "/logos/startmate.png",
    href: "https://www.startmate.com",
    roles: [{ title: "Coach", start: "Jun 2024", end: "Jul 2026" }],
    summary: "Student Coach for W24 and S25, then Coach for W25.",
  },
  {
    company: "Slice",
    logo: "/logos/slice.png",
    href: "https://slicepay.travel",
    roles: [
      { title: "Growth Specialist", start: "Jun 2025", end: "Jun 2026" },
      { title: "Product & Growth", start: "Aug 2024", end: "Jun 2025" },
      { title: "Growth Graduate", start: "Feb 2024", end: "Aug 2024" },
    ],
    summary:
      "Two and a half years from graduate to growth specialist: B2B partnerships and merchant acquisition, internal tooling for onboarding, and the margin work behind it.",
  },
  {
    company: "Next Chapter",
    roles: [{ title: "Chapter Zero", start: "Sep 2024", end: "May 2026" }],
  },
  {
    company: "ActiveMate",
    own: true,
    roles: [{ title: "Co-Founder", start: "Oct 2022", end: "Dec 2025" }],
    summary:
      "A more personal running experience for runners, and better tools for the coaches behind them. Built the MVP, launched it on the App Store and found its first users.",
  },
  {
    company: "Ascendify",
    own: true,
    roles: [{ title: "Co-Founder", start: "Jul 2023", end: "Dec 2024" }],
    summary: "Helped startups hire and manage offshore teams they could afford.",
  },
  {
    company: "Paylater Travel",
    logo: "/logos/paylater-travel.png",
    href: "https://paylatertravel.com.au",
    roles: [{ title: "Growth Specialist" }],
    summary:
      "Built the referral engine from zero to 200+ referrals a month, alongside the creative, paid and influencer channels feeding it.",
  },
];

/* Essays, newest first. The full text lives in content/writing/<slug>.md and
   each one is a page at /writing/<slug>. */
export const writing = [
  { title: "Does Your Job Have A Broken Incentive Problem?", date: "May 2026", url: "/writing/broken-incentive-problem" },
  { title: "AI Didn't Make You More Productive. It Made You More Scattered.", date: "Apr 2026", url: "/writing/ai-made-you-more-scattered" },
  { title: "2025: The Year To Experiment", date: "Jan 2026", url: "/writing/2025-the-year-to-experiment" },
  { title: "Structures of Team as You Scale", date: "Sep 2025", url: "/writing/structures-of-team-as-you-scale" },
  { title: "The Danger of Drifting and the Power of a North Star", date: "Aug 2025", url: "/writing/north-star" },
  { title: "Career Capital", date: "Jul 2025", url: "/writing/career-capital" },
];

export const podcasts = [
  {
    title: "Building Resilience: From Early Ventures to Startup Success",
    show: "Fail Wisdom Podcast",
    date: "Nov 2024",
    url: "https://open.spotify.com/episode/5anBXS1ul7Hyw4U6jnMaUh",
  },
  {
    title: "Episode one w/ Arthur Hinton",
    show: "ABCD",
    date: "2024",
    url: "https://open.spotify.com/episode/7EQ4zdrQ02mw0wwPPWKnjB",
  },
  {
    title: "#15 - Arthur Hinton ('19)",
    show: "The OSCA Podcast",
    date: "2024",
    url: "https://open.spotify.com/episode/7qW58dsunWY395DqYpTHhQ",
  },
];

/* ------------------------------ Projects ------------------------------ */
/* Repos are pulled live from GitHub. These never show. */
export const hiddenRepos = [
  "images",
  "master-content-bot",
  "To-Do-App---beta",
  "To-Do-Appv2",
  "arthur-hinton-portfolio",
  "nightly-browser",
];

/* Optional hand-written copy per repo. A new repo without an entry here
   still shows, using its GitHub description. */
export const repoNotes = {
  Wisp: {
    icon: "/icons/Wisp.png",
    name: "Wisp",
    blurb:
      "Hold a key, talk, let go, and the words appear wherever your cursor is. Fully on-device, no account, nothing sent anywhere.",
  },
  "meeting-notes": {
    icon: "/icons/meeting-notes.png",
    name: "Meeting Notes",
    blurb:
      "An offline meeting recorder and notepad for macOS, with local transcription, Notion sync and an MCP server.",
  },
  SnapMark: {
    icon: "/icons/SnapMark.png",
    name: "SnapMark",
    blurb:
      "Every screenshot is copied to your clipboard the moment you take it, ready to paste. Takes over ⌘⇧4 and opens a quick markup editor too. Native, no cloud.",
  },
  "SEO-FROG-Opensource": {
    icon: "/icons/SEO-FROG-Opensource.png",
    name: "LocalFrog",
    blurb:
      "A local-first SEO crawler and auditor, my replacement for Screaming Frog. Explains what's wrong in priority order, with the evidence.",
  },
  "live-wallpaper-mac": {
    icon: "/icons/live-wallpaper-mac.png",
    name: "LiveWall",
    blurb:
      "Looping video wallpapers that sit behind your desktop icons, with the option to span one video across every screen.",
  },
  "ai-ladder": {
    icon: "/icons/ai-ladder.svg",
    name: "AI Ladder",
    blurb:
      "Steps from prompting to integrated agent systems, each with a working example. The repo is the content.",
  },
  "minimal-deep-work-to-do-list-tracker": {
    icon: "/icons/minimal-deep-work-to-do-list-tracker.png",
    name: "Deep Work To-Do",
    blurb:
      "One intention, a few targets, an optional timer, nothing else. A single HTML file or a tiny native Mac app.",
  },
  "claude-waiting-menubar": {
    icon: "/icons/claude-waiting-menubar.svg",
    name: "Claude Waiting",
    blurb:
      "A menu-bar count of Claude Code sessions that have finished and are waiting on you, across every project.",
  },
};

/* ------------------------------- Places ------------------------------- */
/* Newest first. Drop images in public/photos/places/ (metadata stripped,
   so no GPS goes public) and list them here. The Places frame and
   its nav link only appear once this has at least one photo.
   e.g. { src: "/photos/kyoto.jpg", place: "Kyoto", note: "Japan, 2025" } */
/* Pins on the Places map. Photos that share a `pin` sit on one marker.
   `lat`/`lng` are rounded to about 10km on purpose: enough for a world map,
   never an exact spot. `thread` says which part of Arthur's life it's from. */
export const pins = {
  victoria: { label: "Victoria", sub: "Home", home: true, lat: -37.8, lng: 145.0 },
  "palm-cove": { label: "Palm Cove", sub: "Queensland" },
  hakuba: { label: "Hakuba", sub: "Japan" },
  nz: { label: "New Zealand", sub: "South Island", lat: -44.7, lng: 169.1 },
  england: { label: "England", sub: "UK", lat: 51.4, lng: -2.4 },
  italy: { label: "Italy", sub: "Europe", lat: 40.55, lng: 14.22 },
  spain: { label: "Seville", sub: "Spain" },
};

export const photos = [
  {
    src: "/photos/places/mount-leura.jpg",
    pin: "victoria",
    lat: -38.2,
    lng: 143.2,
    thread: "Exploring",
    place: "Mount Leura, Victoria",
    note: "Sep 2026",
    alt: "Arthur mid-leap on the edge of Mount Leura, arms out, above the green plains of western Victoria under a grey sky",
  },
  {
    src: "/photos/places/palm-cove.jpg",
    pin: "palm-cove",
    lat: -16.8,
    lng: 145.7,
    thread: "Exploring",
    place: "Palm Cove, Queensland",
    note: "Aug 2026",
    alt: "Arthur in a linen suit on the beach at Palm Cove, under leaning palm trees",
  },
  {
    src: "/photos/places/a-piece-of-cake-launch.jpg",
    pin: "victoria",
    lat: -37.8,
    lng: 145.0,
    thread: "Building things",
    place: "Launching A Piece of Cake",
    note: "Melbourne · Feb 2026",
    alt: "Archer feeding Arthur a bite of cake in a Melbourne laneway on the day they launched A Piece of Cake",
  },
  {
    src: "/photos/places/hakuba.jpg",
    pin: "hakuba",
    lat: 36.7,
    lng: 137.8,
    thread: "Exploring",
    place: "Hakuba, Japan",
    note: "Feb 2026",
    alt: "Arthur and a friend on a chairlift in Hakuba in ski helmets and goggles, with snowy Japanese Alps behind",
  },
  {
    // a short muted loop; no location was saved, so it sits in Hakuba village
    src: "/photos/places/snow-poster.jpg",
    video: "/photos/places/snow.mp4",
    pin: "hakuba",
    lat: 36.7,
    lng: 137.86,
    thread: "Exploring",
    place: "Hakuba, Japan",
    note: "Feb 2025",
    alt: "Snow falling on a deep powder slope and bare winter trees in Hakuba",
  },
  {
    src: "/photos/places/mount-hotham.jpg",
    pin: "victoria",
    lat: -37.0,
    lng: 147.2,
    thread: "Exploring",
    place: "Mount Hotham, Victoria",
    note: "Jul 2025",
    alt: "Sunrise over snowy hills and snow gums at Mount Hotham, seen through a row of long icicles hanging from a roof",
  },
  {
    src: "/photos/places/cape-schanck.jpg",
    pin: "victoria",
    lat: -38.5,
    lng: 144.9,
    thread: "Exploring",
    place: "Cape Schanck, Victoria",
    note: "Mar 2025",
    alt: "Arthur in a cap and shorts on a sandy coastal track through the scrub at Cape Schanck, with the sea behind",
  },
  {
    // a short muted loop; `src` is its still frame
    src: "/photos/places/bath-poster.jpg",
    video: "/photos/places/bath.mp4",
    pin: "england",
    lat: 51.4,
    lng: -2.4,
    thread: "Exploring",
    place: "Parade Gardens, Bath",
    short: "Bath",
    note: "Oct 2025",
    alt: "Autumn leaves covering the lawn of Parade Gardens in Bath, with the Georgian terraces of Grand Parade behind",
  },
  {
    src: "/photos/places/warburton.jpg",
    pin: "victoria",
    lat: -37.74,
    lng: 145.67,
    thread: "Running long distances",
    place: "O'Shannassy Aqueduct Trail, Warburton",
    short: "Warburton", // the label on the globe
    note: "Jun 2024",
    alt: "A watch held up on a misty, mossy trail through tree ferns and mountain ash near Warburton",
  },
  {
    src: "/photos/places/princetown-poster.jpg",
    video: "/photos/places/princetown.mp4",
    pin: "victoria",
    lat: -38.6,
    lng: 143.3,
    thread: "Exploring",
    place: "Princetown, Great Ocean Road",
    note: "Aug 2024",
    alt: "Friends standing in a green paddock under big trees at sunset near Princetown, on the Great Ocean Road",
  },
  {
    src: "/photos/places/capri.jpg",
    pin: "italy",
    lat: 40.55,
    lng: 14.22,
    thread: "Exploring",
    place: "Monte Solaro, Capri",
    note: "Sep 2022",
    alt: "An old stone path climbing through scrub and pines near the top of Monte Solaro on Capri, under low cloud",
  },
  {
    src: "/photos/places/seville.jpg",
    pin: "spain",
    lat: 37.38,
    lng: -5.99,
    thread: "Exploring",
    place: "Plaza de España, Seville",
    short: "Seville",
    note: "Spain",
    alt: "The north tower of Plaza de España in Seville reflected in still water, between rows of plane trees under a pink sky",
  },
  {
    src: "/photos/places/florence.jpg",
    pin: "italy",
    lat: 43.77,
    lng: 11.25,
    thread: "Exploring",
    place: "Florence, Italy",
    note: "Italy",
    alt: "A narrow road curving between old stone walls under olive trees and cypresses in the hills of Florence",
  },
  {
    src: "/photos/places/rome-port.jpg",
    pin: "italy",
    lat: 42.09,
    lng: 11.79,
    thread: "Exploring",
    place: "Port of Rome, Civitavecchia",
    short: "Rome port",
    note: "Italy",
    alt: "A lone cargo ship on a grey sea in heavy rain off the Port of Rome at Civitavecchia",
  },
  {
    src: "/photos/places/east-devon.jpg",
    pin: "england",
    lat: 50.8,
    lng: -3.29,
    thread: "Exploring",
    place: "East Devon, England",
    note: "Sep 2022",
    alt: "Arthur's camera on a wooden fence, framing two oak trees in a misty field in East Devon at dawn",
  },
  {
    src: "/photos/places/milford-sound.jpg",
    pin: "nz",
    lat: -44.67,
    lng: 167.92,
    thread: "Exploring",
    place: "Milford Sound, New Zealand",
    note: "Jul 2023",
    alt: "A gravel path across the tidal flats at Milford Sound, with Mitre Peak and the fiord's mountains under low cloud",
  },
  {
    src: "/photos/places/lake-pukaki.jpg",
    pin: "nz",
    lat: -44.18,
    lng: 170.15,
    thread: "Exploring",
    place: "Lake Pukaki, New Zealand",
    note: "Jul 2023",
    alt: "First light over Lake Pukaki, with snow on Aoraki / Mount Cook and the Southern Alps at the far end of the lake",
  },
  {
    src: "/photos/places/wanaka.jpg",
    pin: "nz",
    lat: -44.7,
    lng: 169.1,
    thread: "Exploring",
    place: "Lake Wānaka, New Zealand",
    note: "Jul 2023",
    alt: "The lone willow tree standing in Lake Wānaka at sunrise, under a pink and orange sky",
  },
  {
    src: "/photos/places/black-spur.jpg",
    pin: "victoria",
    lat: -37.6,
    lng: 145.6,
    thread: "Exploring",
    place: "Black Spur Drive, Victoria",
    note: "Apr 2023 · on my drone",
    alt: "Drone shot looking straight down on a white car on a dirt track through the mountain ash forest and tree ferns of the Black Spur, Victoria",
  },
];

/* One real photo per frame, standing in the middle like the drawings in the
   M.M. reference. Leave a frame out and it becomes a two-column layout. */
export const framePhotos = {
  home: { src: "/photos/arthur.jpg", alt: "Arthur standing in a Melbourne laneway", caption: "Melbourne" },
  // work: { src: "/photos/....jpg", alt: "", caption: "" },
  // projects: { ... },
  // writing: { ... },
  // info: { ... },
};
