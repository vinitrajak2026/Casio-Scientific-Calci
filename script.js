const exprEl = document.getElementById("expression");
const resultEl = document.getElementById("result");
const angleToggle = document.getElementById("angleToggle");
const memBadge = document.getElementById("memBadge");
const historyList = document.getElementById("historyList");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

let expression = "";
let lastAns = 0;
let memory = 0;
let isDeg = true;
let history = [];

function toAngle(value) {
  return isDeg ? (value * Math.PI) / 180 : value;
}

function fromAngle(value) {
  return isDeg ? (value * 180) / Math.PI : value;
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0 || n > 170) {
    throw new Error("Invalid factorial");
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function formatNumber(num) {
  if (!Number.isFinite(num)) return "Error";
  const rounded = Number(num.toPrecision(12));
  return String(rounded);
}

function evaluateExpression(rawExpr) {
  if (!rawExpr.trim()) return 0;

  let compiled = rawExpr
    .replace(/π/g, `(${Math.PI})`)
    .replace(/\be\b/g, `(${Math.E})`)
    .replace(/\^/g, "**")
    .replace(/(\d+(?:\.\d+)?)%/g, "($1/100)")
    .replace(/asin\(/g, "__asin(")
    .replace(/acos\(/g, "__acos(")
    .replace(/atan\(/g, "__atan(")
    .replace(/sin\(/g, "__sin(")
    .replace(/cos\(/g, "__cos(")
    .replace(/tan\(/g, "__tan(")
    .replace(/log\(/g, "Math.log10(")
    .replace(/ln\(/g, "Math.log(")
    .replace(/sqrt\(/g, "Math.sqrt(")
    .replace(/cbrt\(/g, "Math.cbrt(");

  // Balance unclosed parentheses automatically for convenience
  const openCount = (compiled.match(/\(/g) || []).length;
  const closeCount = (compiled.match(/\)/g) || []).length;
  if (openCount > closeCount) {
    compiled += ")".repeat(openCount - closeCount);
  }

  const scope = {
    __sin: (x) => Math.sin(toAngle(x)),
    __cos: (x) => Math.cos(toAngle(x)),
    __tan: (x) => Math.tan(toAngle(x)),
    __asin: (x) => fromAngle(Math.asin(x)),
    __acos: (x) => fromAngle(Math.acos(x)),
    __atan: (x) => fromAngle(Math.atan(x))
  };

  const fn = new Function(
    ...Object.keys(scope),
    `"use strict"; return (${compiled});`
  );
  const value = fn(...Object.values(scope));
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Math Error");
  }
  return value;
}

function updateUI() {
  exprEl.textContent = expression;
  if (!expression) {
    resultEl.textContent = formatNumber(lastAns);
  }
  angleToggle.textContent = isDeg ? "DEG" : "RAD";
  memBadge.hidden = memory === 0;
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = "";
  history.slice(0, 25).forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";
    li.innerHTML = `<div class="history-expr">${item.expr}</div><div class="history-val">= ${item.val}</div>`;
    li.addEventListener("click", () => {
      expression = item.expr;
      resultEl.textContent = item.val;
      exprEl.textContent = expression;
    });
    historyList.appendChild(li);
  });
}

function handleEquals() {
  try {
    const val = evaluateExpression(expression);
    const formatted = formatNumber(val);
    if (expression.trim()) {
      history.unshift({ expr: expression, val: formatted });
    }
    lastAns = val;
    resultEl.textContent = formatted;
    expression = formatted;
    exprEl.textContent = `${formatted} =`;
  } catch {
    resultEl.textContent = "Error";
  }
}

function handleAction(action) {
  switch (action) {
    case "clear":
      expression = "";
      resultEl.textContent = "0";
      exprEl.textContent = "";
      break;
    case "backspace":
      expression = expression.slice(0, -1);
      exprEl.textContent = expression;
      break;
    case "equals":
      handleEquals();
      break;
    case "ans":
      expression += String(lastAns);
      exprEl.textContent = expression;
      break;
    case "negate":
      expression = expression.startsWith("-") ? expression.slice(1) : `-(${expression || "0"})`;
      exprEl.textContent = expression;
      break;
    case "factorial": {
      try {
        const current = expression ? evaluateExpression(expression) : lastAns;
        const fact = factorial(current);
        const formatted = formatNumber(fact);
        history.unshift({ expr: `${current}!`, val: formatted });
        lastAns = fact;
        expression = formatted;
        resultEl.textContent = formatted;
        exprEl.textContent = `${current}!`;
        renderHistory();
      } catch {
        resultEl.textContent = "Error";
      }
      break;
    }
    case "mc":
      memory = 0;
      memBadge.hidden = true;
      break;
    case "mr":
      expression += String(memory);
      exprEl.textContent = expression;
      break;
    case "mplus":
      try {
        memory += evaluateExpression(expression || String(lastAns));
        memBadge.hidden = false;
      } catch {
        resultEl.textContent = "Error";
      }
      break;
    case "mminus":
      try {
        memory -= evaluateExpression(expression || String(lastAns));
        memBadge.hidden = false;
      } catch {
        resultEl.textContent = "Error";
      }
      break;
  }
}

document.querySelectorAll(".btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    if (btn.dataset.action) {
      handleAction(btn.dataset.action);
    } else if (btn.dataset.insert) {
      expression += btn.dataset.insert;
      exprEl.textContent = expression;
    }
  });
});

angleToggle.addEventListener("click", () => {
  isDeg = !isDeg;
  angleToggle.classList.toggle("active", isDeg);
  updateUI();
});

clearHistoryBtn.addEventListener("click", () => {
  history = [];
  renderHistory();
});

document.addEventListener("keydown", (e) => {
  if (e.key >= "0" && e.key <= "9" || "+-*/().^%".includes(e.key)) {
    expression += e.key;
    exprEl.textContent = expression;
  } else if (e.key === "Enter") {
    e.preventDefault();
    handleEquals();
  } else if (e.key === "Backspace") {
    handleAction("backspace");
  } else if (e.key === "Escape") {
    handleAction("clear");
  }
});

resultEl.textContent = "0";
updateUI();
