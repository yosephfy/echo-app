# When something is missing or refused

Say what is wrong in one line, say what you did not do, and stop. Do not work around the boards.

| Situation | What to do |
| --- | --- |
| No `ui-boards/config.json` | The skill is not installed here. Say so and point to `bootstrap.md`. Write no UI code on the strength of this skill. |
| Config keys missing or invalid | Run `scripts/doctor.sh`, show its output, ask the user to fix the config. |
| The backend's tool is not available (for example no Artifact tool in this session) | Tell the user. You can still draft the change in words and in a Sandbox file if the backend allows it offline, but you cannot promote. Do not claim a board is Approved or Shipped. |
| You can read the boards but not edit them (not the owner, no edit access) | Draft the change as text in chat for the owner to apply. Do not edit code until the owner confirms the board is updated. |
| The boards location is unset (`artifactUrl` empty) | The boards do not exist yet. Follow `bootstrap.md`. |
| A publish or update is refused because someone saved in between | Re-read the files named, redo the edit, retry. After a third refusal stop and tell the approver (see `promoting.md`). |
| The board and the app disagree after a change | The change is not done. Fix the app, unless the board is the mistake; then fix the board and say so. |
| `behaviorSpec` is set but the file is missing | Say so, ask whether to continue without it. |
| You are unsure whether a change is visible | Ask. |
