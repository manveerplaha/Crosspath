# Crosspath 2.0 — Touch compatibility update

Deploy every file inside `site/` to the hosting root. Keep `music/` and `media/` intact. Replace `sw.js` too (cache version v7-touch-fix). Open the deployed URL in Safari, Chrome or another full browser. In-app file previews and iOS Quick Look can suppress JavaScript; no website code can override that. If an old cached release is still displayed, reload and clear site data if necessary.

The homepage now initializes without compiling WebGL shaders; rendering starts when entering the world. The startup screen releases navigation if initialization throws or takes too long. The Learning Centre has a direct link and hosted touch devices use the full page rather than an embedded modal. Native dialog and pointer-capture fallbacks are included. Held driving, altitude and boost/brake controls also use native touch events. All existing lessons, graphics, projects and music are retained.

Tested in Chromium touch emulation at 390×844 and 820×1180 using actual touch taps and touch holds, with WebGL disabled. Contact, lesson selection, the 2016 chapter, world entry, joystick movement, control menu, transformation and home return passed. The tablet test deliberately disabled native dialog methods and pointer capture. An injected startup error verified that the recovery links become visible. Physical Safari and Android, live hosting and actual GPU performance remain unverified.

The standalone HTML embeds the music and learning material. Its fallback links need the companion `learn.html` and `portfolio.html`; the hosting ZIP is recommended for phones/tablets. The public site does not contain historical source archives.
