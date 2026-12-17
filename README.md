# Prem Singh — mobile profile and portfolio

Public websites: https://premsinghsodha7.github.io/ and https://premsinghsodha7.github.io/portfolio.html

Static HTML, CSS and JavaScript. No build step or server secrets. Serve the repository root with a static web server for local development. GitHub Pages publishes main from the repository root.

## Content sources

- Professional experience is based on the supplied Prem Singh resume; no numeric experience claims.
- Profile identity: custom PS monogram. No personal photo is republished.
- Organization logos: public GitHub avatars for the upstream repositories linked in the contribution sections. They identify projects, not employers or endorsements.
- Pull requests: twelve direct upstream links, verified 4 November 2026. Initial states are stored in data/contributions.json. The browser can refresh badges from GitHub's public API with a 15-minute session cache; on failure the verified snapshot remains.
- Articles: DEV public API for prem_singh_1997, with direct article links.
- Projects: public premsinghsodha7 repositories and project screenshots. RoamlyKMP uses its repository vector preview. All showcased apps are personal demos, not client deliverables.
- Manrope font: Google Fonts, SIL Open Font License included in assets/Manrope-OFL.txt.

## Maintenance

Changes go through a pull request to the protected main branch. No bypass permissions are needed. Contribution status refresh is browser-side and does not require a token. The initial fallback should be re-verified when editing contribution content.

## Validation

Both pages checked at desktop and mobile viewport widths. Project filters, menu open/close, local links, fragment targets, image paths, image loading and JavaScript syntax checked. These checks do not constitute device testing of the showcased mobile apps.

## Cinematic introduction

The social hub and portfolio use original procedural 3D scenes inspired by the mood and scroll-driven visual storytelling in https://www.youtube.com/watch?v=ghBdhOGh-sQ. No video imagery, copy, or product models are reused. The scene is generated with Three.js 0.180.0, self-hosted in vendor/ with its MIT license. It uses native page scrolling, pointer-responsive rotation, a motion pause control, reduced-motion support, visibility-aware rendering and a CSS fallback when WebGL is unavailable. No personal photo is included.
