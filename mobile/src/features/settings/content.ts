/** The text of the in-app Help and About screens. Blocks are headings, paragraphs and bullet lists. */
export type Block = { h: string } | { p: string } | { ul: string[] };

export const HELP: Block[] = [
  { h: "How Echo works" },
  { p: "You can post once every 24 hours, so every post counts. You write a few words, give them one mood word, and add photos if you like. Others read, reply, and react." },
  { h: "Your mood word" },
  { p: "Every post has one mood: a single word you type yourself, like restless or hopeful. Tap a mood on any post to read others who felt the same." },
  { h: "Like, Dislike and Cap" },
  { p: "Like and Dislike show how a post landed. Cap says a reader thinks the post is not true. Everyone can see all three counts." },
  { h: "Your handle and avatar" },
  { p: "Echo picks a handle and an avatar for you. You can roll a new handle or choose another avatar from You, but you cannot type your own handle or upload a picture." },
  { h: "Reports" },
  { p: "A report is stored. It does not hide or remove a post, and we cannot say when it will be looked at." },
  { h: "The reminder" },
  { p: "If you allow notifications, this device reminds you once, when your next post opens. You can turn it off in Settings." },
  { h: "Your sign-in email and password" },
  { p: "Your sign-in email can't be changed. You can change your password in Settings. If you forget it, choose Forgot password? on the sign-in screen and we will email you a code." },
];

export const ABOUT: Block[] = [
  { h: "Echo" },
  { p: "Echo is a place to put down what is on your mind, one post a day, under a handle that is not your name, and to read what other people put down." },
  { h: "What we believe" },
  { p: "People should be able to speak honestly without fear of judgment, whether they are celebrating something or carrying something heavy." },
  { h: "Privacy" },
  { ul: [
    "Posts show your handle and avatar, and nothing that identifies you.",
    "Your email is used to sign in and is never shown.",
    "You can delete your account in Settings and everything goes with it.",
  ] },
  { h: "Reports" },
  { p: "Posts appear straight away. Reports are stored, and there is no automatic review or removal today." },
];
