# Backend: `figma`

The boards are frames in a Figma file whose key is `figmaFileKey`. Needs the Figma MCP connector in the session. Status of this backend: written from the Figma tool descriptions, not yet run end to end. Treat the steps as a starting point and tell the user when a step does not work.

Structure: the file has pages Index, Foundations, App and Sandbox. A board is a frame named `Row.Screen` with its label frame and a full-height status strip frame (blue Approved, green Shipped, grey Draft) beside it. Record status in the status manifest as well (set `statusManifest`), because the hook cannot read Figma.

| Operation | How |
| --- | --- |
| Read the index / a board | `get_metadata` for the page's frames, `get_screenshot` or `get_design_context` for one frame. |
| Draft | `use_figma` to build the frame on the Sandbox page from the shared components. Load the Figma skills the connector names before the first write (`create_session` for the file, then `use_figma`). |
| Promote | One `use_figma` script that moves the frame to the App page, updates its strip, its label and the Index frame together, then `status.sh set Row.Screen Approved <globs>`. |
| Flip to Shipped | One `use_figma` script changing the frame name, strip color and label; then `status.sh set ... Shipped`. |
| Conflict | Figma edits are live. Re-read the frame before editing and keep each change in one script. |
| Restore | Figma version history; tell the user which version you restored. |
