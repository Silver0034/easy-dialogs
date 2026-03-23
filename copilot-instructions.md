# Easy Dialogs Plugin — Development Instructions

## Project Overview

**Easy Dialogs** is a WordPress plugin that enables site administrators to create, schedule, and conditionally display modal dialogs throughout the site without code. Dialogs are managed via a private custom post type (`easy-dialog`) and rendered with accessible HTML `<dialog>` elements.

### Core Philosophy
- **Admin-friendly**: Use the block editor for content; sidebar metaboxes for configuration.
- **Frontend-lightweight**: Only load JS/CSS on pages with active dialogs.
- **Accessible**: WCAG 2.1 compliance; native HTML semantics; CSS animations with graceful fallback.
- **Server-cache-friendly**: Show-once logic lives in the browser (sessionStorage), not server-side.
- **Builder-first**: Webpack + SCSS + npm scripts for reproducible builds.

---

## Technical Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| **Build Tool** | Webpack | Flexible bundling; minifies JS/CSS in production |
| **Styles** | SCSS | Maintainability; nesting; variables; compiled to minified CSS |
| **Package Manager** | npm | Standard; ships with Node.js |
| **Backend** | PHP 8.2+ | Plugin requirement |
| **WordPress** | 6.9.4+ | Minimum version; ensures modern block editor + register_block_meta API |
| **Frontend JS** | Vanilla ES6+ | No framework; native `<dialog>` element; graceful enhancement |

---

## Requirements & Scope

### Post Type: `easy-dialog`
- **Not publicly visible**: no archive, no single post view, excluded from searches.
- **Editor**: Full block editor (all standard blocks allowed).
- **Display**: Rendered only on pages matching configured rules; never via direct URL.

### Sidebar Metaboxes (Post Meta)

#### Timing
- **Start Date** (optional): ISO 8601 date; dialog inactive before this date.
- **End Date** (optional): ISO 8601 date; dialog inactive after this date.
- **Display Delay** (seconds, default 0): How long before the dialog auto-opens on the page.

#### Visibility
- **Show On All Pages** (radio) / **Show On Some Pages** (radio)
  - If "All Pages": Show on every page visit.
  - If "Some Pages": Textbox with one path per line. Supports glob patterns (e.g., `/locations/*/`, `/menu/*/dinner/`). Trailing slashes handled intelligently (e.g., `/about` matches `/about/`).

#### Behavior
- **Show Once** (radio) / **Show Every Page Visit** (radio)
  - If "Show Once": Browser tracks via `sessionStorage` (cleared on close); does not re-show within the session.
  - If "Every Visit": Always opens (respecting delay and visibility rules).
- **Show Close Icon** (checkbox): Render a visible close button in the dialog.

#### Dimensions
- **Dialog Width**: Input with unit selector (px, %, em, rem, vw, etc.), same UX as Gutenberg container width controls.

### Frontend Rendering

#### DOM Insertion
Append `<dialog>` to one of (in order of preference):
1. First `#content` element (if exists).
2. `<main>` element (if exists).
3. `.wp-site-blocks` element (if exists).
4. End of `<body>`.

#### Styling
- **Backdrop**: Darkened/blurred via CSS (native `::backdrop`).
- **Dialog Background**: Match site's default background color.
- **Animation**: CSS fade-in-up via `@starting-style`; no animation on browsers without support (graceful degradation).

#### Accessibility
- WCAG 2.1 AA compliance.
- Semantic HTML: `<dialog>`, proper heading hierarchy, focus trapping, ARIA labels as needed.
- Close button: Keyboard accessible; close on Escape key (native behavior).

#### Show-Once Logic
- JavaScript checks `sessionStorage` for a token: `easy-dialog-seen-{postId}`.
- If found and "Show Once" is enabled, skip opening.
- If opening, set the token immediately.

### Build & Deployment

#### Scripts
```json
"start": "webpack --watch --mode=development"
"build": "webpack --mode=production"
```

#### Output
- Minified CSS: `dist/easy-dialogs.min.css`
- Minified JS: `dist/easy-dialogs.min.js`

#### Loading
- Only enqueue on pages with at least one active dialog (checked server-side during template rendering).
- Use WordPress `wp_enqueue_script()` and `wp_enqueue_style()` with cache-busting hash (from plugin version).

---

## Project Structure

```
easy-dialogs/
├── copilot-instructions.md          # This file; update when adding new patterns
├── package.json                     # npm config; build scripts
├── webpack.config.js                # Webpack configuration
├── .gitignore                       # Git ignore rules
├── easy-dialogs.php                 # Plugin entry point; hooks & init
├── src/
│   ├── php/
│   │   ├── PostType.php             # Register `easy-dialog` post type
│   │   ├── MetaboxUI.php            # Output sidebar metabox HTML
│   │   ├── MetaMeta.php             # Register post meta fields
│   │   ├── FrontendRenderer.php      # Query & render active dialogs on frontend
│   │   └── PathMatcher.php           # Glob pattern matching for page rules
│   ├── scss/
│   │   ├── _variables.scss          # Colors, spacing, animations
│   │   ├── _dialog.scss             # Dialog styles; backdrop; animations
│   │   └── main.scss                # Entry point; imports all
│   └── js/
│       ├── dialog.js                # Dialog logic; show-once tracking; delay opener
│       └── main.js                  # Entry point; init all dialogs on page
├── dist/                            # Build output (gitignore)
│   ├── easy-dialogs.min.css
│   └── easy-dialogs.min.js
```

---

## Development Workflow

### Local Setup
```bash
npm install
npm start          # Webpack watch mode; rebuilds on file changes
```

### Building for Release
```bash
npm run build
```

### Before Committing
- Run `npm run build` to generate production-minified assets.
- Commit `dist/` files so they deploy with the plugin.
- Do *not* commit `node_modules/`.

---

## Key Decision Log

| Decision | Rationale |
|----------|-----------|
| **sessionStorage over localStorage** | Show-Once intent is per-session; clears on browser close; aligns with typical modal UX. |
| **Glob patterns instead of regex** | Simple, intuitive for admins; no regex complexity. Patterns like `/path/*/slug/` are sufficient. |
| **Intelligent trailing slash handling** | `/about` ≈ `/about/` — reduces admin confusion. |
| **Multiple concurrent dialogs allowed** | Maximum flexibility; future queueing is an add-on, not a blocker. |
| **No JS animation framework** | CSS `@starting-style` is native, lightweight, and sufficient; gracefully degrades. |
| **Webpack over simpler tools** | Scales well; supports SCSS, minification, and future plugins/loaders. |
| **Empty post type (no sample)** | Cleaner; admins learn by doing; no clutter. |

---

## Instructions for Future Development

### When to Update This File

Update `copilot-instructions.md` whenever:
1. **New architectural pattern emerges** (e.g., "We always use option X for Y" or "dialogs now support Z feature").
2. **Workflow convention solidifies** (e.g., "Always validate paths in the test suite before deploying").
3. **New file or folder added to structure** (update the Project Structure section).
4. **Technical decision made** (add to Key Decision Log).
5. **Scope changes** (update Requirements & Scope sections).

### How to Update

1. Identify the section(s) affected by the change.
2. Rewrite or expand that section clearly, with examples where helpful.
3. If a new pattern emerges, add it to the Key Decision Log.
4. Keep language consistent: imperative for requirements ("must", "should"), past tense for decisions ("we chose", "we found").
5. Example: "When adding a new metabox, always use the block-based metafield API (register_block_meta) instead of legacy add_meta_box, as it integrates with the block editor sidebar more cleanly."

### Prompting the Agent

When you ask for a code change, the agent will reference this file. If the instruction is unclear or incomplete:
- Say: "This pattern isn't documented in copilot-instructions.md; please add it once we're done so future work is aligned."
- The agent will fold the clarification into a copilot-instructions.md update at the end of the task.

---

## Common Patterns

### Adding a New Metabox
1. Create a registration function in `src/php/MetaMeta.php` (for structured post meta).
2. Render UI in `src/php/MetaboxUI.php`.
3. Add JS handlers in `src/js/` if metabox needs client-side interactivity.
4. Document the new field in Requirements & Scope above.

### Adding a New Frontend Feature
1. Write logic in `src/js/dialog.js` or a new module.
2. Add styles to `src/scss/` (create a new `_feature.scss` if significant).
3. Update `src/js/main.js` to call the new module on page load.
4. Ensure only loaded if at least one dialog is active (checked in server render).

### Debugging Show-Once Logic
- Check `sessionStorage` in DevTools: look for `easy-dialog-seen-{postId}` keys.
- Verify post meta is saved correctly: inspect the database `postmeta` table for `_easy_dialog_show_once`.
- Test with a fresh browser session (new incognito window).

---

## Constraints & Assumptions

- **PHP 8.2 minimum**: Can use named arguments, constructor property promotion, match expressions.
- **WordPress 6.9.4 minimum**: `register_block_meta()` API is stable.
- **No plugin dependencies**: Plugin is self-contained; no reliance on ACF, Elementor, etc.
- **Block editor only**: This plugin does not support Classic Editor.
- **Server caches (e.g., Redis, Cloudflare) are in place**: Show-once is front-end only; server will always return the dialog HTML.

---

## Questions or Blockers?

If a requirement is unclear or conflicting with these instructions, raise it before implementing. This file is the source of truth; align deviations here first.
