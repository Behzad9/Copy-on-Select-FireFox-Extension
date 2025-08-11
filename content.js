(() => {
  const BTN_ID = "cos-copy-btn";
  const OFFSET = 8;
  let btn;
  let hideTimer = null;
  let lastSelectionText = "";
  let lastSelectionRect = null;

  function ensureButton() {
    if (btn) return btn;
    btn = document.createElement("button");
    btn.id = BTN_ID;
    btn.type = "button";
    btn.textContent = "Copy";
    btn.setAttribute("aria-label", "Copy selection");
    const swallow = (e) => { e.preventDefault(); e.stopPropagation(); };
    btn.addEventListener("mousedown", swallow, true);
    btn.addEventListener("mouseup", swallow, true);
    btn.addEventListener("click", onCopyClick, { passive: false });
    document.documentElement.appendChild(btn);
    return btn;
  }

  function onCopyClick(e) {
    e.preventDefault();
    e.stopPropagation();
    const live = getSelectionData();
    const text = (lastSelectionText && lastSelectionText.trim())
      ? lastSelectionText
      : (live && live.text ? live.text : "");
    if (!text) { hideButton(); return; }
    copyText(text).then(flashCopied).catch(flashCopied);
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return; }
    catch (_){ try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly","");
      ta.style.position="fixed"; ta.style.top="-10000px"; ta.style.left="-10000px";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    } catch(e){} }
  }

  function flashCopied() {
    if (!btn) return;
    const old = btn.textContent;
    btn.classList.add("cos-copied"); btn.textContent = "Copied";
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { btn.classList.remove("cos-copied"); btn.textContent = old; hideButton(); }, 900);
  }

  function updateButtonPosition() {
    const info = getSelectionData();
    if (!info || !info.text) { hideButton(); lastSelectionText=""; lastSelectionRect=null; return; }
    lastSelectionText = info.text; lastSelectionRect = info.rect; showButtonNear(info.rect);
  }

  function showButtonNear(targetRect) {
    const b = ensureButton();
    b.style.display = "block"; b.style.visibility = "hidden";
    b.style.top = "0px"; b.style.left = "0px";
    const btnRect = b.getBoundingClientRect();
    let top = targetRect.bottom + OFFSET;
    let left = targetRect.right + OFFSET;
    const vw = window.innerWidth, vh = window.innerHeight;
    if (left + btnRect.width > vw - 4) left = Math.max(4, targetRect.left - btnRect.width - OFFSET);
    if (top + btnRect.height > vh - 4) top = Math.max(4, targetRect.top - btnRect.height - OFFSET);
    b.style.top = `${Math.round(top)}px`; b.style.left = `${Math.round(left)}px`; b.style.visibility = "visible";
  }

  function hideButton() {
    if (!btn) return;
    btn.style.display = "none"; btn.style.visibility = "hidden";
    btn.style.top = "-9999px"; btn.style.left = "-9999px";
  }

  function getSelectionData() {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
      const text = sel.toString().trim();
      if (text) {
        const range = sel.getRangeAt(0);
        const rects = range.getClientRects();
        let rect = range.getBoundingClientRect();
        for (let i = rects.length - 1; i >= 0; i--) { const r = rects[i]; if (r.width || r.height) { rect = r; break; } }
        return { text, rect };
      }
    }
    const el = document.activeElement;
    if (el && (el.tagName === "TEXTAREA" || isCopyableInput(el))) {
      const start = el.selectionStart, end = el.selectionEnd;
      if (typeof start === "number" && typeof end === "number" && end > start) {
        const text = el.value.slice(start, end);
        if (text && text.trim()) {
          const rect = el.getBoundingClientRect();
          const corner = { top: rect.top, right: rect.right, bottom: rect.top, left: rect.right, width: 0, height: 0 };
          return { text, rect: corner };
        }
      }
    }
    return null;
  }

  function isCopyableInput(el) {
    if (el.tagName !== "INPUT") return false;
    const type = (el.getAttribute("type") || "text").toLowerCase();
    if (type === "password" || type === "hidden") return false;
    return ["text", "search", "url", "tel", "email", "number"].includes(type);
  }

  // Immediate updates so selection is cached before any click
  document.addEventListener("selectionchange", updateButtonPosition, true);
  document.addEventListener("mouseup", updateButtonPosition, true);
  document.addEventListener("keyup", updateButtonPosition, true);
  document.addEventListener("touchend", updateButtonPosition, true);

  window.addEventListener("scroll", hideButton, true);
  window.addEventListener("resize", hideButton, true);
  window.addEventListener("blur", hideButton, true);
})();
