// ====================================================================
//  EDIT ME  -  everything personal lives in this ONE file.
//  Change the text / links below, save, and refresh the page.
// ====================================================================

const config = {
  // ------------------------------------------------------------------
  // 1) HER NAME   (used in the heading: "Happy Birthday, <name>!")
  // ------------------------------------------------------------------
  name: "Sami",

  // ------------------------------------------------------------------
  // 2) MUSIC  -  paste your direct MP3 link between the quotes.
  //    It must be a DIRECT link to the audio file (usually ends in .mp3).
  //    It starts automatically when she taps YES.
  //    Leave it as it is to run without music.
  // ------------------------------------------------------------------
  musicUrl: "https://archive.org/download/ik_kudi_song_hai/WhatsApp%20Audio%202026-12-30%20at%203.01.02%20AM.mpeg",
  musicTitle: "song name bula gaya me", // name shown on the little player

  // ------------------------------------------------------------------
  // 3) PHOTOS  -  paste direct image links (they usually end in .jpg / .png).
  //    Add or remove lines to show more or fewer photos.
  //    A link that is missing or broken shows a pretty placeholder instead.
  // ------------------------------------------------------------------
  photos: ["PHOTO_URL_1", "PHOTO_URL_2", "PHOTO_URL_3", "PHOTO_URL_4"],
  // Small handwritten caption under each photo (same order as the photos)
  photoCaptions: ["that one day ✨", "my favourite smile", "us, always", "pure happiness"],

  // ------------------------------------------------------------------
  // 4) MESSAGES & OTHER TEXT
  // ------------------------------------------------------------------
  blossomText: "Touch the blossom",

  hey: {
    heading: "HEY!!",
    sub: "I made something for you",
    question: "Do you wanna see?",
    yes: "YES",
    no: "NO",
    rejectHeading: "HOW DARE YOU",
    back: "Go back",
  },

  pov: "POV: It's Her Birthday 💖🥳",
  treeCaption: "making sure she feels special",

  message: {
    // {name} is replaced with the name above
    title: "Happy Birthday, {name}! 💗",
    paragraphs: [
      "Today is all about you, the girl who makes ordinary days feel like little celebrations.",
      "Thank you for your laughter, your kindness, and for being exactly who you are. The world is softer and brighter with you in it.",
      "I hope this year brings you everything you wish for, and I hope I get to be there for every bit of it.",
    ],
    signature: "Always yours 💌",
  },

  // The 3D lily bouquet (between the message and the photos)
  bouquet: {
    title: "A bouquet, just for you 💐",
    subtitle: "pink and blue lilies, picked out for your day",
    hint: "drag to turn the flowers · tap to call the butterflies",
    loading: "arranging your flowers…",
  },

  gallery: {
    title: "Little pieces of us",
    subtitle: "memories I keep close",
  },

  cake: {
    title: "Make a wish",
    hint: "close your eyes, think of something wonderful…",
    button: "Blow out the candles 🕯️",
    done: "Wish made. I hope every single one comes true ✨",
  },

  wishCard: {
    title: "One more thing…",
    hint: "tap the card to open it",
    heading: "To my favourite person",
    message: [
      "You deserve a life full of flowers, laughter and people who adore you.",
      "Happy birthday. I love you more than this little website can say. 💖",
    ],
  },

  final: {
    message: "May your day be as beautiful as your smile. 💖",
    sub: "Happy Birthday!",
    backToTop: "Back to top",
  },
};

export default config;
