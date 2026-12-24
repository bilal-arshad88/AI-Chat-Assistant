(() => {
  const api = new URL("chat", document.currentScript.src).href;
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode: "open" }); // keeps your site's CSS out
  root.innerHTML = `
  <style>
    * { box-sizing: border-box; font: 15px/1.5 "Plus Jakarta Sans", system-ui, sans-serif; }
    button { border: 0; cursor: pointer; }
    button:disabled { opacity: .5; }
    #open, #panel { position: fixed; right: 16px; z-index: 99999; }
    #open { bottom: 16px; padding: 12px 18px; border-radius: 999px; background: #0f766e; color: #fff; }
    #panel { bottom: 16px; width: min(440px, calc(100vw - 32px)); height: min(650px, calc(100vh - 32px));
      display: flex; flex-direction: column; background: #fff; color: #111827; border-radius: 12px; box-shadow: 0 8px 30px #0003; overflow: hidden; }
    #panel[hidden], #open[hidden] { display: none; }
    header { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px 6px 22px; }
    header b { font-weight: 700; font-style: italic; color: #14284b; }
    #close { width: 36px; height: 36px; border-radius: 50%; background: #666; color: #fff; font-size: 24px; line-height: 1; }
    #scroll { flex: 1; overflow-y: auto; padding: 8px 22px; }
    .note { background: #dfeaea; border-radius: 14px; padding: 12px 10px; margin: 20px 0 28px; }
    .link { padding: 0; background: none; color: inherit; text-decoration: underline; }
    h3 { margin: 0 0 14px; font-weight: 700; }
    #chips { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
    #chips button { padding: 6px 18px; border-radius: 999px; background: #fae3d3; color: #9a4f12; }
    #log { display: flex; flex-direction: column; gap: 8px; }
    #log p { margin: 0; padding: 8px 12px; border-radius: 12px; max-width: 85%; align-self: flex-start; white-space: pre-wrap; overflow-wrap: anywhere; background: #eef2f2; }
    #log p.user { align-self: flex-end; background: #fae3d3; }
    form { display: flex; gap: 8px; padding: 12px 22px 16px; }
    input { flex: 1; min-width: 0; padding: 9px 22px; font-size: 16px; border: 1px solid #d1d5db; border-radius: 999px; }
    #send { width: 42px; height: 42px; border-radius: 50%; background: #0f766e; color: #fff; font-size: 22px; line-height: 1; }
  </style>
  <div id="panel" hidden role="dialog" aria-label="AI dental assistant">
    <header><span>Ask our <b>AI assistant</b></span><button id="close" aria-label="Close chat">×</button></header>
    <div id="scroll">
      <div>Hello! 👋<br>I’m your digital dental assistant, ready to answer your questions.</div>
      <div class="note">For an answer about your own teeth, <button class="link" data-q="I want to book a Complete Examination.">book a Complete Examination</button> and ask our experienced dental team. Your smile, our passion!</div>
      <h3>Popular suggestions</h3>
      <div id="chips">
        <button data-q="Tell me about Digital Smile Design.">Digital Smile Design</button>
        <button data-q="I want to book an appointment.">I want to book an appointment.</button>
        <button data-q="Acute toothache – what do I do?">Acute toothache – what do I do?</button>
        <button data-q="I want to change my time.">I want to change my time.</button>
        <button data-q="Where can I find prices?">Where can I find prices?</button>
      </div>
      <div id="log" aria-live="polite"></div>
    </div>
    <form><input aria-label="Your message" placeholder="Your message.." maxlength="2000"><button id="send" aria-label="Send">→</button></form>
  </div>
  <button id="open" aria-expanded="false">Chat with us</button>`;

  const $ = s => root.querySelector(s);
  const panel = $("#panel"), open = $("#open"), box = $("#scroll"), log = $("#log"),
        form = $("form"), input = $("input"), send = $("#send");
  const history = [];
  const add = (text, who) => {
    const p = log.appendChild(document.createElement("p"));
    p.textContent = text; // textContent prevents HTML injection
    p.className = who;
    box.scrollTop = box.scrollHeight;
    return p;
  };

  const toggle = show => {
    panel.hidden = !show;
    open.hidden = show;
    open.setAttribute("aria-expanded", show);
    (show ? input : open).focus();
  };
  open.onclick = () => toggle(true);
  $("#close").onclick = () => toggle(false);

  const ask = async text => {
    if (!text || send.disabled) return;
    input.value = "";
    send.disabled = true;
    add(text, "user");
    const bubble = add("Typing…", "bot");
    try {
      const res = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [...history.slice(-10), { role: "user", content: text }] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      bubble.textContent = data.reply;
      history.push({ role: "user", content: text }, { role: "assistant", content: data.reply.slice(0, 2000) });
    } catch (err) {
      bubble.textContent = err.message || "Connection problem. Please try again.";
      input.value = text;
    }
    send.disabled = false;
    box.scrollTop = box.scrollHeight;
  };
  root.querySelectorAll("[data-q]").forEach(b => b.onclick = () => ask(b.dataset.q));
  form.onsubmit = e => { e.preventDefault(); ask(input.value.trim()); };
})();
