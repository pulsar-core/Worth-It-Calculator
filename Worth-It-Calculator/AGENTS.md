# Project: Worth-It Calculator

## Stack
Plain HTML5, CSS3, vanilla ES6 JavaScript. No frameworks, no build step, no React, no Tailwind.

## Critical Rules
- **Logic First:** The calculator must handle chained operations (e.g., 5 + 5 * 2 = 20). Do NOT use `eval()` for security and accuracy; write a proper state machine or parser.
- **Styling:** All colors must be defined as CSS variables in `:root`. Use a modern dark mode theme with a grid layout for the buttons. Make it mobile-first and responsive.
- **Accessibility:** Use semantic HTML. Every button must have an `aria-label` or clear text. Keyboard support (typing numbers, Enter for equals, Esc for clear) is mandatory.
- **Error Handling:** Handle "Divide by Zero" gracefully (show "Error" on screen, do not crash). Limit input length to prevent screen overflow.

## Workflow
- Write your plan before executing code.
- Update `script.js` to be modular and clean.