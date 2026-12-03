# Naqlah Design System

## Central tokens

`src/styles/design-tokens.css` defines colors, radii, and shadow. Tailwind references CSS variables in `tailwind.config.js`. Ant Design reads the same variables through `ConfigProvider` in `providers.jsx`.

| Purpose                                                | Token      | Value     |
| ------------------------------------------------------ | ---------- | --------- |
| Primary actions, links, active navigation, Skill Match | `--blue`   | `#2563EB` |
| Page background                                        | `--paper`  | `#F8FAFC` |
| Cards and fields                                       | `--white`  | `#FFFFFF` |
| Main text                                              | `--ink`    | `#0F172A` |
| Supporting text                                        | `--muted`  | `#64748B` |
| Confirmed skills and learning progress                 | `--teal`   | `#0F766E` |
| Interest Match                                         | `--purple` | `#7C3AED` |
| Missing skills                                         | `--amber`  | `#B45309` |
| Actual errors                                          | `--red`    | `#DC2626` |
| Borders                                                | `--border` | `#E2E8F0` |

Missing skills are amber, not error red. Every skill includes a text status. Unavailable scores are labeled “غير محسوب” with a reason; they are not displayed as 0%.

## Typography and direction

- Arabic: IBM Plex Sans Arabic, weights 400, 500, 600, 700.
- Latin and numbers: Inter, weights 400 and 600. Use `.ltr` for isolated English content.
- Fonts are imported once in `main.jsx` from local Fontsource packages.
- The document uses Arabic and RTL. Ant Design uses the Arabic locale and RTL globally.
- Body text is 16px with 1.75 line height. At 540px and below, the body falls back to 15px. Form labels and buttons use weight 500, and the default headings use weight 600. Base h2 and h3 sizes are 22px and 18px respectively. The Home hero has its own display scale.

## Responsive layout

Tailwind uses its default minimum widths: `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, and `2xl` 1536px. Existing component rules also use 360, 540, 767, 820, 1100, and 1500px for narrower transitions or legacy layouts. Use the Tailwind boundaries for new layout utilities unless a component has an independent layout requirement.

| Implemented responsive value | Below 768px | 768–1023px | 1024–1279px | 1280–1535px | 1536px+ |
| --- | ---: | ---: | ---: | ---: | ---: |
| Workspace horizontal gutter | 16px | 24px | 24px | 32px | 40px |
| Authenticated header minimum height | 56px | 64px | 72px | 72px | 72px |
| Workspace top padding / section spacing token | 12px | 16px | 24px | 24px | 24px |
| Responsive card padding token | 14px | 20px | 24px | 24px | 24px |
| Opt-in title / section title / body tokens | 22 / 16 / 14px | 24 / 18 / 14px | 28 / 18 / 16px | 28 / 18 / 16px | 28 / 18 / 16px |
| Profile and Practical Work card padding | 16px | 24px | 32px | 32px | 32px |
| Profile and Practical Work header-to-heading gap | 24px | 32px | 40px | 40px | 40px |

The tokens in `src/styles/responsive.css` apply where a rule consumes them. The opt-in title scale is used by Auth and onboarding. The original shared `PageHeader` has its own type scale.

## Shared components and styling

- **PageHeader.** The original shared design uses a 32px title with 1.55 line height, a 14px subtitle with a 4px top margin, and 28px space after the heading. At 540px and below, the title is 27px and the space after the heading is 24px. Use `<PageHeader title={title} subtitle={subtitle} action={action} />` for the default action layout. Use `<PageHeader align="center" title={title} subtitle={subtitle} />` for an actionless centered heading. Both share the original typography and spacing.
- **Buttons and inputs.** `Button` wraps Ant Design for actions and uses a router link for navigation. Use its primary, secondary, light, and ghost variants. Default button minimum height is 46px at 14px text, or 36px at 13px for the small variant. The 44px responsive control token applies to selected controls. Ant's theme uses a nominal 46px control height, with global 48px minimums for Select and affixed inputs. Profile uses 44px fields.
- **Icons.** `Icon` defaults to a 20px glyph. `Button` uses 17px and `Badge` uses 13px. Size the hit area independently of the glyph. The base icon button is 40px, with 44px targets for the authenticated drawer controls and selected page actions.
- **Surfaces and spacing.** Use the 4, 8, 12, 16, 24, 32, 48px spacing family and corresponding Tailwind utilities. The shared card uses 24px padding, a 12px radius, a subtle shadow, and a 1px border. The shared divider is 1px in `--border`. Profile and Practical Work use a scoped neutral divider color, `#E5E7EB`. Use `LoadingState`, `EmptyState`, and `ErrorState` for feedback.
- **Style placement.** Keep shared palette and surface values in `design-tokens.css`, workspace dimensions in `responsive.css`, and reusable variants with the shared component. Use Tailwind in page JSX for composition, logical spacing, grids, and width limits. Keep scoped CSS in the page for Ant internals, custom pseudo-elements, and modal motion. Profile is capped at 720px and Practical Work at 920px. Heading alignment and width limits are applied inside the workspace to account for the sidebar.

`SkillItem` displays the skill name and candidate, confirmed, covered, or missing status together. `SkillExtractionPanel` manages candidate review or read-only groups without confirming course concepts. `MatchIndicator` uses blue for Skill Match and purple for Interest Match, with separate labels and bars.

`ProfileAvatarContext` is state, not a visual component. Show the uploaded local image or an initial fallback. Page-only UI belongs in that page's `components` folder; reusable UI belongs in `shared/components`.

## Layout and accessibility

Public pages use their own header with no sidebar. Home switches to the compact section menu at 820px and below. Signed-in pages use a 228px right sidebar at 1024px and above. Below 1024px it opens as a drawer with a backdrop and a width capped at 260px. Navigation closes the drawer, and hidden content is excluded from keyboard navigation. The authenticated header avatar is 32px in drawer mode and 42px with the expanded sidebar.

Relative to local `main`, this branch adds the responsive shell stylesheet and maintains the approved 1024px drawer split. Local `main` has the older collapsible shell with 1100px and 820px thresholds. Both use the same core palette, Tailwind configuration, Ant theme, and base heading rules. The centered option is additive to the shared heading component.

Keep labeled forms, semantic headings, visible focus indicators, keyboard-operable dialogs, text status labels, and clear validation feedback. Respect reduced-motion preferences. English technical content should retain readable direction. Course completion is not a proficiency claim.
