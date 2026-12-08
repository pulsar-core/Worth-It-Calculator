---
name: calculator-logic
description: Use this skill when writing or debugging the JavaScript calculator logic.
---

# Calculator Logic Rules
1. **State Management:** Maintain an object for `currentInput` (string), `previousInput` (string), and `operator` (string). 
2. **Chain Operations:** If a user presses an operator while `currentInput` and `previousInput` exist, evaluate the previous step first.
3. **Decimal Restriction:** Prevent multiple decimals in one number (e.g., "1.2.3" is invalid).
4. **Backspace:** Must remove the last character of `currentInput`. If empty, default to "0".
5. **Clear (C):** Resets all state variables back to empty/0.