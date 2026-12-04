# Contrast Lab

Live: https://ac-contrast-lab.pages.dev

A WCAG colour contrast checker. Pick a text colour and a background and it:

- scores the pair against AA, AA Large, AAA, AAA Large and the 3:1 UI minimum
- suggests the nearest text colour (same hue, different lightness) that passes AA or AAA
- checks every pair in a palette of up to 10 colours at once
- previews everything as people with protanopia, deuteranopia or tritanopia see it (Machado et al. 2009)
- keeps the state in the URL, so a link shares the exact palette

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Magic UI and React Bits components.

## Run it

```bash
npm install
npm run dev
```
