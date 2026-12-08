# OpenStudio: design

This file is the app's own design brief: what goes where, and the few choices
that are Studio's. Everything visual that is not written here (colours, type,
spacing, buttons, fields, tables, dialogs, elevation, dual human and agent mode)
comes from the Clawnify Apps design system that every build inherits. The tokens
themselves live in `src/client/styles.css`; no component file carries a raw
colour.

## Studio's choices

- **Accent: Clawnify coral**, `oklch(0.6 0.204 15.7)` with its tint and text
  steps. It marks the app's glyph in the sidebar brand row and nothing else in the
  chrome. It is never a button fill and never a focus or selection colour.
- **Action: ink.** Each screen has at most one solid ink button (Generate,
  Execute, New workflow). Everything else is a secondary button (white, raised
  edge) or a ghost.
- **Focus and selection are ink**, including the selected node on the canvas.

## Shell

`<AppNav>` from `@clawnify/app/client`, a 275px sidebar filled `sunken`:

- The brand row, "Studio" with the `sparkles` glyph, is the home link and opens
  **Generate**. On a phone it stays as the first stop of the horizontal strip, so
  there is always a way back home.
- One unlabelled group: **Workflows**. A second group, **Recent workflows**,
  appears only once a workflow exists.
- The active row is a neutral fill, not the accent.

Every screen opens with a 40px toolbar on the same line as the 40px brand row:
the title at 14px/600 with its count beside it, actions at the right. A workflow
page shows a back link to Workflows before its name.

## Screens

- **Generate**: the toolbar ("Generate" and the number of images), a grid of
  past generations on the white page, and a composer floating at the foot (one
  card with the float edge). The composer's controls are 28px selects and a
  stepper; the ink Generate button sits at the right. With no images yet the page
  says so in one line and points at the composer. When no image model is
  connected, a neutral notice above the composer says which keys to add.
- **Workflows**: one table on the white page. 32px rows separated by `rule`,
  muted sentence-case headers, the node count in tabular figures, rename by
  double-click (with a tooltip that says so), duplicate and delete as icon
  buttons with tooltips. A line under the table totals workflows and nodes.
- **Workflow**: a 260px node palette (its own 40px "Nodes" header), the toolbar
  (a Canvas / Outputs segmented control, Last run, Save, and the ink Execute),
  then either the canvas or the outputs grid.

## The canvas

The canvas is the page's sunken well with a dot grid; **the nodes are content,
not chrome**, so they are white cards with the resting edge, 12px radius and a
36px header row (glyph and name at 13px/600). Inside a node, fields follow the
app's field style at 28px and labels are 12px/500 muted, sentence case.

- Edges and handles use `border-strong`, so they read on both the well and the
  cards.
- A running node shows an `info` ring, a finished one `success`, a failed one
  `danger`. The selected node shows an ink ring.
- Controls that sit on an image (download, duplicate, delete) are 24px dark
  translucent squares with tooltips; delete turns `danger` on hover.
- The zoom controls and the node menu float with the float edge.

## States

- Empty states are a short title and a sentence, with the one action that
  moves the person forward.
- Loading draws the shape of the answer: the toolbar and grey shapes where the
  rows, the palette or the nodes will be, never a lone spinner on a blank page.
- Errors appear as a tinted strip in place, with the message the server gave.

## Dual mode

Per the platform system: `?agent` or `mode=agent` sets `data-agent`, every
control grows to a 40px target, every icon-only control is a real `<button>` with
an `aria-label`, and there is no `alert`, `confirm` or `prompt`. The person in
the dashboard and the agent in its browser drive these same screens.
