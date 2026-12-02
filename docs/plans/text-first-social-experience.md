# Text-first social experience

Status: Draft

## Goal

Make Echo the best place to read, write, and answer personal posts. Words lead. A post can carry up to 10 photos when words are not enough, and the discussion under it is built to be useful to the person who wrote it. The once-per-24-hours posting model stays. Streaks are removed.

## Principles

1. **Words first, photos in support.** The text is always the first thing on a card and in detail. Photos never push the text below the fold, and a post with no photo looks complete.
2. **Reading and helping outweigh posting.** No badges, rewards, counters, or copy that pressures anyone to post or return daily.
3. **One post a day is precious.** Writing is calm and forgiving: nothing is lost, nothing is rushed, and the cooldown never feels like a punishment.
4. **Honest controls.** A control appears in the running app only when the backend enforces it. Reports, reminders, and password copy describe what the system actually does.

## New in this overhaul

A recap of what is new compared with the app today. Each item is detailed in the sections below.

- **Identity:** handles are generated and only rolled, never typed; every account has a random avatar from a provided list and can change it, but never upload one; you edit your avatar, handle and bio in place on You.
- **Sign-up:** a 10-character password rule shared with password change, a Show button and a length bar, and a 6-digit emailed code before the account is created. The sign-in email can't be changed afterward.
- **Writing:** exactly one mood word you type; an optional "Why I'm posting"; up to 10 photos in a numbered horizontal strip; posts can never be edited, only deleted, after a confirmation.
- **Reading:** one post card everywhere, with Like, Dislike and Cap counts everyone can see; hashtags as plain text; mood-word pages; a gallery with a position count; Helpful marks on advice posts.
- **Profiles:** a public profile shows the person's bio and the mood words they use, and no counts; your own profile shows when your next post opens.
- **Settings:** one list with the reminder and appearance controls inline, Help written as a guide, and account deletion in three steps.
- **Removed:** streaks, profile photo upload, photo descriptions, a cover photo, the ten preset moods, the reply preview on cards, and typing a handle.

## How to read this plan

Every rule carries one of four statuses, so this file can be turned into business rules and an app description without guessing.

| Status | Meaning |
| --- | --- |
| **Decided** | The owner said so in conversation. |
| **On an approved board** | Drawn on a board the owner approved, but not discussed separately. Treat as agreed unless the owner objects. |
| **Proposed** | A recommendation that nobody has confirmed. It needs an owner answer before it becomes a rule. |
| **Open** | Not decided. |

## Boards

Thirty boards are **Approved** and owe code. None are waiting in the Sandbox. Each board has light and dark themes, and each state that does not apply is marked n/a. The boards live in the boards artifact and in `ui-boards/status.json`.

**Approved**

| Board | States drawn |
| --- | --- |
| Auth.Welcome | Default, opening the app; the rest n/a |
| Auth.VerifyEmail | Waiting for the code, typing the code, checking the code, wrong code, code expired, new code sent, couldn't send the code, offline, verified; empty and permission n/a |
| Onboarding.Profile | Default, rolling a handle, rolled a new one, choosing an avatar, avatar changed, couldn't roll, avatar didn't save, offline |
| Write.Composer | Empty, typing a mood with intent chosen, mood error, six photos with one being moved, photo upload failed, offline, confirm publish, cooldown, photo access denied; Loading n/a |
| Explore.Search | Default, results, no results, loading, error, offline, hashtag page, mood-word page; permission n/a |
| Messages.List | Loading, empty, conversations with unread counts, search results, no search results, error, offline; permission n/a |
| Messages.NewChat | Default, results, no results, searching, opening the chat, error, offline; permission n/a |
| You.Profile | Loading, your posts, no posts yet, editing your bio, choosing an avatar, rolling a handle, handle changed, couldn't save, error, offline; permission n/a |
| You.Saved | Loading, nothing saved, saved posts, removed from saved with Undo, error, offline; permission n/a |
| Settings.Password | Default, filled in, field errors, password too common, wrong current password, saving, changed, couldn't change it |
| Settings.DeleteAccount | Default, password entered, final confirm, deleting, wrong password, couldn't delete, offline |
| Settings.About | Default (scrolls) |
| Settings.Help | Default (scrolls). |
| Safety.Block | Menu on a profile, confirm mute, confirm block, blocking, muted, blocked profile, couldn't block, offline; permission n/a. |
| Auth.SignIn | Default, filled in, email not valid, wrong email or password, signing in, offline |
| Auth.SignUp | The button says Continue. Default, filled in, field errors, password too common, email already used, sending the code, offline |
| Read.Feed | Loading, empty, Recent, Popular (ranking rule to come), error, offline; permission n/a |
| Messages.Thread | Loading, no messages yet, conversation, sending a message, message not sent, sending a photo, photo not sent, offline, photo access denied, conversation menu, couldn't load messages |
| Profile.Author | Loading, posts, no posts yet, error, offline, profile unavailable; permission n/a |
| Settings.Home | Default, reminder off, notifications blocked, dark chosen, sign out confirm, signing out, sign out failed; the rest n/a |
| Activity.List | Loading, new and earlier, all caught up, nothing yet, a post was deleted, error, offline; permission n/a |
| Settings.Blocked | Loading, list, no one yet, confirm unblock, unblocking, unmuted, couldn't undo, offline, couldn't load; permission n/a |
| Auth.ForgotPassword | Email, sending, enter the code, wrong code, code expired, new password, too common, saving, password changed, couldn't send, offline; permission n/a |
| Nav.WriteButton | Open (the plain plus), just posted (2%), halfway (50%), almost (96%), opening (ring completes), tapped while locked, time unknown; error and permission n/a |

The **Foundations** page (palette, type and shared components) is still labeled a proposed refresh, and all the boards use it. The owner has not approved it separately.

Every screen this plan covers is now drawn. Screens that scroll are drawn as the first screenful and fade the next card out; the runbook asks for full-length drawings with a Fold line.

## Decisions

| Decision | Rule | Status |
| --- | --- | --- |
| Photos per post | Up to 10 per post; photos are optional and text is required unless there is at least one photo. | Decided |
| Reactions | Like, Dislike and Cap, each with a **public** count, shown as an icon and count with no pill and no text label. Like and Dislike are the positive and negative reaction. Cap means a reader says the post is fabricated or untrue. | Decided |
| What reactions do | Dislike and Cap never remove a post. Reports remain the only removal path. | Proposed |
| Reaction names | Plain Like, Dislike and Cap. The earlier names "Felt this", "Resonate" and "Fade" were dropped. | Decided |
| Mood | Every post has exactly one mood: a single word the writer types, with no spaces. Publish stays off until it is valid. A space cannot be typed; pasted text with a space shows an error and is never trimmed for the writer. | Decided |
| Mood word rules | Letters only (any language), 2 to 20 characters, stored and shown in lowercase so "Tired" and "tired" are one mood. The server enforces the same rules. | Proposed |
| Mood display | The mood word shows on every post card as a lean grey chip, with no color and no dot. | On an approved board |
| Intent | Optional, labeled "Why I'm posting", with three first-person options (Just sharing, Looking for advice, Need to vent). Nothing is selected by default. The pick shows on the card as a small filled label and sets the reply prompt. It is never a filter or a ranking signal. | Decided (options and presentation); the none-by-default start is on an approved board |
| Hashtags | Typed inside the text and shown as plain text in the caption at the caption's size, set apart by sans-serif face, semibold weight and teal color. Never chips. Up to five are stored, as the server already allows. | Decided |
| Reply preview on cards | None. Cards end at the action row. | Decided |
| Photo descriptions | None. Writers cannot add alt text. | Decided |
| Cover photo | None. Photos are numbered 1, 2, 3 and so on, and the number is the order readers see. | Decided |
| Avatars | Every account has an avatar from a provided list. New accounts get one at random. Users cannot upload their own picture. Photos in posts and chat are unchanged. For now the list is a set of SVG or PNG files kept in the app's folders; a provider will supply the final set later. | Decided |
| Handles | **A handle can never be typed or edited. It can only be rolled.** Every account is given a generated handle at registration. A person can roll a new generated handle as many times as they like, see how their posts will look, and nothing changes until they confirm. There is no handle text field anywhere, and no rule about what a person may type. | Decided |
| What rolling does | Rolling changes the handle everywhere it shows, including on past posts and in conversations, and nothing shows the old one. | On an approved board |
| Passwords | One rule for creating and changing a password: at least 10 characters, any characters (spaces and symbols included), no uppercase, lowercase, number or symbol requirements, and refused if it is one of the most common passwords or the same as the account's email. A length bar and a Show button replace a rule checklist and a confirm field. Existing passwords keep working until they are changed. | Decided (the owner asked me to set the rule for the overhaul) |
| Email | **A person's sign-in email can't be changed after registration.** No option, row, screen or link anywhere offers it. Settings shows the address as plain text with "Your email can't be changed." | Decided |
| Email verification | After email and password, the person enters a 6-digit code sent to the email. The step is decided. Proposed with it: the account is created only when the code is confirmed, so a mistyped email never becomes an account; Wrong email? Go back returns to the sign-up screen to correct it; the code is checked as soon as the sixth digit is entered; a code lasts 10 minutes; a new one can be requested after 60 seconds. | Decided (the step); the rest on an approved board |
| Settings structure | Settings is built around what a person wants to do: sign-in (a Password row and a note that the email can't be changed), two controls inline (a reminder switch and a System, Light, Dark choice), Help, About, Sign out, and Delete account. No Account hub, no Edit profile, no Notifications screen, no Display screen. | On an approved board |
| Profile editing | Avatar, handle roll and bio are edited in place on You, not on a separate Edit profile screen. A quiet line shows when the next post opens, or "You can post now". | On an approved board |
| Author profile | Avatar, handle, join month, the person's bio line, the mood words they use most, and their posts. No post count. A Message button starts a chat. | On an approved board |
| Account deletion | Three steps: a plain list of what is removed, the current password, a final confirm. | On an approved board |
| Posts and replies are never edited | **A post or a reply cannot be edited, by anyone, ever.** The only change an owner can make is deleting it, after a confirmation. What was published is what readers answered, so a post cannot be changed under the people who replied to it. There is no "Edited" mark anywhere. | Decided |
| Deleting a post | The owner can delete a post after a confirmation. It disappears for everyone, its text is redacted and its photos removed, its replies go with it, and the 24-hour wait stays in force. | On an approved board (the wait rule is in the business rules) |
| Deleting a reply | Only a reply's owner sees a trash button next to their "You" tag. Deleting asks first and removes the reply for everyone. | On an approved board |
| Activity | A list of what happened to you, opened from a bell at the top right of Read that shows a count of new items. Only three things appear: a reply to your post, your reply marked helpful, and a group of Likes ("12 people liked your post"). Dislikes and Caps never create an item. Items are newest first, split into New and Earlier, and marked seen when the screen opens. | On an approved board |
| Muting and blocking | Mute hides a person's posts and replies from you and changes nothing else. Block hides both sides' posts and replies from each other, ends messaging both ways and removes the chat from your list. Neither tells the other person. Both ask first. They are undone from Settings, "Muted and blocked". | On an approved board |
| Forgot password | From a link on Sign in: email, the same 6-digit code as sign-up, a new password under the same rule, then Sign in. The wording never says whether an email has an account. A new password signs the account out everywhere else. | On an approved board |
| Terms and Privacy | One quiet line on Sign up ("By continuing you agree to the Terms and the Privacy Policy") and two rows in Settings. Both open web pages in the browser (not in-app screens); the owner decided this, so the Settings.Legal board was retired. The pages are served by the backend and written by Claude, not legal advice. | Decided
| Cooldown reminder | One device reminder, at 24 hours after a post, when the next post opens, subject to notification permission and the device setting. The 21-hour reminder is dropped. | Decided |
| Popular feed | **Stays.** The Popular feed and its Recent and Popular switch remain on Read.Feed. How Popular ranks posts is not defined in this plan, because it will be settled later in the overhaul. The earlier proposed score (replies × 3 + saves × 2 + reactions, 48-hour window) is withdrawn. Nothing here depends on a score. | Decided |
| Public author profile | Handle, avatar, join month and published posts (newest first). No email, saved posts, streak, reaction history or counts that rank people. One new read-only endpoint keyed on handle. | Proposed |
| First follow-up slice | One-level replies and a pinned author marker. The Helpful marker is already in the first slice (see Read). | Proposed |

## What users get

### Navigation

- Four destinations: **Read**, **Explore**, **Messages**, **You**. **Write** is a raised round button in the middle of the tab bar, not a tab. Each destination keeps its place when the reader moves into a detail screen. **Decided** in the original plan; the tab bar is on every approved screen that shows it.
- **Write button while the wait runs (Approved, Nav.WriteButton):** the raised button shows a lock with a ring around its edge that fills across the 24 hours, and a quiet line under the bar ("Opens in 12h"). Tapping it opens the Write screen's cooldown view, so it is never a dead control. When the wait ends the ring completes, then the lock and ring go away and the button is the same plain teal plus it was before, with no border and no extra line. If the time is unknown (offline or loading) the ring is dashed and empty and the line says "Checking when you can post…"; the app never guesses. The open state is the same plus the other boards already draw.

### Entry

All **on an approved board** unless noted.

- **Welcome:** the product name with the ripple mark, the line "One post a day. Read what other people put down, and answer in your own words.", and two actions: Create account and Sign in. It is fixed content with no empty, error, offline or permission states.
- **Create account** ("Join Echo"): an email and a password, under the password rule in Decisions, and a Continue button that sends the code. The password field has a Show button and a length bar that fills to 10 characters; there is no confirm field and no checklist. Copy: "Your email stays private. We'll send a code to confirm it's yours.". The old note "Keep your password somewhere safe. Password recovery isn't available yet." is removed, because recovery now exists. A line above Continue reads "By continuing you agree to the Terms and the Privacy Policy." Errors: "Enter an email like name@example.com.", "Use at least 10 characters.", "That password is too common. Try a longer phrase of your own.", and, for an email that already has an account, "That email already has an account. Sign in instead." While the code is being sent the button reads "Sending your code…". Offline: "You're offline. Connect to the internet to continue."
- **Verify your email** (new): "Check your email" with "We sent a 6-digit code to {email}. It can take a minute, so check your spam folder too." Six boxes take the code and it is checked at the sixth digit ("Checking…"). A line says "Didn't get it? You can ask for a new code in 0:58." and becomes a Send a new code button when the wait ends; a notice follows a resend ("New code sent to {email}"). "Wrong email? Go back" returns to Create account. Errors: "That code isn't right. Check it and try again.", "That code has expired. Send a new one.", and, if the code can't be sent, "We couldn't send the code. Check your email address, or try again." Offline: "You're offline. Connect to the internet to verify your email." When it succeeds: "Email verified" and "Your account is ready. Next, we'll pick a handle and an avatar for you.", then profile setup.
- **Sign in** ("Welcome back"): email and password. A wrong email or password shows one message that does not say which was wrong: "That email and password don't match. Check both and try again." A "Forgot password?" link sits under the password field and starts the reset flow. A link to Create an account sits at the bottom.
- **Profile setup**, shown once after registration ("You're in"): the generated handle and a random avatar appear at once, with the line "We picked a handle and an avatar for you. You can't type a handle, but you can roll until you like one." The handle is shown large. **Roll a new handle** swaps in another generated one, as often as the person likes, with a short "Rolling…" state and no count; the new handle is not saved until they tap Continue. Other actions: Change avatar, Continue, and Skip for now, which keeps what was picked. "You can roll a new handle or change your avatar later, from You." If a roll fails: "Couldn't roll a new handle. Try again." While offline, Roll a new handle and Change avatar are off, and Continue and Skip stay available.
- **Avatar picker:** a sheet titled "Choose your avatar" with the line "Pick one from the list. You can change it any time." It shows a grid of avatars, marks the current one, shows a ring and check on the new pick, and offers "Use this avatar" and Cancel. If saving fails: "Your avatar didn't save. Try again or skip it."
- **Notices** (Approved, Auth.Notices): a session that has ended returns to Sign in with "Your session ended. Sign in again to keep going." A deleted account returns to Welcome with "Your account was deleted. Everything linked to it was removed." A normal sign-out shows Welcome with no notice.

### Write

- A focused composer: the text (up to 2,000 characters, placeholder "What do you want to put down today?"), a **Mood** field, an optional **Why I'm posting** choice, and photos. **Decided** except where noted.
- **Mood field** (labeled "Required"): placeholder "One word, like restless", helper "One word, no spaces. Letters only." with "2 to 20". While typing it shows a check and a count such as "8 / 20". Messages: "Add a mood to publish.", "Mood must be one word. Remove the space.", "Use letters only.", "Use at most 20 letters." The wording and limits are **proposed**; the field itself is decided.
- **Why I'm posting** (labeled "Optional"): three options, each an empty ring that fills with a check when picked. Before a pick: "Pick one if you want readers to know." After: "Readers will see "Looking for advice" on your post. Tap it again to clear."
- **Photos:** picked from the library or camera and shown in one horizontal strip of numbered tiles that scrolls sideways when more than three fit; the next tile peeks in and a thin scroll bar shows there is more. The header reads Photos, with a count such as "6 of 10". A photo is moved by holding and dragging it (the lifted tile reads "Moving": "Hold a photo and drag to reorder. Swipe to see more.") and removed with its × button. Under each tile: Uploaded, Uploading with a percentage, or Failed with a Retry button. A dashed "+ Add photos" row, marked "up to 10" when the list is empty, adds more.
- Each photo uploads as soon as it is chosen. Publish stays off until every photo has finished or been removed. An upload alone never starts the cooldown. **On an approved board:** the failed-upload banner "1 photo didn't upload. Retry it or remove it to publish."
- **Draft:** text, mood and chosen photos are saved on the device per account as the writer types, survive a restart and a failed publish, and clear on publish, sign-out and account switch. Unpublished uploads are removed after 24 hours. **Decided** in the original plan.
- **Offline:** "You're offline. Your draft is saved on this device." Adding photos and publishing are off; "Reconnect to add photos and publish."
- **Photo access denied:** "Echo can't open your photos. You can still post text, or allow access in Settings." with an Open Settings button; text posts still publish.
- **Confirm publish:** a sheet, "Publish this post?", shows the post as readers will see it, with its intent label, mood, photos and action row at zero counts. "Publishing starts your 24-hour cooldown. Your post goes live right away." Buttons: Publish now, Keep editing.
- **Cooldown:** Write stays reachable. It shows "Your next post opens at" the time the server gives, "One reminder when it opens, if you turn it on.", the writer's own last post as a full card, and the buttons Read posts and Remind me. There is one reminder, at 24 hours, when the next post opens (see Decisions).

- **Activity:** an activity feed query over replies to your posts, helpful marks on your replies and grouped Like counts, with a seen marker per user. No Dislike or Cap items.
- **Muting and blocking:** a user-to-user relation (mute or block), filtered out of feeds, search, replies and chat lists; a block stops messaging in both directions. Delete-account removes a person's relations.
- **Forgot password:** a reset request that stores a pending code and sends it by email, a verify call, and a set-password call that ends other sessions. It reuses the registration email code mechanism and the password rule. It never reveals whether an email has an account.
- **No editing:** once a post is published its text, mood word, intent and photos cannot change. The confirm sheet is the last chance to fix a typo, so it shows exactly what readers will see. To change a post the only route is to delete it (the 24-hour wait stays).
- **Deleting a post** (Approved, Read.DeletePost): the post menu's Delete post opens "Delete this post?" with "It will disappear for everyone, and its replies and photos go with it. Deleting does not reset your 24-hour wait." and the buttons Delete post and Keep post. While deleting: "Deleting your post…". Afterwards the person lands on Read with "Post deleted". If it fails: "We couldn't delete your post. Nothing was removed. Please try again." Offline: "You're offline. Connect to the internet to delete your post."

### Read

- **Recent** is newest first. **Popular** stays as a feed, with a Recent and Popular switch next to the screen title, but how it ranks posts is not defined in this plan. The board labels the Popular state "Most talked about in the last 48 hours"; that wording came from the withdrawn proposal and should be revisited when the ranking is defined.
- **The post card** is one component everywhere a post appears: feeds, topic and mood pages, search results, the report form, the publish confirmation and the cooldown screen. Top to bottom: avatar, handle, time, and the intent label (if any); the text with its hashtags; the mood chip; the photo strip (if any); the action row. The action row is icons only: Like, Dislike, Cap (each with a count), Reply with its count, and Save. A card that continues below the fold fades into the tab bar.
- **Photo strip on cards:** one photo shows as a wide frame, two as a pair, three or more as a row of three with "+N" on the last. Frames reserve their size, so the feed never jumps while photos load.
- **Cap note:** a post with many Caps shows a short note, for example "41 readers say this post is not true." The wording is on an approved board; the threshold is open.
- **Feed states:** loading (skeleton cards); empty ("Nothing to read yet", "New posts show up here as people publish them. Explore has topics to start with.", Open Explore); error ("Couldn't load posts", "Nothing you wrote is lost.", Try again); offline ("You're offline. Showing posts saved on this device. Photos load when you tap them.", with tap-to-load tiles).
- **Post detail** is the discussion hub. It shows the author, intent label, full text, mood, photos, the action row, then "Replies" with a count. Replies are oldest first, up to 1,000 characters (the server's existing limit), with a Like and a count. A reply's owner sees a "You" tag and a trash button; replies cannot be edited. The reply bar sits at the bottom with a send button and a counter such as "34 / 1,000". On an advice post its placeholder is "Share what helped you"; otherwise "Reply".
- **Deleting your own reply** (Approved, Read.DeleteReply): a reply's owner sees a "You" tag and a trash button. Deleting asks "Delete this reply?" with "It will be removed for everyone." and the buttons Delete reply and Keep reply, then shows "Reply deleted". Failures: "We couldn't delete your reply. It's still there. Please try again." Offline: "You're offline. Connect to the internet to delete your reply."
- **Helpful:** on a post whose intent is Looking for advice, the author sees "Mark as helpful" under each reply, in neutral grey. Once marked, the reply shows "Helpful to the author" as bold teal text, visible to everyone. It does not rank replies or people.
- **Photos in detail:** a photo frame with a position count ("1 of 6") opens a full-screen gallery with the count in its bar, swipe, pinch to zoom and swipe down to close. "Swipe to see more. Pinch to zoom. Swipe down to close."
- **Save:** available on cards, in detail and in the post menu, with a notice at the top, "Saved to your private list", and Undo. Saved stays private.
- **Detail states:** loading; unavailable ("This post isn't available", "It may have been removed by its author.", Back to Read, which keeps the reader's place); error ("Couldn't load this post", Try again); offline (a banner, tap-to-load photos, and the reply bar reads "Reconnect to reply").

### Explore

- Before anyone types, Explore shows the trending hashtags the server already provides, each with a post count. It says "Type a word to find posts, a hashtag, a mood word, or a person." No "recent searches" and no "for you" label, because nothing is personalized.
- Search results are grouped, in this order: mood words, hashtags, people, posts. A hashtag opens a page of its posts, "1,204 posts, newest first". A mood word opens a page of its posts, "86 posts felt restless, newest first". There is no fixed mood list.
- States: no results (`Nothing for "word"`, "Try a different word, a hashtag, a mood word, or a handle."); loading; error ("Couldn't search"); offline ("Reconnect to search", "Posts you've already opened stay available in Read.").

### Report

- Reached from a post's menu. For someone else's post the menu offers Save post and Report post. For your own post it offers Delete post only, with "You can't report your own post. Deleting keeps your 24-hour wait."
- The form shows the post as a full card, asks "What's wrong with this post?" ("Optional. Your words help us understand."), and takes free text of up to 500 characters, which the server already allows. There are no preset reasons.
- Honest wording: "Your report is stored. It doesn't remove the post right away, and we can't say when it will be looked at." After sending, the screen says "Report sent" and "We've stored your report. The post stays visible for now, and we can't promise when it will be reviewed."
- A reader can report a post once. A second attempt shows "You already reported this post. A post can be reported once." with their earlier report. Error: "Couldn't send your report. What you wrote is still here." Offline: "You're offline. Reconnect to send your report." A report covers the whole post, text and photos.

### Messages

Drawn on three **approved** boards. Rules that come from what the server supports today are marked (server); the rest were **approved with the boards**.

- **List:** the Messages tab shows a search field ("Search by handle or message…") and a plus button that starts a new chat. Each row shows the other person's avatar and handle, the last message (or "Photo"), the time, and an unread count in a small teal badge, with the preview in bold when unread. (server) Empty: "No conversations yet" and "Tap the + button to start a new chat." Search finds a handle or a word in a message; with no match: "Nothing for \"word\"" and "Try a handle, or a word from a message." Error: "Couldn't load your conversations". Offline: "You're offline. Showing conversations saved on this device." and the plus button is off.
- **New message:** a screen titled New message with a search field for a handle. Chats are one to one, so tapping a person opens the conversation straight away; there is no multi-select and no Done button. If a conversation with that person already exists it opens instead of a second one, and nobody can chat with themselves. (server) Default: "Who do you want to message?" and "Type a handle to find someone." No match: "No one called \"word\"" and "Check the handle and try again." Opening: "Opening the chat…". Error: "Couldn't open the chat. Try again." Offline: "You're offline. Connect to the internet to find someone."
- **Thread:** the other person's avatar and handle sit in the header, with a menu. Messages are text or one photo each, in bubbles: theirs on the left in a plain bubble, yours on the right in teal, with day labels and times. A text message shows "Sending…" while it goes out and, if it fails, "Not sent. Tap to try again." A photo shows its progress while sending and, if it fails, "Image not sent. Please try again." (the app's existing wording) and "Tap to try again." Empty: "No messages yet" and "Say hello to {handle}." Offline: "You're offline. Showing messages saved on this device." and the field reads "Reconnect to send messages". If photo access is denied: "Echo can't open your photos. Allow access in Settings to send one." with Open Settings. Chat photos keep the existing rule that only the two people in the conversation can see them. (server)
- **Menu:** the conversation menu offers only View profile. The app's code lists Mute, Block, Report conversation and Delete conversation, but none of them works yet, so none is shown. Principle 4 (honest controls) decides this; they appear when the server supports them.
- **Opening a chat photo** (Approved, Messages.PhotoViewer): a full-screen viewer, dark in both themes, with the sender and time in its bar, pinch to zoom and swipe down to close. Only the two people in the conversation can open it. Loading, "Couldn't load this photo" with Try again, and "You're offline" ("Reconnect to see this photo.") are drawn.
- No read receipts are shown; unread counts are the only read signal.

### You

Drawn on two **approved** boards. Your profile is where your identity lives, so there is no separate Edit profile screen.

- **Header:** a large list avatar with a small edit badge; the handle in large type with a dice button that rolls a new handle; and a bio line that you tap to write (when empty it reads "Add a line about yourself"). Under it, a quiet status card says "Your next post opens at" the time the server gives, or "You can post now". A Posts and Saved switch follows, and a Settings gear sits at the top. There is no streak and no count anywhere.
- **Choosing an avatar:** tapping the avatar opens the same list picker as profile setup, with the current avatar marked "Current".
- **Rolling a handle:** the dice opens a sheet, "Roll a new handle", with "You can't type your own. Roll until you find one you like." It shows the candidate handle large, a preview of how your posts will look under it, and "Your handle changes everywhere, including on your past posts." Buttons: Roll again, Use this handle, and Keep {current handle}. After confirming, a notice says "Your handle is now {handle}". If the roll fails: "Couldn't roll a new handle. Try again."
- **Editing the bio:** a field of up to 300 characters with a counter, and Save and Cancel.
- **Posts:** your own published posts as the standard post card, newest first. Empty: "You haven't posted yet" and "When you have something to put down, tap the + button." Error: "Couldn't load your posts". Offline: "You're offline. Changes to your profile need a connection." and the edit controls are off. If a save fails: "Couldn't save that change. Nothing was changed."
- **Saved:** the same screen with Saved selected. Only you can see it. A saved post keeps its photos. Tapping the filled bookmark removes it and shows "Removed from saved" with Undo. Empty: "Nothing saved yet" and "Tap the bookmark on a post to keep it here. Only you can see what you save." Error: "Couldn't load your saved posts".

### Author profile

Drawn on one **approved** board. It opens from a post, a search result or a message, so it has no tab bar.

- It shows the person's avatar, handle, the month they joined ("Joined March"), the one-line bio they wrote, and the mood words they use most ("Words they use": a few mood chips), then a Message button that starts a one-to-one chat, then their published posts newest first. The mood words are the profile's Echo-specific part: they say how someone writes without a follower count or a ranking. It shows no email, no saved posts, no reaction history, and no post count or other number that ranks people.
- A person who rolls a new handle appears under the new one everywhere, and nothing shows the old one.
- Empty: "No posts yet" and "{handle} hasn't published anything." (the mood words row is hidden). Error: "Couldn't load this profile". Offline: "You're offline. Showing what's saved on this device." A deleted or missing account: "This profile isn't available" and "The account may have been deleted."

### Activity (Approved, Activity.List)

- A bell at the top right of Read opens it and shows a count of new items. Items: "{handle} replied to your post" with the start of the reply; "{handle} marked your reply helpful"; "12 people liked your post" or "4 people liked your reply", always as a group and never a list of names. Each shows a time. New items sit on a faint teal wash; the screen marks them seen when it opens. Tapping an item opens the post, scrolled to the reply.
- Dislikes and Caps never appear. There are no follows, mentions or messages here; messages stay in Messages.
- States: loading, nothing yet ("Nothing yet", "When someone replies to you or likes your post, you will see it here."), a deleted post (the item stays, greyed, "replied to a post that was deleted", and does not open), error ("Couldn't load your activity"), offline ("You're offline. Showing what's saved on this device.").

### Muting and blocking (Approved, Safety.Block and Settings.Blocked)

- A three-dot button on a person's profile offers Mute and Block; in a chat the same two choices are added to the existing conversation menu, under View profile. Mute: "Their posts and replies stop showing for you. They can still message you, and they are not told." Block: "Their posts and replies are hidden from you, and yours from them. Neither of you can message the other, and the chat leaves your list. They are not told." Both end with a notice ("sunday_fern muted"); a blocked profile shows "You blocked sunday_fern" and an Unblock button.
- Failures: "We couldn't block sunday_fern. Nothing changed. Please try again." Offline: "You're offline. Connect to the internet to block someone."
- Settings gets a "Muted and blocked" row with a count. The list shows each person as Muted or Blocked with Unmute or Unblock. Unblocking asks: "You will see each other's posts again and can message each other. Your earlier chat comes back. They are not told."

### Forgot password (Approved, Auth.ForgotPassword)

- Sign in gets a "Forgot password?" link. Steps: "Forgot your password?" with an email field and Send code; "Check your email" with "If there is an account for {email}, we sent a 6-digit code."; the same code boxes, wrong-code and expired states as sign-up; "Choose a new password" with Show and a length bar; "Password updated. Sign in with your new password. Anywhere you were signed in has been signed out."
- Errors: "We couldn't send the code. Check your connection and try again.", "You're offline. Connect to the internet to reset your password.", and the common-password message from Settings.

### Terms and Privacy

- Sign up shows "By continuing you agree to the Terms and the Privacy Policy." above Continue. Settings gets Terms and Privacy Policy rows under Help and About. Each opens a web page in the browser; there are no in-app reading screens.
- The text is written from what Echo does and is not legal advice. It is served as a web page by the backend (see the code changes plan).

### Settings

Drawn on five **approved** boards, built around what a person wants to do and not around the app's old screens. The wording was approved with the boards.

- **Home:** opened from the gear on You. **Sign-in** holds one row, Password, and a plain note: "Signed in as {email}. Your email can't be changed." **On this device** holds a switch, "Reminder when my next post opens", with the line "Sent from this device at 24 hours. Nothing is sent from a server.", and an Appearance row with a System, Light, Dark choice right in the row. **Echo** holds Help, About, Sign out, and Delete account in red, then a version caption. If device notifications are blocked, the reminder row is dimmed and a banner says "Echo can't remind you. Notifications are off for Echo in your device settings." with Open Settings. Sign out asks "Sign out of Echo?" and says "The draft on this device will be cleared. You can sign back in with your email and password."; if it fails: "Couldn't sign you out. Try again."
- **Password:** Current password and New password, each with a Show button, a length bar under the new one, and the rule in Decisions. Errors: "Use at least 10 characters.", "That password is too common. Try a longer phrase of your own.", and a wrong current password. Done: "Password changed" and "Use your new password the next time you sign in."
- **Delete account:** "Delete your account" with a plain list of what is removed (your posts and their photos; your replies, reactions and saved posts; your messages; your handle, avatar and bio), "You can't get any of it back, and there is no way to recover the account.", a password field, and the button Delete my account, which stays off until a password is entered. A final sheet, "Delete your account for good?", offers Delete account and Keep my account. While deleting: "Deleting your account…". Failures: "That password isn't right. Your account was not deleted." and "We couldn't delete your account. Nothing was removed. Please try again." Offline: "You're offline. Connect to the internet to delete your account." The app calls the server first and signs out only after it succeeds.
- **Help** is a short guide, "How Echo works": one post a day; the mood word; Like, Dislike and Cap; your handle and avatar (rolled and chosen, never typed or uploaded); reports; the single reminder; and the limits on your sign-in details (the email can't be changed, and how to reset a forgotten password, now that recovery exists).
- **About** says what Echo is for: honest posting under a handle that is not your name. It lists what is private (posts show a handle and avatar, email is never shown, deleting your account removes everything) and keeps the honest line on reports. There is no Terms row because no terms text exists.

## Visual language

The Foundations page is the shared source. Everything below is on it and was used by the approved boards.

- **Direction:** clean and modern, not papery. A cool-neutral ground, a serif voice for people's words, teal for action, apricot for Like.
- **Type:** Fraunces for post text, titles and the large display lines; Figtree for the interface. Hashtags use Figtree. Both fonts are new to the app and need bundling.
- **Colors:** light: ground `#F4F6F8`, raised `#FFFFFF`, recessed `#EAEEF2`, ink `#14181C`, secondary ink `#55606B`, teal `#0E7C7B` (text on teal `#FFFFFF`), Like `#F0A04B`, Dislike `#6A5BA8`, error `#B3261E`. Dark: ground `#0D1013`, raised `#161A1E`, recessed `#080A0C`, ink `#E8ECEF`, secondary ink `#9BA6B0`, teal `#5CC8C3`. Measured contrast of body text on the ground is 16.5:1 in light and 16.1:1 in dark, and the secondary ink and teal pairs I checked are at least 4.6:1. The tokens move into `mobile/src/theme/themes.ts` when implemented.
- **Components on Foundations:** buttons (primary, secondary, ghost, danger, disabled, pressed, full width, small), the mood chip, plain hashtag text, icon-only reactions, the intent options and the intent label, inputs (idle, focus, error, valid), the mood input and its helper line, the post card, the photo strip and its tiles (uploaded, uploading, failed, lifted), the add-photos row, the replies list with the Author, You and Helpful treatments, banners, skeletons, empty states with the ripple, the segmented Recent and Popular switch, the top bar and icon buttons, the search field, list rows, the reply bar, the gallery frame and full-screen viewer, menu items, bottom sheets, the sent confirmation, the saved notice, the cooldown card, the tab bar with the raised Write button, the brand mark, settings rows (link, value, danger, choice), a switch, an inline three-way choice, article text, the handle with its dice button and the identity preview, the avatar edit badge, the bio line, the posting status card, the password field with Show and its length bar, conversation rows with unread badges, message bubbles (theirs, yours, not sent, photo) with day labels, the profile header, and avatars (list avatars, the avatar grid and its selected state, and a first-letter fallback).

## Image rules

These become part of the [business rules](../reference/business-rules.md) when implemented.

- A post has 0 to 10 photos. JPEG, PNG, or WebP, up to 10 MB each, and at least one of text or photo is required.
- Photos are stored in the private bucket and reachable only to signed-in users. They are never public URLs.
- The backend re-encodes every photo: it strips location and camera metadata, applies orientation, and produces a feed-size version (about 1080 px wide) and a thumbnail (about 360 px wide), plus a stored width, height, and a tiny blurred placeholder. Readers see the feed-size version; original bytes are not kept.
- A photo belongs to the account that uploaded it. A post may attach only the uploader's own unattached, re-encoded photos.
- Publishing and cooldown behave as they do for text posts: photos never change the 24-hour rule, and an upload alone never starts the cooldown.
- Soft-deleting a post removes its photos from the bucket, redacts them like deleted text, and leaves the cooldown in force. Unattached uploads expire after 24 hours. Account deletion removes everything under the user's bucket prefix, as it does today.
- Reports, search, topic pages, feeds, Saved, and replies expose published posts and their photos only.
- Photos carry no writer-supplied description. Screen readers announce each photo as "Photo 1 of 3" with the author's handle, and a photo that fails to load shows a plain tap-to-load tile.
- **Avatars are chosen, never uploaded.** Every account has an avatar from a provided list. New accounts get one at random, and the user can change it to any other on the list. The first letter of the handle shows only if a list avatar fails to load.
- Replies stay text-only in the first slice.

## Backend scope (smallest viable)

- **Avatars:** retire the avatar upload kind for new uploads. Bundle the avatar files in the app and give each a stable id; a user stores that id, and new accounts are assigned one at random at registration. Public profile responses return the id. Replacing the bundled files with a provider's set later must not change ids already stored. Existing uploaded avatars stay until the retention decision in Open points.
- **Email verification:** registration stores the pending sign-up and sends a 6-digit code by email; a verify call creates the account only on a correct, unexpired code; a resend call issues a new code and invalidates the old one. Limits on attempts and resends are open. Echo sends no email today, so this needs an email provider.
- **Handles:** remove every field and endpoint that accepts a typed handle. Registration assigns a unique generated handle. A roll endpoint returns a new unique generated handle without saving it, and a confirm call saves it. Public responses return the current handle only.
- **No editing:** remove the edit endpoints for posts and replies (`PATCH /secrets/:id`, `PATCH /replies/:replyId`) and any "edited" fields. Only delete remains, restricted to the owner.
- **Email:** remove the ability to change an email. The credentials endpoint no longer accepts a new email; it changes the password only.
- **Passwords:** enforce at least 10 characters, with no composition rules, refuse the most common passwords and a password equal to the account's email, on registration and on password change. Existing hashes are untouched.
- **Storage:** add a `post` media kind to upload intents and key rules; add re-encoding, derivatives, and cleanup of expired unattached uploads.
- **Data:** a `post_image` table (post, key, order, width, height, placeholder, created) with a 10-per-post limit enforced in the transaction that publishes the post. A required mood word and a nullable intent on posts. A Helpful marker on replies. No change to existing rows.
- **API:** post create requires one mood word and accepts photo keys and order; every post response includes its photos (signed short-lived URLs for the feed-size version and thumbnail) and its Like, Dislike and Cap counts; a public author profile endpoint; a mood-word page query. A Popular feed query is defined later with its ranking.
- **Delivery:** feed responses must stay light. Thumbnails ship in the list; the feed-size photo loads only when a post is opened or scrolled near. Signed URLs expire within minutes, and clients re-request on expiry. Do not stream post photos through the API process the way chat photos are streamed.
- **Moderation gate:** the app has no automated moderation and no review queue. Allowing photos makes harmful content possible at scale. Before post photos ship, the owner must choose between (a) a hash-and-classify check on upload from a vendor or (b) holding photos until a minimal report-review path exists. Without one of them, do not enable photos for all users.

## Streak removal

- Remove streak counts, icons, labels, and incentives from the app, and API fields used only for streaks.
- Stop calculating and persisting streaks on post creation; remove unused streak endpoints, service wiring, and tests. Leave existing streak data and tables intact until a separate retention decision. Keep the rolling cooldown and its device reminders.
- Remove streak wording from the business rules, architecture reference, Help, and About in the same change.

## Removed and discarded

**Rules removed**

- Streaks (from the original plan).
- Profile photo upload: users can no longer upload their own avatar.
- Photo descriptions (alt text), including the 200-character limit.
- A cover photo.
- The ten preset moods and the picker, and the ability to give a post several moods. A post now has exactly one typed word.
- "Just sharing" selected by default as the intent.
- A reply preview on post cards.
- The 21-hour cooldown reminder; only the 24-hour reminder remains.
- Typing or editing a handle, and the app's rule for what a handle may contain (lowercase letters, numbers and underscores, 3 to 20 characters). Handles are only rolled.
- "Try another handle" as a shuffle on profile setup; it is now the roll, with the same one-handle-at-a-time rule and a confirm step.
- The old password rules: the server's 8-character minimum and the app's uppercase, lowercase, number, symbol and common-password checks on Change password. One 10-character rule replaces them, with no composition requirements, and the confirm-new-password field is gone.
- The post count on a public profile.
- Changing the sign-in email: the Settings.Email board, the Email row on Settings, and every other way to reach it.
- A separate Edit profile screen, an Account hub, a Notifications screen and a Display screen. Their jobs moved to You and to Settings home.
- The name "About & Terms" (no terms text exists), the "Panic Delete" name, the claim of two reminders, and the mention of a feedback form in Help and About.
- The proposed Popular score and its 48-hour window. The Popular feed itself stays, with its ranking to be defined later.
- The earlier reaction proposal ("Felt this" as the primary reaction, caps retired) and the private "Fade" idea. They are replaced by public Like, Dislike and Cap.
- The earlier principle "do not add downvotes". Dislike now exists as a public negative reaction.

**UI discarded**

- The mood picker modal with its search box, and the colored dot beside each preset mood.
- Chips for hashtags, and the dot inside the mood chip.
- Pill-shaped reaction buttons and text labels on action icons ("Cap", "Save", "Reply").
- The page-dot pagination under photos; a position count replaces it.
- The per-photo "Add a description" field and the "25 / 200" counter state.
- The vertical photo list, the earlier horizontal tray that clipped, and the "Cover" tag.
- Intent shown as three chips, and the dot on the intent label on cards.
- The "Remove" action for an avatar: every account always has one.
- Initial-letter circles as avatars; they remain only as a fallback.
- The warm paper palette and its dark counterpart, replaced by the cool-neutral palette.
- The handle text field and its error states (too short, already taken), and the specimen on Foundations.
- The Edit profile, Account, Reminders and Appearance Settings boards, drawn and then dropped before approval.
- The checklist of password requirements and the confirm-password field.
- The Settings.Email board and the tappable Email row; the address is now plain text.
- The post count line on a public profile.
- Editing a post or a reply: the Write.EditPost board, the Edit post and Edit reply menu items, the "Edited" mark, and the edit endpoints. Owners can only delete.
- The three-dot "more" icon is still used, as a menu icon.

## Open points

1. **Photo moderation gate.** Vendor check or hold-until-review; nothing ships to all users without one. Free-text mood words and hashtags are also public text with no automated moderation.
2. **Reactions.** How the five stored reaction types map to Like and Dislike; what existing "cap" rows now mean, since Cap now says a post is untrue; and the threshold and exact wording for the Cap note (the board uses "41 readers say this post is not true" as an example).
3. **Mood rules.** The letter-only, 2 to 20 character, lowercase rules are proposed and not individually confirmed. Also open: how old posts' preset moods show and whether their old mood table is kept; and whether Explore should ever suggest mood words (it does not now).
4. **Hashtags.** The server stores up to five. What happens when a writer types more than five is not decided.
5. **Popular ranking.** The feed and its switch stay; the ranking rule, and so the label on the Popular state, will be defined later in the overhaul. The **public author profile** fields are proposed and not confirmed.
6. **Avatars.** Placeholders: the boards draw 12 gradient stand-ins, and the final artwork, its number and its provider are not chosen. Open: what happens to avatars users have already uploaded (proposal: they keep showing until the user chooses from the list, and the stored files are removed only after a separate data-retention decision). I assumed the rule covers profile avatars only, not photos in posts or chat. Each list avatar needs a stable id so a provider's set can replace the bundled files later.
7. **Reminder setting.** Only one reminder, at 24 hours, is decided. The Settings board (not yet drawn) and the in-app Help text must describe a single reminder. The current business rules still say 21 and 24 hours and must be updated.
8. **Assumptions on the entry screens.** The "email already has an account" message assumes the server reports it. Profile setup assumes Continue and Skip work offline because they send nothing. The Welcome line is new copy.
9. **Reply reactions.** Replies show one Like until the reaction mapping above is decided. Whether replies can also be reported is not drawn; the server reports posts only.
10. **Report menu.** It offers Save post as well as Report post; the plan's original overflow list did not say what it contains.
11. **Foundations.** Still labeled a proposed refresh and not approved separately. Fraunces and Figtree must be bundled, the tokens copied into the theme file, and the icons are placeholders the owner wants reworked later.
12. **Scrolling screens** are drawn as the first screenful only, with a fade, not full length with a Fold line as the runbook asks.
13. **Streak data and bucket data.** Existing streak data and old avatar and chat files stay until a separate retention decision.
14. **Messages.** Mute, Block, Report conversation and Delete conversation exist in the app's menu code but not on the server, and are not drawn; the thread menu offers only View profile. Whether to build them later is open, including what a blocked person sees when someone tries to start a chat with them (the server already refuses it). Anyone can start a chat with anyone, as today; per-post message permission stays out of scope.
15. **Profiles.** Approved with the earlier boards: the old profile statistics and Reactions and Caps lists are dropped. The redesigned You and Author profile boards are Approved: bio and mood words on the public profile, no post count, identity edited in place on You, and a status line for the next post.
16. **Handles.** Decided: only rolled, never typed. Open: whether a person can roll without limit or only once per period (the boards set no limit and show no count); whether a rolled-away handle can be given to someone else; how the generator names handles, since "SilverFox42" on profile setup and snake_case examples such as "quiet_lantern" on the other boards are two different styles; whether handles are case-sensitive in search; and the proposed rule that a roll changes the handle everywhere, including past posts, conversations and search, with no trace of the old one.
17. **Passwords.** The 10-character rule is decided. Open: the server currently enforces 8, so it must change; which list of common passwords is used; and the current Change password screen in the app (uppercase, lowercase, number, symbol checks, and a "too short" check at 6 for the current password) is replaced, not adjusted. Existing passwords keep working until changed. Password recovery stays unavailable.
18. **Settings.** All six boards are proposed. Open: the inline reminder and appearance rows, the "Reminder when my next post opens" label, the wrong-password messages, and where feedback or support contact should live (Help and About offer none, and the old text mentioned a feedback form that does not exist). There is no Terms text, so no Terms row.
19. **Delete account.** The three-step flow, the password step and the list of what is removed are proposed. The list must match what deletion actually removes (the business rules say the account, related records and the user's bucket files).
20. **Posting status on You.** The line "Your next post opens at …" or "You can post now" is new and proposed.
21. **Email verification.** The 6-digit step is decided, and it also ends the worry about a mistyped email, since an account is only created after the code is confirmed. Open: Echo sends no email today, so an email provider and its cost must be chosen; how long a code lasts (the board says 10 minutes), how soon a new one can be asked for (60 seconds), and how many wrong attempts are allowed before a lock; what the account looks like while the code is pending (the proposal is that none exists); and whether existing accounts, which were never verified, are asked to verify.
22. **Deleting, since nothing can be edited.** Approved on the boards, but unconfirmed as rules: that deleting a post also removes its replies; what happens to saved copies of a deleted post in other people's Saved lists (the boards assume they disappear); and that a typo in a published post cannot be fixed, only deleted, with the 24-hour wait kept (the confirm sheet is the safeguard). Whether to soften this, for example a short undo window before the post goes live, is open.
23. **Notices after sign-in screens.** Auth.Notices assumes the app can tell a deleted account and an ended session apart from a normal sign-out. How a session ends (a token expiring, or a password change) is not decided.
25. **Write button ring.** Approved on the board: the ring fills linearly over 24 hours, the lock and ring appear only while waiting, and the "Opens in" line shows hours and minutes. Open: whether the ring animates live or updates when the app is opened, and whether the line stays visible all the time or only on the tab bar after a post.
24. **App version.** The Settings home shows "Echo version 1.0.0" as an example; the real number comes from the app.
26. **Activity.** Proposed: the three item types, no Dislike or Cap items, Likes grouped, the bell on Read. Open: whether Echo sends any push beyond the 24-hour reminder (the boards are in-app only); whether a reply to a post you also replied to shows; how long items are kept; and whether the count caps at 9+.
27. **Muting and blocking.** Approved on the boards. Open: whether an unblocked chat's old messages return (the board says yes); whether a mute also hides the person's replies under other people's posts (the board says yes); whether blocked people can still be found in search (the board assumes no); and what Report offers for a person, since reporting a profile stays out of scope.
28. **Forgot password.** Approved on the board. Open: code life and resend wait (the same 10 minutes and 60 seconds as sign-up); attempt limits; whether saving a new password signs out every other device (the board says yes); and the Help answer "I forgot my password", which currently says recovery is not available and must be rewritten when this ships.
29. **Terms and Privacy.** Decided: web pages, written by Claude. Open: whether agreement is recorded with a time and version, and whether existing accounts are asked to agree.

## Out of scope

- Review or resolution of reports, automated moderation, remote push notifications.
- Follows, personalized recommendations, reposts, stories, location or campus communities, group chat, and a notification inbox. Park them; revisit after the first slice ships.
- Photos in replies or chat albums.
- Reporting a person's profile or a conversation, and deleting a conversation. Neither exists on the server yet.
- Private collections, per-post message permission, pinned replies, and server-synced drafts, until chosen as a follow-up.
- Deleting existing database or bucket data as part of streak or avatar cleanup.

## Steps

- [ ] Finish the security, media, and device work in the [architecture overhaul](./lean-app-overhaul.md) that the new screens rely on.
- [ ] Owner answers the Open points above, starting with the moderation gate, the reaction mapping, and the proposed mood rules.
- [ ] (done) Write.Composer cooldown reminder wording corrected and re-approved.
- [ ] (done) Nav.WriteButton approved and promoted.
- [x] (done) The boards Activity.List, Safety.Block, Settings.Blocked and Auth.ForgotPassword are approved and promoted. Settings.Legal was approved, then retired because Terms and Privacy became web pages.
- [x] (done) The six boards that gained entry points (Auth.SignIn, Auth.SignUp, Read.Feed, Messages.Thread, Profile.Author, Settings.Home) are approved again.
- [x] (done) The two corrected boards, Settings.Help and Safety.Block, are approved.
- [ ] Inventory API and route gaps: author profile, mood-word pages, reply order, save state, photo fields, avatar ids, safe response fields. Define the smallest backend changes and tests.
- [ ] (done) The last six Draft boards (Read.PostDetail, Read.ReportPost, Read.DeletePost, Read.DeleteReply, Messages.PhotoViewer, Auth.Notices) are approved and promoted per the [UI boards runbook](../../ui-boards/runbook.md). No UI code starts on a board until it is Approved.
- [ ] Build the backend: photo storage and processing, post photos, required mood word, intent, Helpful marker, author profile, avatar list ids, and the moderation gate.
- [ ] Build the approved screens against supported API behavior. Keep report, reminder, password and chat copy aligned with the running system.
- [ ] Remove streak behavior from backend and mobile without deleting data. Update tests and docs in the same change.
- [ ] Verify each state and theme against its approved board on a device, then mark boards Shipped. Record any device limit honestly.
- [ ] Review parked concepts with the owner and choose the next slice.

## Verification

- [ ] Backend build, focused tests, and mobile typecheck pass. Posting enforces the cooldown and no post path writes a streak.
- [ ] Photo tests cover: 10 allowed, 11 rejected, wrong type or size rejected, another user's key rejected, metadata stripped, text-only and photo-only posts, unattached upload expiry, and photo removal on post delete and account delete.
- [ ] Handle tests cover: no endpoint accepts a typed handle, a roll returns a unique generated handle without saving it, a confirmed roll changes the handle everywhere it shows, and nothing returns the old handle.
- [ ] Verification tests cover: no account exists until the code is confirmed; a wrong code, an expired code and a replaced code are refused; a resend invalidates the old code; and a correct code creates the account once.
- [ ] Delete tests cover: only the owner can delete a post or a reply, no endpoint edits a post or a reply, a deleted post's text is redacted and its photos removed, and the wait stays in force after a delete.
- [ ] Safety tests cover: a mute hides posts and replies for the muter only; a block hides both ways and refuses messages both ways; neither notifies the other; an unblock restores visibility; and activity never reveals a blocked person.
- [ ] Reset tests cover: the response never says whether an email has an account; a wrong, expired or replaced code is refused; a new password follows the password rule; and other sessions end.
- [ ] Email tests cover: no endpoint or field changes an account's email after registration.
- [ ] Password tests cover: 9 characters rejected and 10 accepted, spaces and symbols allowed, no uppercase or symbol requirement, a common password rejected, a password equal to the email rejected, and the same rule on registration and on change.
- [ ] Mood tests cover: required, one word only, letters only, length limits, lowercase matching, and the server rejecting what the app blocks.
- [ ] Avatar tests cover: new accounts get a list avatar, a user can change to any list avatar, no upload path accepts a profile picture, and a stored id still resolves after the bundled files change.
- [ ] API checks cover published-only visibility, author and owner actions, reaction and save state, public Like, Dislike and Cap counts, report persistence and the one-report-per-reader rule, author profile fields, and conversation access.
- [ ] On-device checks cover sign-up and profile setup, sign-in, Read to detail to reply, gallery swipe and zoom, Write with 10 photos including reorder, failure and retry, draft survival after restart, publish and cooldown, Explore to hashtag, mood word and person, save, report, starting a chat (reusing an existing one), sending a text and a photo, unread counts clearing, your profile and Saved, an author profile, settings, and account deletion.
- [ ] A scroll check on a feed of photo posts shows no layout jumps and stays smooth on a mid-range device.
- [ ] Every affected board shows its final status and matches loading, empty, populated, error, offline, and permission states in light and dark themes.
- [ ] No user-facing streak text or streak API dependency remains.
- [ ] `sh .claude/skills/docs-workflow/scripts/docs-check.sh docs` and `git diff --check` pass.

## Docs to update

- `reference/`: [business rules](../reference/business-rules.md) (photos, mood, intent, reactions and caps, Helpful, reports, streaks, the single 24-hour reminder replacing the current 21 and 24 hour reminders, the handle rule (rolled, never typed), the password rule, the rule that the email can't be changed, email verification by a 6-digit code, and the avatar rule, which replaces its current statement that avatars are uploaded public images) and [architecture](../reference/architecture.md) (post photo storage and processing, bundled avatar list).
- `decisions/`: reaction and cap model; photo moderation gate; avatar list and what happens to uploaded avatars.
- In-app: `mobile/assets/docs/about.md` and `help.md`, rewritten to match the Help and About boards (mood word, Cap, handle and avatar, the single reminder, no feedback form).
- UI boards: index, Foundations, and each affected board through the approval and shipping workflow.
