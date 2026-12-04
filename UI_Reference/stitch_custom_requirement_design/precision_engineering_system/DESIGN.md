---
name: Precision Engineering System
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#393939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1b1b1c'
  surface-container: '#202020'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353535'
  on-surface: '#e5e2e1'
  on-surface-variant: '#c2c6d8'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#303030'
  outline: '#8c90a1'
  outline-variant: '#424656'
  surface-tint: '#b3c5ff'
  primary: '#b3c5ff'
  on-primary: '#002b75'
  primary-container: '#0066ff'
  on-primary-container: '#f8f7ff'
  inverse-primary: '#0054d6'
  secondary: '#4edea3'
  on-secondary: '#003824'
  secondary-container: '#00a572'
  on-secondary-container: '#00311f'
  tertiary: '#ffb59d'
  on-tertiary: '#5d1900'
  tertiary-container: '#cc4204'
  on-tertiary-container: '#fff6f4'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#dae1ff'
  primary-fixed-dim: '#b3c5ff'
  on-primary-fixed: '#001849'
  on-primary-fixed-variant: '#003fa4'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdbd0'
  tertiary-fixed-dim: '#ffb59d'
  on-tertiary-fixed: '#390c00'
  on-tertiary-fixed-variant: '#832600'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353535'
typography:
  headline-sm:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-mono:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  ui-action:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 16px
spacing:
  unit: 4px
  sidebar-width: 240px
  toolbar-width: 48px
  gutter: 8px
  panel-padding: 12px
  input-height: 28px
---

## Brand & Style

This design system is built for a professional-grade sign-making environment where precision and utility are paramount. The brand personality is technical, reliable, and unobtrusive, ensuring the user's creative work remains the focal point of the interface.

The aesthetic leans heavily into **Minimalism** and **Modern Corporate** styles, drawing inspiration from high-end CAD and vector design software. It prioritizes information density and functional clarity over decorative flair. The emotional response should be one of confidence and control—providing a "pro-tool" feel that emphasizes accuracy, systematic organization, and a distraction-free workspace.

## Colors

The palette is engineered to support long hours of focused work. While the design system supports both light and dark modes, the **dark mode** is the primary reference for professional desktop usage to reduce eye strain.

- **Primary:** A vibrant "Electric Blue" used exclusively for active states, selection handles, and primary actions. It must remain highly legible against both dark and light surfaces.
- **Neutral/Surface:** A sophisticated range of cool grays. Surfaces use a layered approach: the darkest gray for the canvas background, slightly lighter for sidebars, and a subtle contrast for floating panels.
- **Accent/Success:** A "Precision Teal" is used for secondary indicators, such as "Ready for Print" statuses or valid measurement markers.
- **Borders:** A strictly defined scale of subtle grays ensures structural separation without adding visual noise.

## Typography

The typography system is built for legibility at small sizes. **Inter** serves as the primary UI face due to its exceptional x-height and clarity in dense layouts. **JetBrains Mono** is introduced for technical readouts, coordinates, and measurement inputs to reinforce the "engineered" feel.

- **Scale:** The type scale is compact. Standard UI text is set at 13px, with labels dropping to 11px to maximize vertical space in sidebars.
- **Weight:** Use `Medium (500)` for labels and buttons to ensure they stand out against neutral backgrounds. `SemiBold (600)` is reserved for panel headers.
- **Letter Spacing:** Headlines use a slight negative tracking for a tighter, more professional look, while mono-spaced labels use positive tracking for immediate scannability.

## Layout & Spacing

The layout follows a **Fixed-Fluid hybrid model** typical of professional desktop suites. 
- **Fixed Elements:** Left-hand toolbars and right-hand property inspectors occupy fixed widths (240px) to provide a stable workspace.
- **Fluid Element:** The central viewport (the "Canvas") expands to fill all remaining space.
- **Rhythm:** A strict 4px grid governs all spacing. Components like inputs and buttons use a condensed height (28px) to allow more controls to be visible above the fold.
- **Margins:** Use 12px padding for internal panel content to balance density with breathing room.

## Elevation & Depth

This system avoids heavy drop shadows in favor of **Tonal Layers** and **Low-Contrast Outlines**. Depth is communicated through value shifts:
- **Level 0 (Canvas):** The deepest layer, typically the darkest or lightest neutral.
- **Level 1 (Sidebars/Top Bar):** Slightly elevated through a 1px border. No shadow.
- **Level 2 (Panels/Modals):** Floating elements use a very tight, 4px blur shadow with 20% opacity to suggest they are "above" the workspace.
- **Active State:** Selected items or active input fields are highlighted with a 1px primary-colored stroke rather than a glow.

## Shapes

The shape language is **Sharp**. A 0px border radius is applied to all primary containers, buttons, and input fields to communicate precision and technical rigor. 

Subtle rounding (2px) may be used only for internal "soft" elements like color swatches or status pips to differentiate them from structural UI components. This creates a clear distinction between the "frame" of the software and the "content" within it.

## Components

- **Buttons:** Use a "Segmented" approach for tool groups (e.g., alignment: left, center, right). Active segments receive a neutral-inverted background or a primary stroke.
- **Inputs:** Compact fields with a 1px border. Units (px, in, mm) are displayed as right-aligned mono-spaced labels inside the field.
- **Cards (Layers):** Collapsible, flat containers with no padding on the sides to maximize horizontal space. Use chevron icons for nesting. Hover states should trigger a subtle background highlight.
- **Color Swatches:** Small, square tiles. Selected swatches are indicated by a high-contrast white or black "inner-ring" stroke.
- **Tooltips:** Immediate, no-delay tooltips with a dark neutral background and 11px mono-spaced text, displaying the tool name and its keyboard shortcut (e.g., "Move [V]").
- **Handles:** 6x6px square handles on the canvas for object manipulation, filled with the primary color and a 1px white stroke for visibility on any background.