# Easy Dialogs Plugin Instructions

## Purpose

Easy Dialogs is a WordPress plugin that manages private dialogs through a dedicated custom post type named `easy-dialog`. Dialog content is authored in the block editor, configured through the document sidebar, and rendered on the frontend with native `<dialog>` elements plus lightweight JavaScript.

## Working Rules

- Treat this file as project memory. When a task introduces a durable rule, architecture decision, workflow change, or folder change, update this file in the same task if that update would help future work.
- For non-trivial requests, explicitly check whether `copilot-instructions.md` should change before finishing.
- Keep implementations aligned with the decisions in this file unless the user explicitly changes direction.
- Prefer minimal, maintainable WordPress code over abstractions that do not materially simplify the plugin.

## Technical Baseline

- WordPress minimum version: `6.9.4`
- PHP minimum version: `8.2`
- Package manager: `npm`
- Build tool: `webpack`
- Styling source: `SCSS`
- Frontend behavior: native `<dialog>` plus small vanilla JavaScript enhancements

## Product Requirements

### Post type

- Register a private custom post type named `easy-dialog`.
- The post type must use the block editor.
- Dialog posts must not be publicly queryable by permalink or post ID query arguments.
- Dialog posts must not appear in site search results.

### Dialog settings

Store dialog configuration in post meta exposed to the block editor sidebar.

- Optional start date
- Optional end date
- Start date is inclusive and end date is exclusive
- Dialog width with a unit selector similar to Gutenberg width controls
- Frequency choice: `Only Show Once` or `Show Every Visit`
- Page scope choice: `Show On All Pages` or `Show On Some Pages`
- When scope is `Show On Some Pages`, show a textarea with one path pattern per line
- Path patterns use simple glob behavior with `*`
- Trailing slashes are handled intelligently so `/about` and `/about/` are treated as equivalent
- Checkbox for `Show Close Icon`
- Delay input in seconds with default `0`

### Frontend behavior

- Render dialogs only when they are active for the current request
- Only enqueue frontend assets when at least one dialog is active for the current request
- Use `sessionStorage` for the `Only Show Once` behavior so the state clears when the browser session ends; a dialog counts as seen when it is closed or a link in it is followed, not when it opens
- Never write to the visitor's device without Cookiebot Preferences consent, or push `dataLayer` events without Statistics consent. Without Preferences consent, `Only Show Once` dialogs use the referrer to show on the first page of a visit only; `Show Every Visit` dialogs ignore the referrer
- While a Cookiebot banner is showing, open dialogs as non-modal in the space above it, without moving focus, so the banner stays usable; otherwise open them as modals
- Non-modal dialogs use a `body::after` overlay in place of `::backdrop`, and the page behind is made `inert` apart from the banner
- Keep the frontend script exempt from Cookiebot's automatic blocking (`data-cookieconsent="ignore"`)
- Keep the frontend stylesheet out of WP Rocket's Remove Unused CSS with `rocket_rucss_external_exclusions`, not `rocket_rucss_safelist`, which only applies when used CSS is generated
- Keep the frontend script out of WP Rocket's Delay JavaScript Execution with `rocket_delay_js_exclusions`
- Allow multiple dialogs on the same page; do not queue or serialize them unless the requirements change later
- Use CSS `@starting-style` for a fade-in-up effect when supported; fall back to native open behavior without JavaScript animation workarounds
- Always keep a close button in the DOM for keyboard accessibility; when `Show Close Icon` is disabled, visually hide it by default but reveal it on focus
- On open, move focus to the dialog container; on close, return focus to the previously focused element when it still exists
- If `window.dataLayer` exists, push lightweight dialog lifecycle events (`easy_dialog_open`, `easy_dialog_close`, `easy_dialog_suppressed`) with non-PII metadata

### DOM placement

Dialogs should end up appended to the first available target in this order:

1. `#content`
2. `main`
3. `.wp-site-blocks`
4. `body`

### Styling direction

- Backdrop should be darkened and blurred
- Dialog surface should inherit or approximate the theme background color
- Keep styling theme-friendly and accessible

## Architecture Guidance

- Keep PHP source in `src/php/`
- Keep editor and frontend JavaScript source in `src/js/`
- Keep SCSS source in `src/scss/`
- Build compiled assets into `dist/`
- Prefer `register_post_meta()` with `show_in_rest` over legacy metabox persistence patterns
- Prefer a document settings sidebar panel instead of classic metabox UI
- Keep frontend rendering server-driven and let JavaScript handle client-only concerns such as DOM relocation, delay, and session-based open suppression
- If the editor bundle uses WordPress globals instead of imported packages, keep explicit `wp-*` dependencies in the PHP enqueue call so script load order stays reliable
- When block editor sidebar settings are stored in post meta, keep `custom-fields` support enabled on the post type so Gutenberg persists the registered meta values
- When the document sidebar edits registered post meta, prefer `core/editor` state APIs such as `getEditedPostAttribute( 'meta' )` and `editPost()` over indirect entity bindings

## Current Project Structure

```text
easy-dialogs/
|-- .github/
|   `-- copilot-instructions.md
|-- package.json
|-- webpack.config.js
|-- .gitignore
|-- easy-dialogs.php
|-- src/
|   |-- js/
|   |-- php/
|   `-- scss/
`-- dist/
```

## Build Expectations

- `npm start` runs webpack in watch mode
- `npm run build` creates production-minified assets
- Do not commit `node_modules/`
- Commit built `dist/` assets when they are needed for plugin delivery

## Decision Log

- Use `sessionStorage`, not `localStorage`, for show-once tracking
- Use glob-style path matching, not regex authoring
- Allow multiple dialogs to open naturally if multiple dialogs match a page
- Do not create sample dialog posts during scaffolding
- Prefer native CSS-based open transitions over JavaScript animation systems

## When To Update This File

Update this file whenever one of these becomes true:

- A new rule would help future implementation requests succeed faster
- The source structure changes in a meaningful way
- A new dependency or tool becomes part of the standard workflow
- A product requirement changes or expands
- A recurring implementation preference becomes explicit

## Delivery Check

Before finishing a substantial task, verify whether the task should also update this file. If the answer is yes, make that edit before concluding the task.
