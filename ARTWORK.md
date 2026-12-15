# Portfolio artwork

The built-in image generation tool created the two project illustrations below. The site keeps WebP copies locally for loading and static fallbacks. The interactive ship, water, train, bridge and landscape are built in Three.js under `src/scenes/`. Their geometry and animation are independent of these illustrations.

## `public/pipebeard.webp`

> Use case: illustration-story. A single panoramic 2.4:1 wide edge-to-edge editorial illustration for a developer's interactive project cover. No text, no type, no graphic overlays, no borders.
>
> A swashbuckling wooden pirate sailing ship at night in an intensely beautiful blue sea, a large luminous pale butter-yellow full moon rising behind its masts, long rippling gold moonlight reflection on the water. ONE ship only, sails billowing to the left, with a little black pirate flag and a tiny white skull insignia, warm windows, dark indigo sails rim-lit with brilliant sky blue. Strong iconic graphic silhouette, appealing and readable at thumbnail size. Group the entire ship AND moon together on the RIGHT third (centered at x=71% y=48% of image, taking up 32% of width and 68% of height), give masts space from top. Distant layers of pointy rocks at the horizon, elegant sweeping ribbons of puffy blue cloud, sparse tiny stars, rolling ultramarine ocean waves with turquoise glints in the foreground. Keep the left 43% quiet with beautifully graded deep dark midnight blue negative space, dark sea there, and only a few stars. Distinctive premium graphic illustration, atmospheric screen-printed travel poster, precise clean shapes with fine ink details, subtle grain texture, vibrant luminous cobalt blue and indigo with small golden highlights. No photorealism, no writing anywhere, no closeup people. Extra-wide landscape.

## `public/northport.webp`

> Use case: illustration-story. A single panoramic 2.4:1 wide edge-to-edge editorial illustration for a developer's interactive project cover. Absolutely no text, no labels, no graphic overlays, no borders.
>
> A sleek retro orange passenger train crossing a high dark arched railway viaduct through an intensely beautiful alpine landscape of layers of emerald mountains and teal pine forest. In the distance snowy jagged peaks and a luminous pale yellow sun low in an aqua sky. The curved bridge crosses the ravine in the lower half of the composition. Group the train and the sun and the view of the peaks all on the RIGHT third of the image, centered at x=72% y=52%, with orange train in 3/4 view pointing to the left, very clear iconic silhouette. Sweeping ribbons of a few elegant pale clouds above the mountains. Keep the left 43% quiet with deep dark petrol teal negative space, very dark conifer silhouettes on that side. Distinctive premium graphic illustration, atmospheric screen-printed travel poster, elegant precise shapes with fine ink details, subtle grain texture, luminous saturated jade and teal with warm burnt orange accents, strong light. No photorealism, no writing anywhere, no closeup people. Extra-wide landscape.

## ChatWrapper screenshots

The six PNGs in `public/chatwrapper/` are screenshots of the existing React app in `templates/chatwrapper`. The portfolio uses them as local files. No chat client or server is included.

1. From the ChatWrapper directory, run `npm run build`, then `CHAT_MODE=demo npm start`. In PowerShell use `npm.cmd run build`, set `$env:CHAT_MODE='demo'`, then run `npm.cmd start`. Confirm the status reads **Demo mode** before sending a message. The original captures used Edge at 2× pixel density.
2. On the [playground](http://127.0.0.1:3001/), choose Pipebeard Support with policy decisions visible. Select **What products do you have?** and capture the two-column workspace at a viewport width of 1000 pixels for `setup.png`.
3. Open the [host example](http://127.0.0.1:3001/host-example.html) at 1560 × 700, open the chat and enable policy decisions. Select the same prompt and capture the host content and widget together for `host.png`. Update the image dimensions in `src/projects.js` if the file sizes in pixels change.
4. Use the playground at 420 pixels wide. Start a new conversation for each prompt in `src/replays.js` and capture the `.chat-panel` element once its simulated reply and policy trace are visible. The files are `pirate.png`, `catalog.png`, `price.png` and `scope.png`. Check each reply against the matching transcript, then stop the server.

## `public/warehouse.webp`

The wide cover is a 1680 × 720 still rendered from the portfolio’s Three.js warehouse scene. The models and two-robot crossing were created for this illustration. It uses the project’s blue and red agent colors, green pickup cells and orange delivery cells.

## `public/turbopi.webp`

The 1680 × 720 cover is a still from `src/scenes/turbopi.js`. The robot is a procedural model based on the [Hiwonder TurboPi](https://www.hiwonder.com/products/turbopi) and the project’s hardware description. The two markers follow the green and red patrol example. The scene uses no product photos or video footage.

## Pivot Motion Studio

- `public/pivot.webp` is the 1680 × 720 fallback rendered from `src/scenes/pivot.js` at time zero, fully expanded with the default orbit. The stylized mannequin is original portfolio geometry.
- `public/pivot-inspect.png` is the [joint inspector screenshot](https://github.com/ntg7creation/pivot-motion-studio/blob/8dfc933/docs/inspect.png) from the published studio. It shows the right roundhouse, a different take from the interactive example. The [project credits](https://github.com/ntg7creation/pivot-motion-studio/blob/8dfc933/public/licenses/README.md) document the MakeHuman Community character.
- `src/side-kick.json` is a compact extract of [the right side kick](https://github.com/ntg7creation/pivot-motion-studio/blob/8dfc933/public/motions/side-kick-right.json). Keep all 148 samples and the original marker frames. For each joint in `tracks`, take its `globalPositions` XYZ triplet in each frame, convert meters to integer millimeters and flatten in time order.
- For the feet and toe bases, multiply the local quaternion chain from root to joint, scale XYZW by 10,000 and round to integers. Store these in `rotations`. The preview normalizes the rotations and interpolates between samples. The [recovery file](https://github.com/ntg7creation/pivot-motion-studio/blob/8dfc933/public/motions/recover-side-kick-right.json) matches frames 79–147 and is only needed to check the example.

## Roniella Tours

The 1680 × 720 covers are stills of the expanded scene with the default orbit. They illustrate three places on separate guided tours. They are stylized interpretations of the architecture. The portfolio uses no photography, branding assets or screenshots from the travel site.

| Cover | Subject | Scene time from a fresh start |
| --- | --- | --- |
| `public/roniella.webp` | Samarkand courtyard, Uzbekistan | 0 seconds |
| `public/roniella-beijing.webp` | Temple of Heaven, Beijing, China | 6.45 seconds |
| `public/roniella-athens.webp` | Parthenon, Athens, Greece | 12.2 seconds |

Render the three stills in order using `src/scenes/roniella.js` at the times above. Keep the controls on automatic playback for the captures.

## `public/toroflux.webp`

The transparent fallback with turquoise and violet highlights is a 1200 × 800 render of `src/scenes/toroFlux.js` at time zero. It uses the same curve, material, camera and lighting as the animated homepage sculpture. Its centerline comes from [Natai’s original ToroFlux implementation](https://github.com/ntg7creation/Portfolio/blob/master/src/THREE/toroFlux.js).
