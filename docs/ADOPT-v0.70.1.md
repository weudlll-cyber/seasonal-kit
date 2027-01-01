# Adoption list for kit v0.70.1

Released 2027-01-01 (K370). v0.70.1 adds options to the `Panel` block and changes nothing else a game has taken: every
option's default is the Panel of v0.70.0, so a game that takes none of them sees no change. The tag is `v0.70.1`, a
merge commit of `master`; the code it ships is the release branch's last code commit named under "Final head" below.
This page is complete for the website to work from alone: what to take, the code to write for each option, what to
delete, what to check.

The source is the website's Step A inventory, `docs/PANEL-INVENTORY-v0.70.0.md` on the website's pull request #192
(read through GitHub, read only): ten needs the Panel did not meet, each with a file and line.

## Start here

1. Move `@seasonal/kit` to `v0.70.1` in a pull request of its own (`pnpm add github:weudlll-cyber/seasonal-kit#v0.70.1`).
   The version changes no existing export, class, token or keyframe; `ResultFrame`, the fit and every other part are as in
   v0.70.0.
2. Per box that needs an option, pass it (below) and delete the box's own rule for the same thing in the same change.
3. A box that needs nothing new (needs 2, 5 and 10, and 1 in part) is already a `Panel` of v0.70.0: swap it as
   docs/ADOPT-v0.70.0.md says.

**Visible first** (each is a decision; anything else in a picture is a fault): a panel that takes an option below looks as
the option says, and nothing else on a screen changes. The panel's grid has one row more (the band's, empty and 0 px high
without a band), so the head, body and foot keep their place. A panel with only an `aside` (no `title`) puts the aside at the
head's end (it was at the start).

## The options, in code

```tsx
// Need 7: an opaque card, for a panel that lies over other content (a dialog's card; the dialog itself stays the site's).
<Panel title="Confirm" level={2} look="solid" foot={<button className="sk-btn">Close</button>}>…</Panel>

// Need 6: a strip from edge to edge above the head, clipped at the rounded frame. It brings its own text alternative.
<Panel title="Games" level={2} band={<img src={autumn} alt="Autumn" style={{ display: 'block', width: '100%' }} />}>…</Panel>

// Need 4: a picture or colour behind everything the panel holds; hidden from readers, takes no pointer.
<Panel title="Up next" level={2} wash={<div style={{ height: '100%', background: 'var(--my-wash)' }} />}>…</Panel>

// Need 3: the panel's own ground, a colour from the site's tokens, set on the panel (a class or a style), never as a
// `background` rule: the held-row plate and the foot shadow follow it, and a panel inside keeps its own ground.
<Panel title="Community" level={2} style={{ '--sk-panel-ground': 'var(--my-night-blue)' }}>…</Panel>

// Need 1 (the link): no title, an aside, a label; the link stands at the head's end. Make it a `sk-btn` so it is a 44 px target.
<Panel label="Next game" aside={<a className="sk-btn" href="/games">More</a>}>…</Panel>
```

A `band` or a `wash` makes the panel clip (`data-sk-clip`: `overflow: clip`, `isolation: isolate`). Where the panel's padding
is changed by the site, it sets `--sk-panel-pad` and `--sk-panel-pad-x` (named once in css/components.css), so the band and the
wash still reach the edge.

## What the website deletes

- Its own surface rules for the boxes that take `look="solid"`, `--sk-panel-ground`, `band` or `wash` (`homeBottomRow.css`,
  `LandingPage.css`, `GamesPage.css`, `base.css`, as the table names them), in the same change; nothing old stays beside it.
- The `h2`/`p` margin rule of need 2 once the box is a Panel.
- Stays the site's: the overlay position of the "more" link (need 1), the dialog's focus trap and layer (need 7), the form's
  rules (8), the rows' folding (9), the grid around the cards (5, 10).

## What to check

The kit's showcase has each form: `?screen=bench&recording=panel-solid|panel-band|panel-wash|panel-ground|panel-more` with
`&frame=plain`, at 1280 x 630 and 1279 x 663 (ratio 1.5) and 412 x 915 (2.625), at a 16 and a 32 px root font, light and dark
(`showcase/panelOptions.spec.ts`). A site proves its own box against the same windows.

## The ten needs

| #   | The need (website file:line)                                                                                                                                                        | What the kit does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Where it is proven                                                                                                                                                         |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | The "more" link outside the flow at the box's first content line (`LandingPage.css:143-151`, used at `homeCards.jsx:96, 170`, `HomePollCard.jsx:59`)                                | **Met by what the Panel has; the overlay stays the site's.** A `Panel` with no `title`, an `aside` and a `label` is a head with only the link: no heading, the link at the head's end (`.sk-panel-head > .sk-panel-aside:only-child`, built for this: the head's `space-between` put a lone link at the start). The site's own position (a `calc()` against its own padding, drawn over the first content line) is the site's layout and stays there: a head row above the content changes the box's look | `Panel.test.tsx` "is a head with only an aside"; `tests/game-options-css.test.ts`; `showcase/panelOptions.spec.ts` (form `more`, 12 windows); form `panel-more`            |
| 2   | No heading level and the heading margins removed (`homeCards.jsx:92, 167, 296, 310`, `NextCallCard.jsx:31`, `HomePollCard.jsx:55`, `CommunityCard.jsx:68`, `LandingPage.css:83-86`) | **Met, nothing built.** A panel with no `title` takes `label` (no heading, no level needed) and `aria-label` names a titled one by another name (K364). The heading margins are the kit's own at zero (`.sk-panel-title { margin: 0 }`); the site's `h2`/`p` margin rule is no longer needed once the box is a Panel                                                                                                                                                                                      | `Panel.test.tsx` "is named by its label and has no head…", K364's `gameOptions.test.tsx`                                                                                   |
| 3   | The community box's own night-blue surface (`homeBottomRow.css:12-16, 100`)                                                                                                         | **Built: the token `--sk-panel-ground`.** Set on one panel (a class or a style) it is that panel's ground; the panel's held-row plate and foot shadow follow it. It is registered not inherited, so a panel inside keeps its own ground. The colour itself (night blue) stays the site's token                                                                                                                                                                                                            | `tests/game-options-css.test.ts`; `showcase/panelOptions.spec.ts` (form `ground`: the outer panel is not the card's ground, the inner is the inset's); form `panel-ground` |
| 4   | A wash image behind the box (`LandingPage.css:71-73, 80, 89-112`)                                                                                                                   | **Built: `wash`.** A node laid behind everything the panel holds; the panel clips at its rounded frame (`data-sk-clip`), isolates, and the wash is `aria-hidden` and takes no pointer                                                                                                                                                                                                                                                                                                                     | `Panel.test.tsx`; `showcase/panelOptions.spec.ts` (form `wash`: fills the padding box, `z-index: -1`, isolated); form `panel-wash`                                         |
| 5   | Box sizes in a grid (`LandingPage.css:75`, `homeBottomRow.css:187`)                                                                                                                 | **Met, nothing built.** `className`, `style` and `ref` reach the section, so the grid placement is the site's own class on the Panel. A placement option would be a second way to do what a class does                                                                                                                                                                                                                                                                                                    | `Panel.test.tsx` "passes the section its own attributes and class"                                                                                                         |
| 6   | A band edge to edge (`pages/GamesPage.jsx:49-57`, `GamesPage.css:19-26`)                                                                                                            | **Built: `band`.** A strip above the head that reaches the panel's frame at the top and at both sides, whatever the padding is (`--sk-panel-pad`, `--sk-panel-pad-x`, named once in `components.css`), clipped at the rounded frame                                                                                                                                                                                                                                                                       | `showcase/panelOptions.spec.ts` (form `band`: the band's edges equal the padding box's, within 1 px, at three windows and both root fonts); form `panel-band`              |
| 7   | A solid dialog card (`RecordingConsent.jsx:21`, `DeviceRequestPrompt.jsx:67`, `RecoveryOffer.jsx:36`, `base.css:72-74`)                                                             | **Built: `look="solid"`** (an opaque ground). The dialog itself (focus trap, Escape, the layer) stays the site's: there is no `Dialog` block (K367)                                                                                                                                                                                                                                                                                                                                                       | `Panel.test.tsx`; `tests/game-options-css.test.ts`; `showcase/panelOptions.spec.ts` (form `solid`: alpha 1); form `panel-solid`                                            |
| 8   | A form as a card (`CallForm.jsx:64`, `AdminEmbeddingPage.jsx:55`)                                                                                                                   | **The site's, with the reason:** a `<form>` is the element and the `.form` rules (maximum width, gaps) belong to the form. A `Panel` around the form (`look="card"`) is possible today; the kit builds no `as="form"`, so one cause (a section) stays                                                                                                                                                                                                                                                     | —                                                                                                                                                                          |
| 9   | Collapsing rows (`Disclosure.jsx`)                                                                                                                                                  | **The site's:** the Panel does not fold open and shut; the rows use the kit's `useDisclosure` already                                                                                                                                                                                                                                                                                                                                                                                                     | —                                                                                                                                                                          |
| 10  | Settings groups as cards side by side (`admin/admin.css:121-129`)                                                                                                                   | **Met, nothing built:** the Panel is the card, the grid stays the site's                                                                                                                                                                                                                                                                                                                                                                                                                                  | —                                                                                                                                                                          |

Built: 4 options (3 `--sk-panel-ground`, 4 `wash`, 6 `band`, 7 `solid`) and one rule the need 1 showed (the lone
aside at the head's end). Met with nothing built: 1 (in part), 2, 5, 10. The site's own, with the reason: 8, 9 and
the overlay position of 1.

## Final head

The release branch's last code commit is `a8f0e953e1635576e219303ae6a945593427fc1f` (`package.json` 0.70.1); the delivery proof in docs/DELIVERY.md
ran on it, and the commits after it change docs only. The tag `v0.70.1` is on the merge commit of pull request #242.

## What did not change

`Ranking`, `Podium`, `ScrollBox`, the held row, the fit, `ResultFrame` and every other export are as v0.70.0. The
panel's grid has one row more (the band's, empty and 0 px high without a band), so the head, body and foot keep
their place.
