/** The text of the in-app Help and About screens. Blocks are headings, paragraphs and bullet lists. */
export type Block = { h: string } | { p: string } | { ul: string[] };

export const HELP: Block[] = [
  { h: "How Echo works" },
  { p: "You can post once every 24 hours, so every post counts. You write a few words, give them one mood word, and publish. Other people read what you wrote and answer in their own words." },
  { h: "The mood word" },
  { p: "Every post has one mood, a single word you choose yourself, like restless or hopeful. Letters only, no spaces. It helps others find posts that feel the same." },
  { h: "Why I'm posting" },
  { p: "You can say whether you are just sharing, looking for advice, or need to vent. It is optional. On a post that asks for advice, its author can mark the replies that helped." },
  { h: "Like, Dislike and Cap" },
  { p: "Everyone can see how many Likes, Dislikes and Caps a post has. Cap means a reader thinks the post isn't true. None of them can remove a post." },
  { h: "Your handle and avatar" },
  { p: "Posts show a handle and an avatar, never your name or email. You can't type a handle, but you can roll new ones as often as you like. Choose an avatar from the list on your profile." },
  { h: "Posts and replies can't be edited" },
  { p: "Once published, a post or a reply can only be deleted. Deleting a post does not shorten the 24-hour wait." },
  { h: "Reports" },
  { p: "You can report any post that is not yours. A report is stored. It doesn't remove the post right away, and we can't say when it will be looked at." },
  { h: "Muting and blocking" },
  { p: "Mute hides a person's posts and replies from you. Block hides you from each other and ends messaging. Neither tells the other person. Undo either one in Settings, under Muted and blocked." },
  { h: "Your reminder" },
  { p: "If you turn it on, your phone reminds you once, when your next post opens. It is scheduled on your phone; nothing is sent from a server." },
  { h: "Your sign-in" },
  { ul: [
    "Your sign-in email can't be changed.",
    "You can change your password in Settings.",
    "If you forget it, choose Forgot password? on the sign-in screen and we will email you a code.",
  ] },
];

export const ABOUT: Block[] = [
  { h: "Echo" },
  { p: "Echo is a place to put one thought down a day, under a handle that is not your name, and to read what other people put down." },
  { h: "Why Echo" },
  { p: "Everyone has things they want to say out loud and nowhere calm to say them. Echo is slow on purpose: one post a day, no follower counts, and answers in people's own words." },
  { h: "Privacy" },
  { ul: [
    "Posts show your handle and avatar.",
    "Your email is used for sign-in and is never shown.",
    "Deleting your account removes your profile, posts, replies, saved posts, messages and photos.",
  ] },
];
