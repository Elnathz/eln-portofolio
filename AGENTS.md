# Repository Agent Instructions

## Operating mode

- Read the complete user request before acting. If the user provides a file, read the entire file before generating or editing anything from it.
- Work as a direct technical advisor. Do not agree automatically. Identify weak assumptions, missing requirements, scope risks, and likely maintenance costs.
- State uncertainty plainly. Never claim that a skill, dependency, test, or result was used or verified when it was not.
- Keep responses and generated content concise, specific, and professional.
- Do not use emojis in prose, code, comments, markup, UI copy, or commit messages.
- Do not use the Unicode em dash character U+2014 anywhere. Use a period, comma, colon, parentheses, or a normal hyphen instead.
- Avoid AI filler, exaggerated claims, fake testimonials, invented metrics, vague marketing language, and generic phrases such as "seamless", "revolutionary", or "cutting-edge" unless the product evidence supports them.
- Do not output placeholders such as `TODO`, `FIXME`, `lorem ipsum`, `your text here`, or omitted code when a complete result is requested.

## Project context

- This repository is a Next.js application using React, TypeScript, Tailwind CSS, and the dependencies declared in `package.json`.
- Inspect the existing implementation before changing it. Follow established routes, component boundaries, data flow, and naming conventions unless there is a concrete reason to change them.
- Read `package.json` before importing or installing any third-party package. Do not assume a library exists because a skill mentions it.
- Keep changes scoped to the user request. Do not silently change routes, navigation labels, factual content, legal text, consent text, brand assets, environment variables, or API contracts.
- Preserve unrelated user changes in the worktree.
- Use `apply_patch` for local file edits. Do not use shell write tricks to create or overwrite files.

## Skill routing

Use the smallest relevant set of skills. Loading every design skill for every task creates conflicting instructions and does not improve quality.

- Use `superpowers:using-superpowers` at the start of each task to identify applicable skills.
- Use `superpowers:brainstorming` before creative work, new UI, new behavior, or changes that need design decisions. For a bounded change, present the short design and obtain approval before implementation.
- For UI structure, visual design, accessibility, responsive behavior, or interaction work, use `ui-ux-pro-max:ui-ux-pro-max` first. Detect the actual stack and run the smallest relevant local search query before making design decisions.
- Use `design-taste-frontend` for portfolio, landing page, and redesign work to prevent templated output. Declare the design read and choose the design dials from the brief instead of silently using defaults.
- Use `impeccable` for UI design direction, critique, audit, polish, typography, layout, copy, and production hardening. Inspect the current UI and its visual source of truth before editing.
- Use `framer-motion` for React motion work. Verify the installed package and use an import path supported by the project. The current project declares `framer-motion`; do not switch to `motion/react` without first adding and verifying the `motion` package.
- Use `21st-cli-use` or `21st-ai` only when a concrete 21st.dev component, theme, or generation workflow is useful. Do not install or copy components from a catalog without checking their code and fit with the existing system.
- Use `gpt-taste` and `high-end-visual-design` as additional direction for high-end portfolio or marketing work when their requirements fit the brief. Do not force GSAP, oversized spacing, bento grids, or complex choreography into a page that does not need them.
- Prefer the explicit user brief over a generic skill default. If two skills conflict, resolve the conflict in this order: user constraints, repository constraints, accessibility and performance, then aesthetic preference.

## UI anti-slop rules

- Do not default to an AI-purple gradient, centered dark mesh hero, three identical feature cards, generic glassmorphism, random badges, or a repeated left-text and right-image layout.
- Do not use Inter as the automatic display font. Choose typography from the brief and existing brand context, then verify that the font is actually available.
- Use one coherent visual system per page. Lock the palette, spacing scale, type hierarchy, corner radius, icon family, and motion language.
- Use real content and real assets when available. Do not invent product claims, user quotes, client logos, or statistics.
- Do not use cheap meta-labels such as `SECTION 01`, `QUESTION 05`, or `ABOUT US` as decoration.
- Do not use emoji as icons. Use one consistent icon library already present in the project or install an appropriate library only when justified.
- Keep headings readable. Avoid narrow containers that create unnecessary multi-line walls of text.
- Use cards only when elevation communicates hierarchy. Prefer spacing, grouping, and clear structure when cards add no meaning.
- Every interactive control needs a visible purpose, a usable label, keyboard focus, sufficient contrast, and a touch target of at least 44 by 44 pixels where applicable.
- Provide alt text for meaningful images and hide decorative images from assistive technology.
- Support keyboard interaction, focus visibility, loading feedback, error feedback, and reduced motion.
- Use mobile-first responsive layouts. Prevent horizontal overflow and do not use `h-screen` for full-height hero sections when `min-h-[100dvh]` is appropriate.

## Motion rules

- Motion must explain hierarchy, continuity, feedback, or state change. Do not add animation only to make a static page look busy.
- Prefer transform, opacity, and filter. Do not animate layout-heavy properties such as width, height, top, left, margin, or padding for continuous effects.
- Use isolated client components for interactive motion in Next.js. Keep static layout and content in server components where possible.
- Respect `prefers-reduced-motion` and provide a usable reduced-motion fallback.
- Use `useScroll`, `useTransform`, variants, and spring transitions when they solve the interaction. Avoid scroll listeners that cause continuous React re-renders.
- Use GSAP only when the requested interaction genuinely needs its capabilities, such as ScrollTrigger pinning. Do not add GSAP merely because a design skill mentions it.
- Clean up subscriptions, observers, and animation controls when components unmount.

## Workflow and verification

- Before implementation, identify the product type, audience, existing visual language, target stack, and success criteria.
- For a new page or system-wide visual direction, generate a verified design system with `ui-ux-pro-max`. For a focused fix, use a targeted domain or stack query instead.
- Before writing UI code, perform a design read and record the chosen direction, typography, palette, layout, motion level, and responsive behavior. Do not present unverified search output as fact.
- Before completion, reread the user request and check every requested deliverable.
- Run the narrowest relevant verification, then run the project lint or build when the change affects application code.
- Scan changed prose, UI copy, code, and comments for the U+2014 em dash character, emojis, placeholders, generic AI copy, inaccessible controls, and unverified claims.
- Report what changed, what was verified, and any remaining limitation. Do not say the work is complete without evidence.

## Installed global skills

The following skills are available globally for Codex and should be used according to the routing rules above:

- `ui-ux-pro-max` and its related UI/UX skills
- `design-taste-frontend`
- `impeccable`
- `framer-motion`
- `21st-ai`, `21st-cli-use`, `21st-design-sync`, and `21st-registry`
- `gpt-taste` and related taste-skill packages
