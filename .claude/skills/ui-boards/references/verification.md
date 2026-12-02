# Verifying a change against its board

The config's `verification` is a free-text instruction for this repo. It wins over the presets below. The method is the same everywhere: every state, in every theme, compared with the board at the same width.

| Preset | How |
| --- | --- |
| iOS simulator | Build and launch in the simulator, put the app in each state, `xcrun simctl ui booted appearance light` then `dark`, screenshot each state. A flow tool (Maestro) can walk the states. |
| Android emulator | Same, with `adb shell cmd uimode night yes` and `no` for the themes. |
| Web (Playwright) | Open the page at the board's width, emulate `prefers-color-scheme` light and dark, screenshot each state. |
| None | The repo has no way to run the UI. Say so in the closing summary instead of claiming the board is verified. |

Compare layout, spacing, type size and weight, colors, icons, copy and tap target size. Check the largest text size on text-heavy screens. A board is not marked Shipped until every state matches in every theme.

The file named by `parityDoc` records this repo's flows, seed commands and the route-to-flow table. Keep it current when you add a screen.
