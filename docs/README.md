# Study Guide

Study Guide is a lightweight, browser-based dashboard for organizing study material across seven subjects. The home page provides a quick overview of subjects and lesson progress, while each subject has its own page with lesson navigation and content sections.

The project is built with plain HTML, CSS, and JavaScript. It does not require a package manager, build step, or backend service.

## Project Structure

```text
Study_Guide/
|-- index.html             # Dashboard and entry point
|-- coding.html            # Coding lessons
|-- computing.html         # Computing lessons
|-- contemporary.html      # Contemporary subject lessons
|-- math.html              # Math lessons
|-- purposive.html         # Purposive Communication lessons
|-- rizal.html             # Rizal lessons
|-- social.html            # Social Issues and Professions lessons
|-- README.md              # Project overview and usage notes
|-- css/
|   `-- style.css          # Shared theme tokens and page styles
`-- js/
    `-- app.js             # Greeting, countdown, and theme behavior
```

## Pages

### Dashboard: `index.html`

The dashboard is the starting page and links to all seven subject pages. Its interface includes:

- A sticky app bar with the Study Guide brand, subject links, a palette icon button, and a dark-mode button.
- A greeting that changes to morning, afternoon, or evening based on the visitor's local time.
- Three overview panels: an exam countdown, a resume-studying reminder for Rizal, and a study streak.
- A responsive subject grid. Each subject link shows an icon, a lesson-progress summary, and a progress bar.

The progress figures and resume/streak text are currently written directly in the HTML. They are display summaries and are not calculated from the lesson pages or saved study activity.

### Subject pages

Each subject has a separate HTML page. The pages share a common structure:

- The app bar links back to the dashboard and across the subjects.
- An active subject link indicates the current page.
- A lesson navigation area links to sections on the same page using anchors such as `#lesson-1`.
- The main content area contains the subject heading and lesson sections.

Current subjects and content status:

| Page | Subject | Current content |
| --- | --- | --- |
| `coding.html` | Coding | Three lesson sections with placeholder text. |
| `computing.html` | Computing | Three lesson sections with placeholder text. |
| `contemporary.html` | Contemporary | Three lesson sections with placeholder text. |
| `math.html` | Math | Three lesson sections with placeholder text. |
| `purposive.html` | Purposive Communication | Three lesson sections with placeholder text. |
| `rizal.html` | Rizal | Three lesson sections with placeholder text. |
| `social.html` | Social Issues and Professions | Three topic outlines covering business ethics, privacy and security, and information technology in business. Note-taking placeholders remain in each section. |

The lesson counts displayed on the dashboard do not currently match the number of lesson sections on every subject page. Update the dashboard summaries when lesson content or progress changes.

## UI Details

### Design System: `css/style.css`

The dashboard uses a Material 3-inspired tonal palette. CSS custom properties switch when the root element has `data-theme="dark"`.

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `--primary` | `#6750a4` | `#d0bcff` | Progress fills and focus outlines |
| `--on-primary` | `#ffffff` | `#381e72` | Text/icons on primary |
| `--primary-container` | `#eaddff` | `#4f378b` | Countdown panel and subject icon backgrounds |
| `--on-primary-container` | `#21005d` | `#eaddff` | Content on primary containers |
| `--surface` | `#fdf7ff` | `#141218` | Page and app-bar background |
| `--on-surface` | `#1d1b20` | `#e6e0e9` | Main text |
| `--surface-container-lowest` | `#ffffff` | `#0f0d13` | Lowest surface layer; available for use |
| `--surface-container-low` | `#f7f2fa` | `#1d1b20` | Subject-card background |
| `--surface-container` | `#f3edf7` | `#211f26` | Standard statistic-card background |
| `--surface-container-high` | `#ece6f0` | `#2b2930` | Hover surface for links and cards |
| `--surface-container-highest` | `#e6e0e9` | `#36343b` | Subject progress-track background |
| `--on-surface-variant` | `#49454f` | `#cac4d0` | Supporting and secondary text |
| `--outline-variant` | `#cac4d0` | `#49454f` | App-bar bottom divider |

Cards use `--radius-card: 20px`. The global layout uses border-box sizing, a minimum page width of 320px, Roboto with Arial fallback, and a 1.5 line-height. The dashboard imports Roboto from Google Fonts; the subject pages currently use the stylesheet's fallback because they do not include that font request.

### App Bar and Navigation

- `.top-app-bar` is sticky at the top with a 64px minimum height, a surface-colored background, and a 1px outline-variant bottom border.
- `.brand` is 1.25rem, medium weight, and does not wrap.
- `.subject-nav` is a horizontally arranged set of subject links. Each link has 0.5rem by 0.85rem padding, a 100px radius, and a high-surface hover background. The row can scroll horizontally if its contents do not fit; its scrollbar is hidden.
- `.icon-btn` controls are 40px circles with 24px SVG icons. Their hover background uses the high surface color.
- Keyboard focus on links and buttons receives a 3px primary outline with a 3px offset.

The dashboard's palette button currently has no JavaScript behavior; it is an icon-only placeholder. The adjacent dark-mode button is functional. Subject pages also contain a menu button, but no sidebar toggle behavior is implemented.

### Dashboard Layout

- `.dashboard-main` is centered with a maximum width of 1120px, a desktop width of `min(100% - 3rem, 1120px)`, and 3rem top margin.
- The hero greeting is 3rem at desktop with regular weight and 1.2 line-height. Supporting copy is 1.125rem and uses the on-surface-variant color.
- `.quick-stats` uses three equal columns and 1.25rem gaps. Statistic panels have a minimum height of 156px, 1.5rem padding, and 20px corners. The countdown panel uses primary-container colors; the other two use the standard surface-container color.
- Statistic labels and descriptions use supporting text colors. Values are 1.75rem, medium weight, and may wrap to avoid overflow.
- The subject grid uses auto-filling columns with a 260px minimum and 1.25rem gaps. Each linked card has a 188px minimum height, 1.5rem padding, and a low-surface background. On hover it moves up 2px and changes to the high-surface color.
- Subject icons occupy a fixed 48px square with 12px corners and primary-container colors. Each subject card has an absolute 4px progress track along its bottom edge, with a primary-colored fill.
- Subject cards expose progress values to assistive technology through `role="progressbar"`, accessible labels, and `aria-valuenow` values.

### Responsive and Motion Rules

- At widths of 768px and below, the app-bar subject links are hidden, app-bar padding is reduced, and the dashboard uses 1rem side gutters with a 2.5rem top margin.
- At widths of 640px and below, the greeting reduces to 2.25rem, statistic panels stack in one column, their minimum height becomes 132px, and grid gaps tighten to 0.875rem.
- Hover, color, and progress changes use short CSS transitions. Users with `prefers-reduced-motion: reduce` receive near-instant transitions.

The subject pages include sidebar and lesson-navigation markup, but this stylesheet does not currently define the subject-page layout, sidebar presentation, or mobile sidebar behavior. The responsive app-bar rule does apply to those pages and hides their subject-link row at 768px and below.

## JavaScript: `js/app.js`

The script is loaded with `defer` on every page and registers its behavior after `DOMContentLoaded`:

- **Greeting:** Looks for `#greeting`. If present, it uses the visitor's local hour: before 12:00 is “Good Morning!”, from 12:00 to before 18:00 is “Good Afternoon!”, and 18:00 onward is “Good Evening!”.
- **Countdown:** Looks for `#countdown` and targets October 28, 2026 using the browser's local date/time. It calculates whole days with `Math.floor`, updates immediately, and schedules another update hourly. When the target timestamp has passed, it displays `Exam Day!` and returns without further changes. As the target date is now in the past, that is the current dashboard label.
- **Theme initialization:** Reads `localStorage.theme`, defaulting to `light`, then sets the document root's `data-theme` attribute and updates the icon.
- **Theme toggle:** Clicking `.theme-toggle` switches between `light` and `dark`, updates the root attribute and button SVG, and saves the new value to localStorage. The preference is shared by all pages in the same browser origin.

The greeting and countdown logic safely does nothing on pages without their matching IDs. The theme logic runs on every page because each page has a `.theme-toggle` button. The script does not implement a palette chooser, sidebar menu, study-session tracking, or dynamic lesson progress.

## Running the Site

Open `index.html` in a modern browser. No installation or build command is needed. The dashboard requests the Roboto font from Google Fonts; if the font cannot be loaded, the browser falls back to Arial.

## Adding or Editing Lessons

1. Open the subject page you want to update, such as `math.html`.
2. Replace the placeholder inside a `.lesson-section` with the lesson notes, headings, lists, examples, or other HTML content.
3. Keep each section's `id` aligned with its lesson navigation link. For example, `href="#lesson-2"` should point to an element with `id="lesson-2"`.
4. If lessons are added or removed, update the subject's progress summary and progress-bar width in `index.html` so the dashboard remains accurate.

## Changing the Theme

Edit the CSS custom properties near the beginning of `css/style.css` to change the light or dark palette. The theme toggle switches between the `:root` values and the `[data-theme="dark"]` values. The saved choice is applied by `app.js` when a page loads.