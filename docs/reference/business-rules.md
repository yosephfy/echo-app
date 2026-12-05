# Business rules

Echo requires an account for everything except the legal pages. Public profile and post responses never contain an email or a password hash. Constants named here live in `backend/src/common/rules.ts` and are repeated in `mobile/src/lib/rules.ts`; a test fails if the two differ.

## Accounts and sign-in

- **Sign-up** takes an email and a password, then a 6-digit code sent to the email. The account is created only when the code is confirmed. A code lasts 10 minutes, a new one can be asked for after 60 seconds, a code is burned after 5 wrong tries, and one address may receive at most 5 codes an hour. An email that already has an account is told so on sign-up.
- **Password rule** (sign-up, reset and change): at least 10 characters, any characters including spaces and symbols, no composition requirements, refused when it is in the bundled common-password list or equals the account's email.
- **Email** is the sign-in identity and can never be changed after registration.
- **Password reset** starts from Sign in: email, the same 6-digit code, then a new password. The response never says whether an email has an account. A reset or a password change ends every session issued before it; the device that changed the password stays signed in.
- **Handle.** Every account gets a generated handle such as `BraveOtter42` at registration. A person can roll new generated handles and confirms one; a confirmed roll changes the handle everywhere, including past posts. A handle can never be typed.
- **Avatar.** Every account has one avatar id from a fixed list (`a01` to `a12`), chosen at random at registration and changeable from the list. People cannot upload their own picture.
- **Bio** is up to 300 characters.
- **Account deletion** needs the current password and removes the account, everything it owns and its objects in the bucket.

## Posts

- **One post per rolling 24 hours.** The latest post starts the wait even if it is later deleted. The server checks this while locking the author's row in PostgreSQL. The wait is reported with the time the next post opens.
- **Content.** A post has up to 2,000 characters of text, exactly one mood word, an optional intent, up to 10 photos and up to 5 hashtags typed in the text. Text is required unless there is at least one photo.
- **Mood word.** One word of letters only (any language), 2 to 20 characters, stored and matched in lowercase. There is no fixed list.
- **Intent** is optional: just sharing, looking for advice, or need to vent. It never filters or ranks anything.
- **Photos.** Each photo is uploaded first, then re-encoded by the server with its metadata removed, into a feed size and a thumbnail, and attached to the post in order. Unattached uploads expire after an hour and are removed.
- **No editing.** A post or a reply can never be edited, only deleted by its owner. Deleting a post clears its text, removes its photos, replies, reactions, saves and hashtags, and leaves the 24-hour wait in force.
- **Publishing is immediate.** There is no automated moderation, review queue or photo check.
- **Reports.** Anyone can report a post that is not their own, once, with an optional reason up to 500 characters. A report is stored and changes nothing about the post. No report list or resolution action exists.

## Reactions

- Each post shows **Like, Dislike and Cap** counts to everyone. A person has at most one of Like or Dislike per post, and may also Cap it. Sending the same reaction again clears it.
- Dislikes and Caps never remove or hide a post.
- Replies have a Like only.

## Replies

- Up to 1,000 characters, listed oldest first, deletable by their owner.
- On a post with the intent "looking for advice", the post's author can mark another person's reply **helpful** and unmark it.

## Reading

- The **feed** lists published posts newest first. **Popular** (a placeholder rule until the real one is chosen) lists posts from the last 48 hours ordered by replies times 3, plus saves times 2, plus Likes, ties newest first.
- **Search** finds mood words, hashtags, people by handle and posts by their text. Mood-word and hashtag pages list their posts newest first.
- A public **author profile** shows handle, avatar, the month joined, the bio and the mood words the person uses most, with no counts.
- **Saved** posts are private to their owner.
- **Offline**, the app keeps showing what it loaded since it was opened and says so; posting, replying, messaging, searching and profile changes wait for a connection. A draft post stays on the device.

## Mute and block

- **Mute** hides a person's posts and replies from you. Nothing else changes and they can still message you.
- **Block** hides both people's posts and replies from each other, refuses messages both ways and removes the chat from both lists. The blocked person can't open the blocker's profile; the blocker still sees the blocked person's name card (no posts or mood words) with Unblock. Unblocking restores the chat.
- Neither action tells the other person. Both are listed and undone from Settings.

## Activity

- A list of replies to your posts, your replies marked helpful, and Likes grouped per post or reply ("12 people liked your post"), newest first, with a count of new items and a seen marker. Dislikes and Caps never appear, and muted or blocked people's actions are left out.

## Chat and media

- Chat is one to one, one conversation per pair. Only participants may list messages, join the socket room or read the media. A message has up to 2,000 characters and an optional photo that must belong to its sender and conversation.
- A repeated client message token returns the original message only for the same sender and conversation.
- Photos are private to a bucket; upload grants are bound to the declared size and expire in minutes. Chat photos stream through the backend after a membership check.

## Reminders and settings

- One reminder is scheduled on the device 24 hours after a post, when the next post opens, subject to notification permission and the device setting. There are no remote push notifications; chat and activity updates arrive only while the app is connected.
- The appearance setting chooses system, light or dark.

## Legal pages

- The Terms and the Privacy Policy are public web pages served by the backend at `/legal/terms` and `/legal/privacy`.
