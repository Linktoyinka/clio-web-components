# Clio Web Components (concept)

A small design-system starter for Clio: design tokens plus six accessible Web Components
(button, text field, select, dialog, toast, data table) in Clio's look. They work the same in
a server-rendered Rails view, a Turbo frame and a React screen.

The docs site includes a worked **Matters example**: a matter list with filters, a sortable
and selectable table, a New matter dialog and toasts, built only from the kit.

Concept by Abdullahi Afolabi. Not affiliated with Clio. All matters, clients and people in
the samples are fictional.

## Why Web Components for a Rails and TypeScript company

- **One library for every rendering path.** ERB views, Turbo frames, Stimulus controllers and
  React islands all render the same `<clio-button>`. There is no React package plus an ERB
  partial library drifting apart.
- **Forms stay plain forms.** The fields are form-associated custom elements
  (`ElementInternals`). A `form_with` form submits them natively; `required`, `pattern` and
  `type="email"` checks run in the browser; strong params do not change. A submit button
  sends its `name` and `value` as the submitter, so `params[:commit]` works.
- **Themed with CSS, not rebuilds.** Every colour, size, radius, focus ring and shadow is a CSS
  custom property (`--clio-*`) that the components read through their shadow roots. The
  Tailwind v4 theme maps to the same tokens, so Tailwind markup and components agree.
- **Typed and documented from source.** Strict TypeScript, and a generated
  `custom-elements.json` that editors use for autocomplete and that the docs API tables are
  built from.

## What is in the box

- `<clio-button>`: primary, secondary, danger; loading (keeps focus, ignores clicks); link
  with `href`; submit and reset with name and value.
- `<clio-text-field>`: label, hint and error wired with `aria-describedby`; native
  validation; an `error` attribute for Rails model errors; errors show after a change or a
  submit, not while typing.
- `<clio-select>`: a styled native select that reads light-DOM `<option>` and `<optgroup>`,
  so `options_for_select` output drops in; a placeholder makes `required` work.
- `<clio-dialog>`: native modal `<dialog>`, focus trap, Escape, focus return, labelled by its
  heading; a cancelable `clio-request-close` protects unsaved work.
- `<clio-toast>`: one polite live region; auto-dismiss that pauses on hover and focus; errors
  stay; children render a Rails flash.
- `<clio-data-table>`: a real `<table>`; sortable headers with `aria-sort`; row selection with
  select-all; empty and loading states; JSON attributes for server templates.

Events: `clio-sort`, `clio-selection-change`, `clio-open`, `clio-close`, `clio-request-close`,
`clio-toast-show`, `clio-toast-dismiss`, `clio-toast-action`, plus native `input` and `change`
from the fields.

## Use it from Rails

```ruby
# config/importmap.rb (after copying dist-lib/ to vendor/javascript/clio-web-components/)
pin "clio-web-components", to: "clio-web-components/clio.js"
pin_all_from "vendor/javascript/clio-web-components/chunks", under: "clio-web-components/chunks"
```

```erb
<%# layout %>
<%= stylesheet_link_tag "clio-web-components/tokens" %>
<%= javascript_importmap_tags %>
<script type="module">import "clio-web-components"</script>

<%# app/views/matters/_form.html.erb %>
<%= form_with model: @matter do |f| %>
  <clio-text-field label="Client" name="matter[client_name]" required
    value="<%= @matter.client_name %>"
    error="<%= @matter.errors.full_messages_for(:client_name).first %>"></clio-text-field>
  <clio-select label="Practice area" name="matter[practice_area_id]" placeholder="Choose one" required>
    <%= options_from_collection_for_select(PracticeArea.order(:name), :id, :name, @matter.practice_area_id) %>
  </clio-select>
  <clio-button type="submit" name="commit" value="create">Create matter</clio-button>
<% end %>
```

Theme with plain CSS, for example `:root { --clio-color-primary: #0b6e4f; }`. With
tailwindcss-rails v4, import `tokens.css` and `tailwind.css` after `@import "tailwindcss"`, and
utilities such as `bg-primary` and `text-text-muted` come from the same tokens.

The fields can only submit once the script has registered them, so load the bundle in the
`<head>`.

## Use it from React

React 19 sets props on custom elements as properties and binds `on<event>` props to DOM
events of that exact name, so no wrapper is needed:

```tsx
<clio-data-table
  label="Matters"
  selectable
  columns={columns}
  rows={matters}
  selected={selected}
  onclio-selection-change={(e) => setSelected(e.detail.selected)}
/>
```

`docs/src/react/clio-jsx.d.ts` adds the tags to `JSX.IntrinsicElements`. On React 18, wrap
the elements with `@lit/react`.

## Stack

- Lit 3 and strict TypeScript. Shadow DOM with real `<button>`, `<input>`, `<select>`,
  `<dialog>` and `<table>` inside, so behaviour comes from the platform.
- Vite library mode: `dist-lib/clio.js` registers everything; `button.js`, `text-field.js`,
  `select.js`, `dialog.js`, `toast.js` and `data-table.js` register one each. Lit is in a
  shared chunk (about 8 kB gzipped). `tokens.css`, `tailwind.css` and `custom-elements.json`
  ship alongside.
- Tailwind CSS v4 for the docs site, themed only from the tokens (the default palette is
  removed).
- Inter, self-hosted through Fontsource with `font-display: swap`, stands in for Clio's
  proprietary Facility typeface.

## Run it

Node 24.

```sh
npm install
npm run dev          # docs on http://localhost:4700
npm run build        # dist-lib/ (library + manifest) and dist/ (docs, deployed to Vercel)
npm run preview      # serves dist/ on http://localhost:4701
```

## Test it

```sh
npm run lint && npm run typecheck && npm run format:check
npm test                                   # Vitest: token checks in Node, components in headless Chrome
npm run build && PW_CHANNEL=chrome npm run test:e2e   # Playwright + axe, desktop and mobile
```

Component tests run in real Chrome (Vitest browser mode) because Shadow DOM, focus and form
association are exactly what simulated DOMs get wrong. Neither suite needs Playwright's own
Chromium download: they use the installed Chrome (Vitest does by default; set
`PW_CHANNEL=chromium` in CI to use the bundled browser instead).

## Layout

```
src/tokens/        tokens.css (the source of truth), tailwind.css (Tailwind v4 theme)
src/core/          base field class, focus helpers, shared styles
src/components/    one folder per element, with its browser tests
tests/             token tests and fixtures
docs/              docs site (Vite multi-page); docs/plugin builds API tables from the manifest
e2e/               Playwright and axe
```
