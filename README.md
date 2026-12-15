# Natai Ella’s portfolio

An independent Vue, Vite and Three.js project. The profile, interactive 3D previews and case studies work without credentials, sibling folders or running demo servers.

## Start locally

Use Node.js 22.12 or later and npm. Run these commands from this directory. In Windows PowerShell use `npm.cmd` if script execution is restricted.

```sh
npm ci
npm run dev
```

Open [the portfolio](http://127.0.0.1:5180/). The dedicated port leaves 5173 available for ChatWrapper. For subsequent starts, just run `npm run dev`. The command `npm ci` reinstalls dependencies from the lockfile and replaces `node_modules`. Stop this project’s Vite processes with Ctrl+C before reinstalling. Windows can report `EPERM` if Vite still has the Rolldown binary open.

When a downward scroll ends just short of the next homepage section, the page finishes the last part of the scroll. The adjustment is limited to 160 pixels, one fifth of the viewport or 1.5 times the last scroll distance, whichever is smallest. Scrolling up stays free. Reduced motion disables the adjustment. Vertical scrolling preserves the selected project.

The ToroFlux turns around its center automatically as the loops open and close. Pointer movement leaves it unchanged. On screens wider than 720 pixels, the first three cards open with Warehouse MAS centered between Roniella Tours and ChatWrapper. The phone layout starts on Roniella Tours. A direct link or a selection saved in browser history takes priority. Drag horizontally, swipe or use the arrow buttons to move through Projects. With a card focused, use the left and right keys and press Enter. The scene expands into the case study. Drag the scene or focus it and use the arrow keys to orbit. Use **Reset 3D view** to return to the original angle. On touchscreens, vertical swipes still scroll the page.

Choose **All projects**, press Escape or use browser Back to return. Reduced motion and unavailable WebGL 2 give still artwork and ordinary project links.

The portfolio opens in dark mode, even when the device uses a light theme. Use the sun or moon in the header to change it. Only an explicit choice is saved in `portfolio-theme`. Older versions saved `theme=light` automatically, so that key is ignored. When storage is blocked, the switch still works until the next page load.

## Backgrounds

Select **Background** in the homepage header to try the styles. The controls stay at the bottom while you scroll or move through the album. Use **Intensity** to adjust the effect. The pause button affects only the background. Close the controls with the × button or Escape. The style, intensity and pause setting are saved in this browser when local storage is available.

- **Water** starts at 50% intensity. The ripples scroll with the shadow under the ToroFlux and take 9.5 seconds to expand and another 9.5 seconds to contract.
- **Wave mesh**, **Stars** and **Depth** use perspective as you scroll in browsers that support CSS scroll timelines. Other browsers keep the same drawings without the scroll effect.
- **By project** follows the selected card and carries its pattern into the case study. In `src/projects.js`, set a project’s optional `backdrop` to `tide`, `network`, `isometric`, `circuit`, `contours` or `trails`. Leaving it out gives the project a soft glow.
- **Blueprint** is a static drawing. **Glow** uses gradients. **Plain** restores the original page.

The picker and effects load separately from the introduction. `src/Background.vue` holds the choices, defaults, colors and CSS motion. The other drifting backgrounds take 18 seconds to move in each direction. `src/backgrounds.js` builds SVG paths for the selected drawing. The effects use no extra canvas, animation loop, images or network services. Reduced motion keeps all styles still and removes the playback control.

## Edit the page

- In `src/profile.js`, `name` appears above the main heading, `role` is the headline and `intro` is the short bio. Use full URLs for LinkedIn and GitHub and a plain email address. The intro shows an icon for each contact you supply. Both the email icon and the address in the footer open `src/EmailDialog.vue`. Visitors can copy the address or use **Open mail app**. If clipboard access is blocked or unavailable, the dialog selects the address for manual copying. Leave any field blank to hide that contact. Keep the initial browser title and search description in `index.html` in sync with major profile changes.
- Put a portrait in `public/` and set `photo` in `src/profile.js` to a path such as `/me.webp`. An empty or missing photo shows the ToroFlux.
- Edit the `education` array in `src/profile.js` to change degrees, studies and certificates. Each entry has a `title` and `detail`. Use `period` for a date range or add `href` and `linkLabel` for a credential link. The certificate opens in a new tab when a visitor follows the link.
- Add entries in the same format to `blog` or `tech` to show those sections. An empty array hides the section and its navigation link.
- `src/projects.js` is the project registry. Array order controls both the album and the fallback links. The current order is Roniella Tours, Warehouse MAS, ChatWrapper, MCP Multi-Agent, TurboPi Patrol and Pivot Motion Studio. Set `featured: false` to list an item below it. Set `hidden: true` to remove it from navigation and routing.
- To add a project, copy a registry entry and change its unique URL slug, title, tags, summary and artwork path. Put a wide cover in `public/` and a Vue case study in `src/studies/`. Set `study` to its async import. For a hosted project, set `demoUrl` to its public URL. Use `demoLabel` to customize the **Visit site** link. For a replay, supply `repoUrl` for a GitHub button and `demoHint` for a short prompt beside the demo link. Omit the URL for projects with only a walkthrough or a recording. A project without a `scene` uses the cover art.
- `src/App.vue` owns section alignment and browser history. `src/Album.vue` handles gestures, visibility and fallbacks. `src/CaseStudy.vue` shares the case study layout, camera controls, optional screenshot gallery and external site links.
- During development, `vite.config.js` routes Vue imports through `src/vue-runtime.js`. This keeps the homepage and lazy case studies on one Vue runtime if Vite optimizes dependencies again while a tab is open. Production builds use Vue directly.
- `src/style.css` defines the responsive layout, light and dark themes and a locally bundled DM Sans font. See [artwork and prompts](ARTWORK.md) for the fallback images.

## Three.js scenes

The introduction renders immediately. The first visible 3D element loads Three.js. The album loads its three visible scenes as Projects approaches the viewport and loads other scenes when they enter the carousel. A direct project link loads only the selected world.

The homepage sculpture in `src/scenes/toroFlux.js` follows [Natai’s original ToroFlux curve](https://github.com/ntg7creation/Portfolio/blob/master/src/THREE/toroFlux.js). The curve traces 13 tilted loops in one revolution around the vertical axis, forming a continuous ribbon. Its surface updates in place as the opening changes. Turquoise light from the left and violet light from the right reflect off the metal. Two rim lights and a hemisphere light illuminate the edges. The main light casts shadows between turns.

Edit the `settings` object at the top of the file to tune the sculpture.

- `rings` is the whole number of loops. `samplesPerRing` and `sides` control surface detail.
- `waist` and `width` set the half-widths of the inner and outer bends. `thickness` sets the cross-section’s aspect ratio.
- `proximity` is the middle of the opening range and `travel` is the change in either direction. The default range is 0.36 to 0.70. `spin` is the rotation speed in radians per second.
- `public/toroflux.webp` holds the initial pose for reduced motion and unavailable WebGL. If you redesign the mesh, refresh this still separately.

`src/scenes/album.js` shares one renderer between the ToroFlux, album and open project. Each card has a beveled edge and a render target on its front face. When only two projects are featured, the two neighbors show different angles of the same scene. `src/scenes/project.js` frames each project with its own perspective camera. At full size the renderer draws the same scene directly into the case study header, preserving its clock and objects. Rendering pauses when the relevant content is offscreen or the tab is hidden.

On the homepage the canvas spans the sculpture and the cards. During the zoom it fills the viewport. Then `src/Album.vue` uses Vue Teleport to move the same canvas into the project cover. The browser scrolls the canvas with the text, even between animation frames. The renderer measures positions relative to the canvas when the layout changes.

To build another 3D project, point `scene` in the registry at a lazy import like `src/scenes/chat.js` or `src/scenes/rail.js`.

- Export `world(scene)` to add objects and return `{ height, center, yaw, pitch, update }`. Height and vertical center are world units. Angles are in radians. The renderer calls `update(seconds, camera)` for each visible view. Use the supplied time so both angles stay in sync. Optional `cardHeight` and `wideHeight` override the framing of album and landscape views.
- `src/scenes/ship.js` builds the hull, rigging, sails and ocean. `src/scenes/train.js` builds the train, viaduct and valley. `src/scenes/world.js` contains mesh helpers, sky, terrain and lighting.
- To show a recorded exchange, supply public `replay` data in the registry and export `create(replay)` from the scene module. Return a Three.js `group` and an `update(seconds)` function for the replay layer. The album labels this as a replay and fades it as the card expands. A caption layer without recorded data shows the registry `status` or falls back to **Illustration**.

## Warehouse MAS

[Warehouse MAS](http://127.0.0.1:5180/projects/warehouse-mas) simulates robots sharing warehouse aisles. Its **Open 3D demo** link launches the [deployed warehouse simulator](https://multi-agent-systems-engineering-war.vercel.app/3d) in a new tab. The portfolio makes no requests to that site while you browse.

- `src/scenes/warehouse.js` models the aisles, shelves, parcels and robots. `src/crossing.js` defines a short example of two robots requesting one road tile. Blue travels east and red travels south. The local animation and interactive diagram share the same steps.
- `src/studies/Warehouse.vue` explains how the Python engine runs in a Web Worker through Pyodide. Its walkthrough illustrates one possible response to a conflict. The public demo runs the full simulator.
- The project’s *Software Design Description* describes the agent model. Sections 3–5 of the *Final Report* describe the implementation, action checks and controls. The chart uses the finished-run rates in section 11 of the *Validation Report*. The comparison covers 24 scenarios with 21 seeds each for each strategy. The Drive documents and their links stay out of the site.

## TurboPi Patrol

[TurboPi Patrol](http://127.0.0.1:5180/projects/turbopi-patrol) is a case study of a physical robot. Its registry entry has no launch command or external URL. Visitors can explore the patrol without connecting to a robot, camera, microphone or recording.

- `src/scenes/turbopi.js` builds the chassis, Mecanum wheels, pivoting camera and two color markers. The scene and captions follow the green and red patrol example in the project’s *Requirements Design* document. The timing, model and setting are illustrative.
- `src/studies/TurboPi.vue` explains embedded programming on the Raspberry Pi 5. The state machine handles arrival, loss of the marker and a blocked path. The case study also describes onboard ROS 2 processing and the power and storage limits of the prototype.
- `src/scenes/project.js` wraps the card’s technology tags onto a second line. It also draws the caption panels for the warehouse, patrol and tour previews. The original documents and recording links stay out of the site.

## Roniella Tours

[Roniella Tours](http://127.0.0.1:5180/projects/roniella-tours) links to the [tour company website](https://roniella-web.vercel.app/) through **Visit site**. The destination controls and sample editor run locally. Only following the link opens the website.

- The album and expanded scene cycle between Samarkand, Beijing and Athens. Use **Previous destination** or **Next destination** on the project page to choose a stop and hold it. **Play tour** resumes the loop. **Pause tour** holds the current destination while the camera remains interactive. Reduced motion and WebGL fallback show manually switchable stills.
- `src/projects.js` lists the destinations and still covers. `src/tour.js` tracks the active stop using the scene’s visible time. `src/scenes/roniella.js` rotates the landmarks, blends the lighting and moves the distant skyline. `src/scenes/landmarks.js` builds the Temple of Heaven and the Parthenon. Keep the model, skyline and color arrays in the same order as the destinations.
- The visual references are three separate itineraries in the travel site’s `back/content/pages/` directory. See `tours-uzbekistan-march-2027.json`, `tours-china-may-2027.json` and `tours-northern-greece.json`.
- `src/studies/Roniella.vue` explains the owner’s phone editing workflow, shared Google Drive photos, search metadata and social previews. The source references are `front/app/components/editorial-pages.tsx`, `admin-photo-picker.tsx`, `admin-seo-table.tsx` and `documents/admin-login-and-editing.md` in the separate website repository.
- `src/studies/TourEditor.vue` lets visitors edit a sample heading or choose one of the three local illustrations. Changes last only while the case study is open. The example never accesses Google Drive or saves anything to the company website.
- Expand **How a saved change reaches travelers** for an illustrated example using the March Uzbekistan itinerary. Shortening the trip from nine days to eight and withdrawing it are hypothetical.
- `shared/src/tour-schedule.ts` and the frontend’s `editor-sections.ts` and `page-view.server.ts` determine which days appear. `front/react-router.config.ts` selects pages to generate. `front/app/server/generated-pages.server.ts`, `back/src/app.ts` and `back/src/supabase-repository.ts` describe the publication checks and response modes.

## Pivot Motion Studio

[Pivot Motion Studio](http://127.0.0.1:5180/projects/pivot-motion-studio) shows how Natai uses AI to help write procedural game animation. The portfolio plays an exported clip locally. The [studio](https://pivot-motion-studio.vercel.app/), [side kick](https://pivot-motion-studio.vercel.app/?clip=side-kick-right) and [source](https://github.com/ntg7creation/pivot-motion-studio) links only open when followed.

- The registry entry in `src/projects.js` holds the studio URL, `repoUrl` and playback state. Pause the expanded scene to orbit a pose, then press Play to continue. Returning to the album resumes the clip.
- `src/scenes/pivot.js` drives an articulated mannequin with 23 joint paths from the original 61-joint rig. The card and expanded view share one timeline. The cover starts at the extension pose and loops through 147 intervals at 60 Hz.
- `src/studies/Pivot.vue` uses the same `src/side-kick.json` data for its independent frame inspector. Drag the slider, use the arrow keys or select a marker. The inspector also works with reduced motion or without WebGL. Frame 79 of the side kick matches the first frame of the separate recovery clip.
- See [the artwork notes](ARTWORK.md#pivot-motion-studio) for the clip, screenshot and pose references. Editing the portfolio requires no local copy of Pivot and no API key.

## Original demos and recordings

ChatWrapper’s **View screenshots** shortcut leads to captures of the playground and the example host page. The four prompts below the gallery each show the original widget, its transcript and the server’s decision. `src/Screenshot.vue` enlarges each capture over the current page. Click beside it, use the close button or press Escape to return to the same prompt and scroll position. The URL stays the same. Only local PNG files and saved replies are used.

[ChatWrapper](https://chatwrapper.vercel.app/) and [MCP Multi-Agent](https://mcp-multi-agent.vercel.app/) each have a public browser demo and a source link. The portfolio keeps the original recorded walkthroughs and contacts neither demo when browsing. The public demos use prewritten replies. Optional live AI runs on a local server with the visitor’s own key. See [ChatWrapper on GitHub](https://github.com/ntg7creation/chatwrapper) and [MCP Multi-Agent on GitHub](https://github.com/ntg7creation/mcp-multi-agent) for setup.

`src/replays.js` contains selected public fields from local runs. To refresh the examples, keep only those fields and omit session IDs and environment settings.

1. In ChatWrapper, use `CHAT_MODE=demo`. Choose **Tell me a pirate joke** in Pirate Chat and each of the three initial suggestions in Pipebeard Support. The prompts come from `frontend/src/botOptions.js`. `ChatWidget.jsx` calls `POST /api/chat` and `server/policy.mjs` supplies the local replies. To refresh the screenshots, follow [the capture notes](ARTWORK.md#chatwrapper-screenshots).
2. In the MCP demo, use `AGENT_MODE=mock`. Choose Route as lead, Northport and two passengers. The dashboard sends `POST /api/run` and displays both agents’ `/api/events` streams. In `server/mcp.mjs`, Route discovers and invokes Fare’s `quote_fare`, then runs its own `find_train` lookup. See `server/rail.mjs` for the fictional schedule and prices.

The portfolio disables Vite environment file loading. Keep provider settings on the original demo servers. Never put keys in the registry, recordings or public directory.

## Publish on GitHub Pages

The portfolio uses a root URL such as [ntg7creation.github.io](https://ntg7creation.github.io/). Put the contents of this directory at the root of a GitHub repository named `<username>.github.io`. The npm package stays private to prevent accidental publishing to npm. GitHub repository visibility is a separate setting.

1. In the repository’s **Settings → Pages**, choose **GitHub Actions** as the source. If the published HTML loads `/src/main.js` or project URLs return 404, check this setting first. Publishing the root of `main` serves the unbuilt Vue project and can overwrite a successful workflow deployment.
2. Push to `main` or run **Publish portfolio to GitHub Pages** from the Actions tab.
3. Open the URL in the deployment summary. Check the homepage and refresh a case study such as `/projects/warehouse-mas/`.

The workflow in `.github/workflows/pages.yml` installs from the lockfile with Node.js 24, runs `npm run build:pages` and publishes only `dist`. To reproduce that build locally, run `npm ci` in a fresh checkout and then `npm run build:pages`. After Vite builds, `scripts/pages.mjs` copies the app entry to each visible project directory and creates `404.html`. This lets GitHub Pages serve direct links without a server rewrite. A new registry entry gets its own page automatically.

GitHub Pages and Vercel can build from the same repository. The Pages build sends no analytics events. Vercel Analytics measures visits to the Vercel deployment. See [GitHub’s Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) for deployment settings.

## Deploy on Vercel

Use a separate Vercel project named `natai-ella-portfolio`. Run `npx.cmd --yes vercel@latest deploy --prod --project natai-ella-portfolio` from the standalone repository after creating the project. The Vite build publishes `dist/` and rewrites project URLs to `index.html`. Vercel ignores the local settings, tests, build artifacts and validation files listed in `.vercelignore`. The older Vercel project named `portfolio` is independent.

Enable [Web Analytics in the Vercel project](https://vercel.com/docs/analytics/quickstart) before deploying. If the site is already deployed, redeploy after enabling analytics. Check the project's Analytics tab after visiting the live site.

`vite.config.js` checks the [Vercel system variable](https://vercel.com/docs/environment-variables/system-environment-variables) `VERCEL_ENV` at build time and exposes only a production flag. Local and Vercel preview builds skip analytics. `src/App.vue` uses the browser SDK from `@vercel/analytics` with the existing History API navigation. It reports one page view on initial load and each page change, including Back and Forward. Scrolling, changing the focused card and copying an email address do not send additional events.

## Build and verify

```sh
npm run build
npm test
npm run preview
```

Open [the production preview](http://127.0.0.1:4180/). The geometry tests verify the ToroFlux curve, deformation and camera framing. The browser tests start and stop a separate Vite preview and use Playwright against the built files. They exercise the profile, email copy and manual selection, responsive album focus, deferred background loading, style changes, saved preferences, scroll effects, all six projects and their backgrounds, scroll alignment, all four chat prompts, in-page screenshot zoom and keyboard dismissal, the crossing walkthrough, all three patrol outcomes, the tour website link, destination controls and stills, local heading and photo edits, itinerary edits and unpublishing, Pivot playback, frame selection, screenshot and links, image centering on desktop and mobile, desktop and touch navigation, camera orbit and reset, refresh, Back and Forward, unknown project URLs, WebGL fallback, reduced motion, opening a card while loading, offscreen pausing and a local-only request check.

The phone scroll test moves the page and measures the canvas before the next animation frame. It checks the sculpture, card, project cover and the return to the album. To check on a phone, swipe quickly in both directions and watch the card next to the Projects heading. Repeat in a project and use Back.

On Windows the tests use installed Edge. On macOS and Linux they use Chromium. If needed, install the Playwright browser in the project with `PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install chromium` and use `PLAYWRIGHT_BROWSERS_PATH=0 npm test`. To use installed Chrome instead, set `BROWSER_CHANNEL=chrome` in your shell. The tests enable Chromium’s software WebGL implementation for headless runs.

For static hosting, serve `dist/` at the site root and rewrite `/projects/*` document requests to `/index.html` so direct entry and reload work. Vite already handles these paths. To copy the project, include the source files, artwork, local ignore file and JavaScript lockfile. Leave out `node_modules/`, `dist/`, `.validation/` and real environment files.
