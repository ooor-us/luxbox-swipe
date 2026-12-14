import{params as x}from"./proto-api.js";function v(e){if(x.get("dev")!=="1")return null;const u=`
  .lbx-dev{position:fixed;z-index:50;right:12px;top:12px;width:250px;font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;
    color:#eee;background:rgba(16,16,20,.88);border:1px solid rgba(255,255,255,.14);border-radius:10px;padding:10px 12px;
    -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);user-select:none;touch-action:manipulation}
  .lbx-dev label{display:block;margin:7px 0 2px;color:#aaa}
  .lbx-dev input[type=range]{width:100%}
  .lbx-dev .row{display:flex;gap:10px;align-items:center;margin-top:6px}
  .lbx-dev b{color:#fff;font-weight:600}
  .lbx-dev .hd{display:flex;justify-content:space-between;color:#C9A56E;letter-spacing:.08em}
  .lbx-dev.min .bd{display:none}
  @media (max-width:520px){.lbx-dev{left:8px;right:8px;top:auto;bottom:8px;width:auto}}`,c=document.createElement("style");c.textContent=u,document.head.appendChild(c);const n=document.createElement("div");n.className="lbx-dev",n.innerHTML=`<div class="hd"><span>DEV</span><span data-k="min" style="cursor:pointer">–</span></div><div class="bd">
    <label>speed <b data-k="sv">1.00x</b></label><input data-k="speed" type="range" min="0.1" max="1" step="0.05" value="1">
    <label>scrub (pages, 0 to ${e.stops.length}) <b data-k="pv">0.000</b></label><input data-k="scrub" type="range" min="0" max="${e.stops.length}" step="0.005" value="0">
    <div class="row"><span>drag <b data-k="dp">0.000</b> pg</span><span>fps <b data-k="fps">–</b></span></div>
    <div class="row"><span>stop <b data-k="stop">0</b></span><span>v <b data-k="vel">0.00</b> pg/s</span></div>
    <div class="row"><label style="margin:0"><input data-k="freeze" type="checkbox"> freeze</label>
      <label style="margin:0"><input data-k="hide" type="checkbox"> hide UI</label></div>
    <div class="row" style="color:#888" data-k="mode"></div></div>`,document.body.appendChild(n);const t=d=>n.querySelector(`[data-k="${d}"]`),a=t("speed"),i=t("scrub"),o=t("freeze"),r=t("hide"),l=x.get("speed");l&&(a.value=l,e.timeScale=+l),a.oninput=()=>{e.timeScale=+a.value};let p=!1;i.oninput=()=>{p=!0,e.setPosition(+i.value),o.checked=!0},i.onchange=()=>{p=!1},o.onchange=()=>{o.checked?e.frozen=!0:e.resume()},r.onchange=()=>e.hideUI(r.checked),t("min").onclick=()=>n.classList.toggle("min");const b=e.motion.deviations?e.motion.deviations():{};return t("mode").textContent=`input ${e.motion.config.mode}`+(Object.keys(b).length?` · tuned: ${Object.keys(b).join(", ")}`:" · native rules"),{el:n,update(){t("sv").textContent=(+e.timeScale).toFixed(2)+"x";const d=e.position,s=e.stops.length;t("pv").textContent=d.toFixed(3),p||(i.value=String((d%s+s)%s)),t("dp").textContent=e.motion.dragProgress.toFixed(3),t("fps").textContent=e.fps?e.fps.toFixed(0):"–",t("stop").textContent=String(e.motion.selectedIndex),t("vel").textContent=e.motion.velocity.toFixed(2),o.checked!==e.frozen&&(o.checked=e.frozen)}}}export{v as createDevPanel};
