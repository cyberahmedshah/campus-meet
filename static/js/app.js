// Campus Circle interactions. Everything here is frontend-only until the backend takes over.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* Toast */
  const tEl = $("#toast"); let tt;
  const toast = m => { if (!tEl) return; tEl.textContent = m; tEl.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => tEl.classList.remove("show"), 2200); };
  const copyLink = () => { (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).catch(() => {}); toast("Link copied"); };

  /* Clicks: menus, likes, comments, share, RSVP, follow, filters, password, dialogs */
  document.addEventListener("click", e => {
    const t = e.target, hit = s => t.closest(s);
    const mb = hit("[data-menu]");
    $$(".menu").forEach(m => { if (!mb || m.previousElementSibling !== mb) m.hidden = true; });
    if (mb) { const m = mb.nextElementSibling; m.hidden = !m.hidden; return; }
    let el;
    if ((el = hit("[data-toast]"))) toast(el.dataset.toast);
    else if (hit("[data-share]")) copyLink();
    else if ((el = hit("[data-like]"))) {
      const on = el.getAttribute("aria-pressed") !== "true", n = $("span", el);
      el.setAttribute("aria-pressed", on); n.textContent = +n.textContent + (on ? 1 : -1);
    } else if ((el = hit("[data-comment]"))) {
      const cm = $(".cm", hit(".post")); cm.hidden = !cm.hidden; if (!cm.hidden) $("input", cm).focus();
    } else if ((el = hit("[data-rsvp]"))) {
      const on = !el.classList.contains("on"); setRsvp(el, on); store.set("rsvp:" + el.dataset.rsvp, on ? "1" : "0");
      toast(on ? "You're going" : "RSVP removed");
    } else if ((el = hit("[data-follow]"))) {
      const on = !el.classList.contains("on"); el.classList.toggle("on", on); el.textContent = on ? el.dataset.on : el.dataset.off;
    } else if ((el = hit("[data-filter]"))) {
      $$("[data-filter]").forEach(c => c.classList.toggle("on", c === el));
      $$("[data-cat]").forEach(c => c.hidden = el.dataset.filter !== "All" && c.dataset.cat !== el.dataset.filter);
    } else if ((el = hit("[data-pw]"))) {
      const i = el.previousElementSibling, show = i.type === "password"; i.type = show ? "text" : "password"; el.textContent = show ? "Hide" : "Show";
    } else if ((el = hit("[data-open]"))) $("#" + el.dataset.open).showModal();
    else if (hit("[data-close]")) hit("dialog").close();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") $$(".menu").forEach(m => m.hidden = true); });

  /* RSVP (remembered in this browser) */
  function setRsvp(btn, on) {
    btn.classList.toggle("on", on); btn.textContent = on ? "You're going" : "RSVP";
    $(".going-n", btn.parentElement).textContent = +btn.dataset.going + (on ? 1 : 0);
  }
  $$("[data-rsvp]").forEach(b => setRsvp(b, store.get("rsvp:" + b.dataset.rsvp) === "1"));

  /* Comments (added on screen only) */
  document.addEventListener("submit", e => {
    const f = e.target; if (!f.matches(".cm-form")) return; e.preventDefault();
    const i = $("input", f), v = i.value.trim(); if (!v) return;
    const li = document.createElement("li"), b = document.createElement("b");
    b.textContent = "You "; li.append(b, v); $("ul", f.parentElement).append(li); i.value = "";
    const c = $("[data-comment] span", f.closest(".post")); c.textContent = +c.textContent + 1;
  });

  /* Search on Discover */
  const search = $("[data-search]");
  if (search) search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase(); let shown = 0;
    $$("[data-q]").forEach(el => { el.hidden = !el.dataset.q.includes(q); if (!el.hidden) shown++; });
    $("#noRes").hidden = shown > 0;
  });

  /* Form validation and loading state */
  document.addEventListener("submit", e => {
    const f = e.target; if (!f.matches("[data-validate]")) return; let ok = true;
    $$("input[required],select[required]", f).forEach(i => {
      const fld = i.closest(".field"), er = fld && $(".err", fld); let m = "";
      if (!i.value.trim()) m = i.dataset.msg || "This field is required.";
      else if (i.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value)) m = "Enter a valid email address.";
      else if (i.type === "password" && i.minLength > 0 && i.value.length < i.minLength) m = "Use at least " + i.minLength + " characters.";
      if (er) er.textContent = m; if (fld) fld.classList.toggle("bad", !!m); if (m) ok = false;
    });
    if (!ok) { e.preventDefault(); const b = $(".field.bad input,.field.bad select", f); if (b) b.focus(); return; }
    const btn = $("[data-load]", f); if (btn) btn.classList.add("loading");
  });
  addEventListener("pageshow", () => $$(".btn.loading").forEach(b => b.classList.remove("loading")));

  /* Six-box verification code */
  const codes = $("[data-codes]");
  if (codes) {
    const ins = $$("input", codes), val = $("#codeVal"), f = codes.closest("form"), sync = () => val.value = ins.map(i => i.value).join("");
    ins.forEach((i, k) => {
      i.addEventListener("input", () => {
        i.value = i.value.replace(/\D/g, "").slice(-1); sync();
        if (i.value && ins[k + 1]) ins[k + 1].focus(); if (val.value.length === 6) f.requestSubmit();
      });
      i.addEventListener("keydown", e => {
        if (e.key === "Backspace" && !i.value && ins[k - 1]) { ins[k - 1].focus(); ins[k - 1].value = ""; sync(); }
        if (e.key === "ArrowLeft" && ins[k - 1]) ins[k - 1].focus(); if (e.key === "ArrowRight" && ins[k + 1]) ins[k + 1].focus();
      });
      i.addEventListener("paste", e => {
        const d = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, 6); if (!d) return; e.preventDefault();
        ins.forEach((x, n) => x.value = d[n] || ""); sync(); ins[Math.min(d.length, 5)].focus(); if (d.length === 6) f.requestSubmit();
      });
    });
    f.addEventListener("submit", e => {
      sync();
      if (val.value.length !== 6) { e.preventDefault(); $("#codeErr").textContent = "Enter all 6 digits."; (ins.find(i => !i.value) || ins[0]).focus(); }
      else $("#codeBtn").classList.add("loading");
    });
    ins[0].focus();
  }

  /* Create post: live preview */
  const pText = $("#pText");
  if (pText) {
    const img = $("#pImage"), pt = $("#pvText"), pi = $("#pvImg"), btn = $("#publish"), rm = $("#removeImg");
    const upd = () => {
      const v = pText.value.trim(); pt.textContent = v || "Your post will look like this."; pt.classList.toggle("ph", !v);
      $("#count").textContent = 500 - pText.value.length; btn.disabled = !(v || img.files.length);
    };
    pText.addEventListener("input", upd);
    img.addEventListener("change", () => {
      const f = img.files[0]; if (!f) return;
      if (f.size > 5e6) { toast("Choose an image under 5 MB"); img.value = ""; return; }
      pi.src = URL.createObjectURL(f); pi.hidden = false; rm.hidden = false; upd();
    });
    rm.addEventListener("click", () => { img.value = ""; pi.hidden = true; rm.hidden = true; upd(); });
    $("#postForm").addEventListener("submit", () => btn.classList.add("loading"));
    upd();
  }

  /* Student card step: simulated check (the real model plugs in here later) */
  const ci = $("#cardInput");
  if (ci) {
    const prev = $("#cardPrev"), im = $("#cardImg"), st = $("#cardStatus"), vb = $("#cardVerify"), go = $("#cardGo"), sk = $("#cardSkip");
    ci.addEventListener("change", () => {
      const f = ci.files[0]; if (!f) return;
      im.src = URL.createObjectURL(f); prev.hidden = false; st.textContent = "Ready to check"; st.className = "pill"; vb.disabled = false;
    });
    vb.addEventListener("click", () => {
      vb.classList.add("loading"); vb.disabled = true; st.textContent = "Checking your card";
      setTimeout(() => {
        vb.hidden = true; sk.hidden = true; go.hidden = false; st.textContent = "Pending review"; st.className = "pill warn";
        $("#cardNote").textContent = "Card received. Automatic verification is coming soon, so your card stays pending until it launches.";
      }, 1800);
    });
  }
})();