# Business rules

Echo requires an account for posts, reports, replies, reactions, bookmarks, chat, and settings. Public feed events go only to authenticated sockets. Public profile responses do not contain email or password hashes.

## Posts

- New posts publish immediately. There is no automated moderation or review queue.
- A user may create one post per rolling 24 hours. The latest post starts the cooldown even if later removed. The backend checks this while locking the user row in PostgreSQL.
- Post text is limited to 2,000 characters. Up to five tags are stored. Streak days use UTC calendar dates and advance when a post is created.
- Feeds, search, detail, tags, replies, reactions, caps, bookmarks, and reports expose published posts only. Owners may soft delete posts; deleted text is redacted and the cooldown stays in force.
- A user can report someone else's published post once. The report is stored without changing post visibility. No dashboard or report resolution workflow exists yet.

## Chat and media

- Chat is one to one. Only conversation participants may list messages, join its socket room, or read its media. A sender must own an uploaded image key for that conversation before attaching it.
- Avatars are public images. Their object keys belong to the uploading user. Upload grants and public avatar redirects expire; chat images stream through the backend after authorization. Bucket credentials remain on the backend.
- A repeated client message token returns the original message only for the same sender and conversation. Reuse from another context is rejected.

## Account and notifications

- Account deletion removes the account, related records, and objects under the user's bucket prefix. The mobile app calls the API before signing out. A deleted account's JWT is rejected because authentication checks the user record.
- Cooldown reminders are scheduled on the device at 21 and 24 hours after a post, subject to permission and the device setting. There are no remote push notifications; chat and reply updates arrive only while the app is connected.
- The display setting changes light, dark, or system theme. Privacy controls without server behavior are not shown in the app.
