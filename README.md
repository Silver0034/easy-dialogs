# Easy Dialogs

Manage on-site popups (dialogs) through the WordPress block editor. Write your popup content exactly like a page — using any blocks — then control when and where it appears through settings in the editor sidebar.

---

## What It Does

Easy Dialogs lets you create popup dialogs that appear to visitors on the frontend of your site. Each dialog is a private post that never appears in search results or at its own URL. Visitors only see a dialog when it matches the rules you configure.

---

## Creating a Dialog

1. In the WordPress admin, go to **Easy Dialogs** in the left menu.
2. Click **Add Dialog**.
3. Give it a title. It isn't shown on screen, but screen readers announce it to visitors, so write it for them (e.g. "New Year's Eve dinner").
4. Write your dialog content in the editor just like a page. You can use text, images, buttons, or any blocks.
5. Configure display settings in the **Easy Dialog Settings** panel in the right sidebar.
6. **Publish** when ready.

---

## Display Settings

All settings are in the **Easy Dialog Settings** sidebar panel when editing a dialog.

### Schedule

| Field          | Description                                                                  |
| -------------- | ---------------------------------------------------------------------------- |
| **Start Date** | The dialog will not show before this date. Leave blank to show immediately.  |
| **End Date**   | The dialog will stop showing on this date. Leave blank to show indefinitely. |

Start date is inclusive (shows on that day). End date is exclusive (stops showing as of midnight on that date).

### Dialog Width

Sets the maximum width of the popup. Use the unit selector to choose from `px`, `%`, `em`, `rem`, `vw`, or `vh`. Leave blank to use the default width.

### Display Frequency

| Option               | Description                                                                             |
| -------------------- | --------------------------------------------------------------------------------------- |
| **Only Show Once**   | Shows until the visitor closes it or follows a link in it, then stays away for the rest of the browser session. Without cookie consent, shows on the first page of the visit only (see below). |
| **Show Every Visit** | Shows every time the visitor loads a qualifying page.                                   |

### Page Scope

| Option                 | Description                                                        |
| ---------------------- | ------------------------------------------------------------------ |
| **Show On All Pages**  | Dialog appears on every page of the site.                          |
| **Show On Some Pages** | Dialog only appears on pages matching the path patterns you enter. |

When **Show On Some Pages** is selected, two additional options appear:

**Page Path Patterns** — Enter one URL path per line. You can use `*` as a wildcard.

Examples:

```
/about
/locations/*
/menu/*/dinner
*
```

**Hide On Matching Paths** — When checked, the logic is reversed: the dialog shows on every page _except_ the ones that match your patterns. Useful for excluding a single page while showing everywhere else.

### Show Close Icon

When enabled, an X button is always visible in the top corner of the popup.

When disabled, the X button is hidden from view but is still present in the page for keyboard users. Keyboard users can press Tab to reveal and activate it at any time.

### Delay Before Opening

Number of seconds to wait before the popup appears after the page loads. Default is `0` (opens immediately).

---

## Ordering Multiple Dialogs

If you have more than one active dialog on the same page, they will all open. To control the order, use the **Order** field in each dialog's settings (under the **Page** tab in the sidebar). Lower numbers appear first.

---

## Accessibility

Easy Dialogs is built with keyboard and screen reader users in mind:

- When a dialog opens, keyboard focus moves into the popup automatically.
- The close button is always reachable by pressing Tab, even when it is visually hidden.
- When a dialog closes, focus returns to wherever it was before the popup appeared.
- Pressing Escape closes the dialog.
- Animations are turned off for visitors who prefer reduced motion.
- Screen readers will announce the dialog using the post title as the accessible label.

### Cookiebot banner

While a Cookiebot banner is showing, dialogs open in the space above the banner, so visitors can use the banner and the dialog in either order. The overlay covers the page but not the banner. Focus stays where it is until the cookie choice is made, then moves to the dialog. Once a visitor has made their choice, dialogs open as normal modals.

### Cookie consent

On sites with Cookiebot, nothing is stored or tracked without consent:

| Cookiebot category | Allowed | Declined or not chosen yet |
| ------------------ | ------- | -------------------------- |
| **Preferences** | "Only Show Once" is remembered in the browser | Nothing is stored. "Only Show Once" dialogs show on the first page of the visit only, based on the referrer. A blank referrer counts as a new visit. |
| **Statistics** | Events go to the `dataLayer` | Declined: no events. Not chosen yet: events wait in page memory and are sent if the visitor accepts on that page. |

"Show Every Visit" dialogs always show. If consent is withdrawn, saved data is deleted. Sites without Cookiebot have no consent to check, so everything is allowed.

---

## Tips

- **Test your path patterns** by checking the URL in your browser and copying just the path (the part after your domain name, e.g. `/about-us`).
- **Trailing slashes** are handled automatically — `/about` and `/about/` are treated the same.
- **Content is flexible** — any block that works on a page works inside a dialog, including buttons, forms, images, and galleries.
- **Dialogs do not slow down the page** — frontend assets are only loaded on pages where at least one active dialog matches.

---

## Developer Notes

### Requirements

- WordPress 6.9.4 or higher
- PHP 8.2 or higher

### File Structure

```
easy-dialogs/
├── easy-dialogs.php          # Plugin bootstrap
├── src/
│   ├── php/
│   │   ├── Plugin.php        # Singleton, hooks
│   │   ├── PostType.php      # Post type registration and access hardening
│   │   ├── Meta.php          # Post meta registration (REST-exposed)
│   │   ├── Editor.php        # Block editor asset enqueue
│   │   ├── FrontendRenderer.php  # Dialog query, filtering, and HTML output
│   │   └── PathMatcher.php   # Glob-style URL path matching
│   ├── js/
│   │   ├── editor.js         # Block editor sidebar panel
│   │   └── frontend.js       # Dialog open/close, focus, session storage, dataLayer
│   └── scss/
│       ├── frontend.scss     # Dialog styles (entry)
│       ├── _dialog.scss      # Dialog component styles
│       ├── _variables.scss   # SCSS variables
│       └── editor.scss       # Editor sidebar styles
└── dist/                     # Compiled assets (committed)
```

### Build Commands

```bash
npm install       # Install dependencies
npm start         # Watch mode (development)
npm run build     # Production build
```

### Post Meta Keys

| Constant                | Key                                   | Type                      | Default  |
| ----------------------- | ------------------------------------- | ------------------------- | -------- |
| `Meta::START_DATE`      | `_easy_dialog_start_date`             | string (YYYY-MM-DD)       | `''`     |
| `Meta::END_DATE`        | `_easy_dialog_end_date`               | string (YYYY-MM-DD)       | `''`     |
| `Meta::WIDTH`           | `_easy_dialog_width`                  | string (value + unit)     | `''`     |
| `Meta::FREQUENCY`       | `_easy_dialog_frequency`              | `once` or `always`        | `always` |
| `Meta::PAGE_SCOPE`      | `_easy_dialog_page_scope`             | `all` or `some`           | `all`    |
| `Meta::PAGE_PATHS`      | `_easy_dialog_page_paths`             | newline-separated strings | `''`     |
| `Meta::EXCLUDE_PATHS`   | `_easy_dialog_exclude_matching_paths` | boolean                   | `false`  |
| `Meta::SHOW_CLOSE_ICON` | `_easy_dialog_show_close_icon`        | boolean                   | `true`   |
| `Meta::DELAY_SECONDS`   | `_easy_dialog_delay_seconds`          | integer                   | `0`      |

### Session Storage

With Preferences consent, show-once tracking is stored in `sessionStorage` with the key format `easy-dialog-seen-{postId}`. The value is the number of times the dialog has been shown in the current browser session. `easy-dialog-seen-{postId}-done` is set once the visitor closes the dialog or follows a link in it, and is what `Only Show Once` checks. State clears automatically when the visitor closes the browser tab/window.

### dataLayer Events

If `window.dataLayer` is present (e.g. Google Tag Manager is active), and the visitor has allowed Statistics, the plugin pushes these events with non-PII metadata:

| Event                    | When                                                                                          |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| `easy_dialog_open`       | Dialog is shown to the visitor                                                                |
| `easy_dialog_close`      | Visitor closes the dialog (includes `close_reason`: `close-button`, `backdrop`, or `dismiss`) |
| `easy_dialog_interacted` | Visitor clicks a link or button in the dialog (includes `interaction_type`, `interaction_text`) |
| `easy_dialog_suppressed` | Dialog was skipped (includes `suppression_reason`: `session_show_once` or `continuing_visit`) |

All events include: `plugin`, `dialog_id`, `dialog_frequency`, `dialog_delay_seconds`, `dialog_show_count`.

### WP Rocket

The plugin keeps its own stylesheet out of Remove Unused CSS through the `rocket_rucss_external_exclusions` filter, so no WP Rocket setting is needed. This doesn't cover the CSS of the blocks inside a dialog. If Remove Unused CSS is on, clear the used CSS when a dialog starts showing.

It also keeps its script out of Delay JavaScript Execution through `rocket_delay_js_exclusions`, so dialogs open without waiting for the visitor to interact.

### Path Matching

`PathMatcher::matches(string $path, string $pattern)` uses glob-style matching:

- `*` matches any sequence of characters including `/`
- Bare `*` matches all paths
- Patterns and request paths are both normalized (trailing slash stripped, double slashes collapsed)
- Matching is case-insensitive
