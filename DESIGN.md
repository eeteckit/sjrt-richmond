# Design System Strategy: Kinetic Neon

## 1. Overview & Creative North Star
The Creative North Star for this design system is **"The Electric Athlete."** 

Unlike standard fitness applications that rely on flat grids and sterile whites, this system is built to mimic the high-velocity, precision-based nature of competitive jump rope. It captures the "blur" of the rope and the "pop" of the neon lights against a Richmond night. We break the traditional template look by using **Asymmetric Kinetic Energy**—layouts where elements overlap, type breaks out of containers, and depth is used to simulate the three-dimensional space of a swinging rope. This is an editorial-first approach to athletic performance; it should feel less like a utility and more like a high-end digital program for an elite sports team.

## 2. Colors & Atmospheric Depth
Our palette is rooted in the high contrast between the deep Virginia night and the electric current of a neon jump rope.

*   **The "No-Line" Rule:** To maintain a premium, seamless aesthetic, 1px solid borders are strictly prohibited for defining sections. Structure is created through **Chroma-Shifting**. Use `surface-container-low` (#111415) sections against a `background` (#0c0f10) base. If you need to separate content, do it through value shifts, not strokes.
*   **Surface Hierarchy & Nesting:** Think of the UI as "The Layered Arena."
    *   **Base:** `surface-dim` (#0c0f10)
    *   **Raised Content:** `surface-container` (#171a1b)
    *   **Interactive Cards:** `surface-container-high` (#1c2022)
    *   **Active Overlays:** `surface-container-highest` (#222628)
*   **The "Glass & Gradient" Rule:** To replicate the glow seen in the SJRT logo, floating elements must use **Glassmorphism**. Apply `surface-variant` (#222628) at 60% opacity with a 20px backdrop blur.
*   **Signature Textures:** Use linear gradients for primary actions. A transition from `primary` (#81ecff) to `primary-container` (#00e3fd) creates a sense of "moving light" that flat colors cannot replicate.

## 3. Typography: Precision & Velocity
The typography strategy pairings reflect the balance of "Movement" and "Metric."

*   **Display & Headlines (Space Grotesk):** This is our "Precision" face. Its geometric, slightly technical feel mirrors the exactness required for jump rope choreography. Use `display-lg` (3.5rem) with tight letter-spacing (-0.02em) to create bold, editorial impact.
*   **Body & Titles (Lexend):** Designed for readability at speed. Use `body-lg` for athlete bios and team history.
*   **Editorial Expression:** Break the grid by allowing `headline-lg` text to overlap the edge of images or containers, treated with the `primary` cyan glow, creating a sense of 3D depth.

## 4. Elevation & Depth: Tonal Layering
We move away from the "shadow-on-white" paradigm to an "inner-glow-on-dark" philosophy.

*   **The Layering Principle:** Instead of standard shadows, stack your containers. Place a `surface-container-lowest` (#000000) card inside a `surface-container-low` (#111415) wrapper to create a "recessed" look, or the inverse to create a "lift."
*   **Ambient Shadows:** For floating elements, use a shadow color derived from `on-surface` (#e7e8e9) at 5% opacity with a blur radius of 40px. This creates an atmospheric "haze" rather than a hard shadow.
*   **The "Ghost Border" Fallback:** If a boundary is required for accessibility, use the `outline-variant` (#454849) token at **15% opacity**. It should be felt, not seen.
*   **Neon Diffusion:** For primary CTAs, apply a drop-shadow using the `primary` (#81ecff) color at 30% opacity with a 15px blur to simulate the SJRT logo's neon aura.

## 5. Components: Engineered for Performance

### Buttons (The "Pulse" Variants)
*   **Primary:** Background: Gradient (`primary` to `primary-container`). Typography: `on-primary` (#005762), bold. Shape: `md` (0.375rem). Add a subtle outer glow on hover.
*   **Secondary:** Background: Transparent. Border: `outline-variant` at 20%. Typography: `primary`.
*   **Tertiary:** Background: `surface-container-highest`. Typography: `white`.

### Cards & Lists (The "Frictionless" Grid)
*   **Cards:** No dividers. Use `surface-container-low` and `xl` (0.75rem) roundedness. Content within cards should be separated by intentional white space (e.g., 24px increments) rather than lines.
*   **Lists:** Leading elements (like athlete avatars) should have a `primary` glow ring.

### Inputs & Interaction
*   **Input Fields:** `surface-container-lowest` backgrounds. On focus, the border doesn't just change color; it emits a `primary` neon pulse.
*   **Chips:** Use `full` (9999px) roundedness. "Active" chips use the `tertiary` (#6db5ff) token to signify a secondary state of energy.

### Custom Component: The "Velocity Tracker"
A horizontal scrolling progress bar for workout or routine completion, using a `primary` cyan glow that grows in intensity as the user nears 100%.

## 6. Do’s and Don’ts

### Do:
*   **Do** use asymmetrical layouts where imagery "breaks" the container edges.
*   **Do** use high-contrast typography (e.g., `display-lg` right next to `body-sm`) for an editorial look.
*   **Do** lean into the "Cyan on Black" aesthetic—it is the team's visual DNA.

### Don't:
*   **Don't** use 100% opaque borders or dividers. It kills the "neon" atmosphere.
*   **Don't** use standard "Material Blue." Only use the `primary` (#81ecff) turquoise/cyan.
*   **Don't** use sharp corners. The `DEFAULT` (0.25rem) or `md` (0.375rem) roundedness is required to mimic the fluid curve of a jump rope.
*   **Don't** crowd the interface. The "Electric Athlete" needs room to move; use generous margins.