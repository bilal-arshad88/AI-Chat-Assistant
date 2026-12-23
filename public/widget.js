(() => {
  const api = new URL("chat", document.currentScript.src).href;
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode: "open" }); // keeps your site's CSS out
  root.innerHTML = `
  <style>
    * { box-sizing: border-box; font: 15px/1.45 system-ui, sans-serif; }
    #open, #panel { position: fixed; right: 16px; z-index: 99999; }
    button { border: 0; border-radius: 8px; padding: 10px 14px; background: #14483d; color: #fff; cursor: pointer; }
    button:disabled { opacity: .5; }
    #open { bottom: 16px; }
    #panel { bottom: 70px; width: min(360px, calc(100vw - 32px)); height: min(500px, calc(100vh - 100px));
      display: flex; flex-direction: column; background: #fff; color: #17211e; border: 1px solid #c9d4d0; border-radius: 12px; overflow: hidden; }
    #panel[hidden] { display: none; }
    header { padding: 12px 14px; background: #14483d; color: #fff; }
    #log { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
    p { margin: 0; padding: 8px 11px; border-radius: 10px; max-width: 85%; white-space: pre-wrap; overflow-wrap: anywhere; background: #edf2f0; }
    p.user { align-self: flex-end; background: #d6efe4; }
    form { display: flex; gap: 8px; padding: 10px; border-top: 1px solid #c9d4d0; }
    input { flex: 1; min-width: 0; padding: 9px; font-size: 16px; border: 1px solid #c9d4d0; border-radius: 8px; }
  </style>
  <div id="panel" hidden role="dialog" aria-label="Chat">
    <header>Ask us anything about our services</header>
    <div id="log" aria-live="polite"></div>
    <form><input aria-label="Your message" placeholder="Type your question" maxlength="2000"><button>Send</button></form>
  </div>
  <button id="open" aria-expanded="false">Chat with us</button>`;

  const $ = s => root.querySelector(s);
  const panel = $("#panel"), log = $("#log"), form = $("form"), input = $("input"), send = $("form button");
  const history = [];
  const add = (text, who) => {
    const p = log.appendChild(document.createElement("p"));
    p.textContent = text; // textContent prevents HTML injection
    p.className = who;
    log.scrollTop = log.scrollHeight;
    return p;
  };
  add("Hi! How can I help you?", "bot");

  $("#open").onclick = e => {
    panel.hidden = !panel.hidden;
    e.target.setAttribute("aria-expanded", !panel.hidden);
    if (!panel.hidden) input.focus();
  };

  form.onsubmit = async e => {
    e.preventDefault();
    const text = input.value.trim();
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
    log.scrollTop = log.scrollHeight;
  };
})();
