# DESIGN.md — Personal Portfolio
## Visual Identity: Red & Black Split Flat Design

### 1. Creative Direction

Create a premium personal portfolio for a Systems Engineer and Full-Stack Developer.

Visual concept: SPLIT FLAT MOTION DESIGN.

The website should combine:
- Split-screen compositions.
- Bold editorial typography.
- Flat geometric shapes.
- Asymmetric layouts.
- Strong red and black contrast.
- Smooth scroll-based animations.
- Creative transitions.
- Minimalist but expressive interfaces.

The visual identity must feel bold, experimental, modern and professional.

Avoid generic developer templates.

### 2. Color Palette

Primary colors:

| Token | Color |
|---|---|
| Background | #0A0A0A |
| Surface | #171717 |
| Surface Secondary | #222222 |
| Primary Red | #E32636 |
| Bright Red | #FF4545 |
| White | #F5F5F5 |
| Muted | #A3A3A3 |
| Border | #333333 |

Light mode:

| Token | Color |
|---|---|
| Background | #F5F5F5 |
| Surface | #FFFFFF |
| Primary Red | #D71920 |
| Text | #111111 |
| Muted | #666666 |
| Border | #DDDDDD |

Red is the main brand accent. Use it strategically.

### 3. Typography

Recommended fonts:
- Headings: Space Grotesk.
- Body: Inter.
- Technical labels: JetBrains Mono.

Use oversized headings, strong weight contrasts and carefully controlled line heights.

Hero typography should be expressive and memorable.

### 4. Split Flat Layout

The core design language must use divided compositions.

Desktop:
- 50/50 split-screen sections.
- Asymmetric 60/40 layouts.
- Full-width color blocks.
- Contrasting black and red surfaces.
- Overlapping geometric elements.
- Strong negative space.

Mobile:
- Convert split layouts into vertical compositions.
- Maintain visual hierarchy.
- Preserve the contrast between sections.
- Avoid horizontal scrolling.

### 5. Hero Section

Create a visually striking split-screen hero.

LEFT:
- Availability indicator.
- Large headline:
  "I BUILD DIGITAL EXPERIENCES."
- Short introduction.
- CTA buttons: Explore Projects / Contact Me.
- Social media links.

RIGHT:
- Abstract geometric composition.
- Large typography or monogram.
- Red and black contrasting blocks.
- Animated decorative elements.
- Optional portrait placeholder.

The hero should feel like a creative digital identity, not a conventional resume.

### 6. Navigation

Minimal navigation with:
- Personal monogram.
- Home.
- About.
- Projects.
- Experience.
- Contact.
- Manual theme switch.

Use a subtle active section indicator.

### 7. About Section

Use a split composition:
- One side: professional biography.
- Other side: technical philosophy and approach.

Use red typographic accents and oversized section numbers.

### 8. Skills

Organize skills into:
- Backend.
- Frontend.
- Databases.
- DevOps and Tools.

Technologies:
Python, Django, FastAPI, React, Vue.js, JavaScript, PostgreSQL, Supabase, Docker, Git and Tailwind CSS.

Use typographic lists and modular flat elements instead of progress bars.

### 9. Projects

Projects must be the visual centerpiece.

Use asymmetric layouts and large project previews.

Initial projects:
- PEVLYN.
- Clínica Daniel Rivera.
- AtmosferaSafe.
- IngeniaLink.

Each project should contain:
- Name.
- Description.
- Category.
- Technology stack.
- Visual preview.
- Repository or live link when available.

Use different card proportions to avoid repetitive grids.

### 10. Animation System

Animation is a fundamental part of the design.

Implement:

A. Hero entrance:
- Headline reveals line by line.
- Red geometric blocks slide into position.
- Subtle opacity transitions.
- Staggered introduction of buttons and metadata.

B. Scroll animations:
- Sections reveal progressively.
- Text enters with subtle vertical movement.
- Project previews reveal through clip-path transitions.
- Decorative geometric elements move subtly.

C. Split transitions:
- Use opposing movement directions for adjacent content.
- Use red and black panels that slide or reveal content.
- Create transitions between visual sections without obstructing navigation.

D. Hover interactions:
- Project cards subtly shift.
- Red accent lines expand.
- Buttons have smooth color transitions.
- Links display animated indicators.

E. Navigation:
- Smooth scrolling.
- Animated active indicators.
- Subtle menu transitions on mobile.

Use Framer Motion or Motion where appropriate.

Use Intersection Observer when useful.

Respect prefers-reduced-motion.

Avoid excessive parallax, constant movement and distracting effects.

### 11. Theme System

Implement a manual light/dark mode toggle.

Dark mode is the default visual experience.

The theme switch must be functional and preserve the selected theme between visits.

Both themes must maintain the red and black brand identity.

### 12. Responsive Design

Support:
- Desktop: 1440px+.
- Laptop: 1024px.
- Tablet: 768px.
- Mobile: 320px–767px.

Ensure readable text, adequate touch targets and no horizontal overflow.

### 13. Technical Architecture

Preferred stack:
- React.
- TypeScript.
- Tailwind CSS.
- Motion / Framer Motion.
- Lucide Icons.

Use:
- Reusable components.
- Centralized project data.
- Design tokens.
- Modular sections.
- Semantic HTML.

### 14. Final Quality Standard

The final website must feel like an independent creative developer brand.

It should be:
- Bold.
- Premium.
- Minimalist.
- Technological.
- Dynamic.
- Memorable.

Core principle:

BLACK CREATES THE STRUCTURE.
RED CREATES THE IDENTITY.
MOTION CREATES THE EXPERIENCE.