/* ==========================================================================
   Worth-It Calculator
   Vanilla ES6 state machine — no eval, left-to-right (immediate) evaluation,
   so `5 + 5 * 2 =` yields 20 as specified in AGENTS.md.
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Config
     ------------------------------------------------------------------------ */

  const CONFIG = {
    maxDigits: 12,        // max digits the user can type
    precision: 12,        // significant digits kept after arithmetic
    exponentThreshold: 1e12,
    tinyThreshold: 1e-9,
    exponentDigits: 6,
    errorText: "Error"
  };

  const OP_SYMBOLS = {
    "+": "+",
    "-": "−",
    "*": "×",
    "/": "÷"
  };

  /* ------------------------------------------------------------------------
     Element references
     ------------------------------------------------------------------------ */

  const els = {
    display: document.getElementById("display"),
    expression: document.getElementById("expression"),
    value: document.getElementById("value"),
    keypad: document.getElementById("keypad")
  };

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */

  function createInitialState() {
    return {
      input: "0",        // what is currently on the display
      accumulator: null, // number, result of the pending left-hand side
      pendingOp: null,   // "+" | "-" | "*" | "/" | null
      overwrite: true,   // next digit replaces `input` instead of appending
      lastOp: null,      // for repeated "="
      lastOperand: null,
      error: false
    };
  }

  const state = createInitialState();

  function reset() {
    Object.assign(state, createInitialState());
  }

  function enterError() {
    state.error = true;
    state.input = CONFIG.errorText;
    state.accumulator = null;
    state.pendingOp = null;
    state.lastOp = null;
    state.lastOperand = null;
    state.overwrite = true;
  }

  /* ------------------------------------------------------------------------
     Pure helpers
     ------------------------------------------------------------------------ */

  function toNumber(text) {
    const value = parseFloat(text);
    return Number.isFinite(value) ? value : 0;
  }

  function countDigits(text) {
    return (text.match(/\d/g) || []).length;
  }

  /**
   * The only place arithmetic happens. Returns { ok, value }.
   */
  function compute(a, op, b) {
    let value;

    switch (op) {
      case "+":
        value = a + b;
        break;
      case "-":
        value = a - b;
        break;
      case "*":
        value = a * b;
        break;
      case "/":
        if (b === 0) {
          return { ok: false, value: 0 };
        }
        value = a / b;
        break;
      default:
        return { ok: false, value: 0 };
    }

    return Number.isFinite(value) ? { ok: true, value } : { ok: false, value: 0 };
  }

  /**
   * Turn a raw number into a display-safe string:
   * absorbs float noise, trims zeros, falls back to exponential notation.
   */
  function format(number) {
    if (!Number.isFinite(number)) {
      return CONFIG.errorText;
    }

    let rounded = parseFloat(number.toPrecision(CONFIG.precision));
    if (Object.is(rounded, -0)) {
      rounded = 0;
    }

    const abs = Math.abs(rounded);
    const isHuge = abs >= CONFIG.exponentThreshold;
    const isTiny = abs !== 0 && abs < CONFIG.tinyThreshold;

    if (isHuge || isTiny) {
      return rounded
        .toExponential(CONFIG.exponentDigits)
        .replace(/\.?0+e/, "e");
    }

    return String(rounded);
  }

  /* ------------------------------------------------------------------------
     Transitions
     ------------------------------------------------------------------------ */

  function inputDigit(digit) {
    if (state.error) {
      reset();
    }

    if (state.overwrite) {
      state.input = digit;
      state.overwrite = false;
      return;
    }

    // Kill leading zeros: "0" + "7" -> "7"
    if (state.input === "0") {
      state.input = digit;
      return;
    }

    if (countDigits(state.input) >= CONFIG.maxDigits) {
      return;
    }

    state.input += digit;
  }

  function inputDecimal() {
    if (state.error) {
      reset();
    }

    if (state.overwrite) {
      state.input = "0.";
      state.overwrite = false;
      return;
    }

    if (state.input.includes(".")) {
      return;
    }

    if (countDigits(state.input) >= CONFIG.maxDigits) {
      return;
    }

    state.input += ".";
  }

  function chooseOperator(op) {
    if (state.error) {
      return;
    }

    if (state.pendingOp !== null) {
      if (!state.overwrite) {
        const result = compute(state.accumulator, state.pendingOp, toNumber(state.input));
        if (!result.ok) {
          enterError();
          return;
        }
        state.accumulator = result.value;
        state.input = format(result.value);
      }
      // If overwrite is set, the user just pressed two operators in a row:
      // replace the pending operator instead of evaluating anything.
    } else {
      state.accumulator = toNumber(state.input);
    }

    state.pendingOp = op;
    state.overwrite = true;
    state.lastOp = null;
    state.lastOperand = null;
  }

  function equals() {
    if (state.error) {
      return;
    }

    if (state.pendingOp !== null) {
      // "5 + =" reuses the accumulator as the right-hand side.
      const rhs = state.overwrite ? state.accumulator : toNumber(state.input);
      const result = compute(state.accumulator, state.pendingOp, rhs);

      if (!result.ok) {
        enterError();
        return;
      }

      state.lastOp = state.pendingOp;
      state.lastOperand = rhs;
      state.accumulator = null;
      state.pendingOp = null;
      state.input = format(result.value);
      state.overwrite = true;
      return;
    }

    // Repeated "=": apply the last operation again.
    if (state.lastOp !== null) {
      const result = compute(toNumber(state.input), state.lastOp, state.lastOperand);
      if (!result.ok) {
        enterError();
        return;
      }
      state.input = format(result.value);
      state.overwrite = true;
    }
  }

  function backspace() {
    if (state.error) {
      reset();
      return;
    }

    if (state.overwrite) {
      state.input = "0";
      state.overwrite = true;
      return;
    }

    state.input = state.input.slice(0, -1);

    if (state.input === "" || state.input === "-") {
      state.input = "0";
      state.overwrite = true;
    }
  }

  /* ------------------------------------------------------------------------
     Render
     ------------------------------------------------------------------------ */

  function render() {
    const text = state.error ? CONFIG.errorText : state.input;

    els.value.textContent = text;
    els.value.classList.toggle("display__value--long", text.length > 9);

    els.expression.textContent =
      !state.error && state.pendingOp !== null
        ? format(state.accumulator) + " " + OP_SYMBOLS[state.pendingOp]
        : "";

    els.display.classList.toggle("display--error", state.error);

    // Keep the newest digits visible when the value is wider than the display.
    els.value.scrollLeft = els.value.scrollWidth;
  }

  /* ------------------------------------------------------------------------
     Dispatch
     ------------------------------------------------------------------------ */

  function dispatch(action, value) {
    switch (action) {
      case "digit":
        inputDigit(value);
        break;
      case "decimal":
        inputDecimal();
        break;
      case "operator":
        chooseOperator(value);
        break;
      case "equals":
        equals();
        break;
      case "clear":
        reset();
        break;
      case "backspace":
        backspace();
        break;
      default:
        return false;
    }

    render();
    return true;
  }

  /* ------------------------------------------------------------------------
     Input wiring
     ------------------------------------------------------------------------ */

  els.keypad.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) {
      return;
    }
    dispatch(button.dataset.action, button.dataset.value);
  });

  const KEY_MAP = {
    "+": ["operator", "+"],
    "-": ["operator", "-"],
    "*": ["operator", "*"],
    "x": ["operator", "*"],
    "X": ["operator", "*"],
    "/": ["operator", "/"],
    "=": ["equals"],
    "Enter": ["equals"],
    "Escape": ["clear"],
    "c": ["clear"],
    "C": ["clear"],
    "Delete": ["clear"],
    "Backspace": ["backspace"],
    ".": ["decimal"]
  };

  function flash(action, value) {
    const selector =
      value === undefined
        ? '[data-action="' + action + '"]'
        : '[data-action="' + action + '"][data-value="' + value + '"]';
    const button = els.keypad.querySelector(selector);
    if (button) {
      button.classList.add("is-pressed");
    }
  }

  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented) {
      return;
    }

    // Never hijack modifier shortcuts or typing inside form fields.
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
    ) {
      return;
    }

    let binding = KEY_MAP[event.key];
    if (!binding && /^\d$/.test(event.key)) {
      binding = ["digit", event.key];
    }
    if (!binding) {
      return;
    }

    // A focused button already handles Enter natively (click).
    if (event.key === "Enter" && target instanceof HTMLButtonElement) {
      return;
    }

    event.preventDefault();
    dispatch(binding[0], binding[1]);
    flash(binding[0], binding[1]);
  });

  document.addEventListener("keyup", function () {
    const pressed = els.keypad.querySelectorAll(".is-pressed");
    pressed.forEach(function (button) {
      button.classList.remove("is-pressed");
    });
  });

  // Start from a clean render.
  render();
})();
