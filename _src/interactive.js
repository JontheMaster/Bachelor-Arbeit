/* ---------- Interaktive Elemente: wird von build.py in app.js eingesetzt ---------- */
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const BEH = RM ? "auto" : "smooth";

/* ---------- Kapitel-Explorer ---------- */
let chSel = "3";
function chapters(){
  const bar = $("#chbar");
  bar.innerHTML = CHAPTERS.map(c => `<button type="button" data-ch="${c.n}" aria-pressed="${c.n===chSel}" style="flex:${c.pages};--cc:${c.c}" title="Kapitel ${c.n}: ${esc(c.t)} (${c.p})">${c.n}${c.pages>=7?`<span>${esc(c.t)}</span>`:""}</button>`).join("");
  chPanel();
}
function chPanel(){
  const c = CHAPTERS.find(x => x.n===chSel), t = TOC[chSel];
  const share = Math.round(c.pages/56*100);
  $("#chpanel").innerHTML = `<div class="ch-head"><span class="ch-no">${c.n}</span><div><h4>${esc(c.t)}</h4><span class="label">${c.p} · ${c.pages} ${c.pages===1?"Seite":"Seiten"} · ${share} % des Textteils</span></div></div>
    <p class="ch-sum">${esc(t.s)}</p>
    ${t.sub.length ? `<ol class="ch-sub">${t.sub.map(s => {
      const deep = s[0].split(".").length > 2 || s[0].includes("–");
      const inner = `<b>${s[0]}</b><span>${esc(s[1])}</span><i>S. ${s[2]}</i>`;
      return `<li class="${deep?"deep":""}">${s[3] ? `<a href="${s[3]}">${inner}</a>` : `<div>${inner}</div>`}</li>`;
    }).join("")}</ol>` : ""}
    <a class="btn ghost small" href="${t.href}">Auf dieser Seite ansehen</a>`;
}
function chaptersInit(){
  chapters();
  $("#chbar").addEventListener("click", e => { const b = e.target.closest("[data-ch]"); if (!b) return; chSel = b.dataset.ch; chapters(); });
}

/* ---------- Schätzfragen ---------- */
function guessInit(){
  const box = $("#guess");
  box.innerHTML = GUESS.map((g,i) => `<div class="card gq" data-i="${i}">
      <span class="label">Schätzfrage ${i+1} von ${GUESS.length}</span>
      <p class="gq-q">${esc(g.q)}</p>
      <div class="gq-ctrl"><input type="range" id="gq${i}" min="0" max="100" value="50" aria-label="Deine Schätzung in Prozent"><output for="gq${i}" class="gq-val">50 %</output></div>
      <button type="button" class="btn small" data-reveal="${i}">Auflösen</button>
      <div class="gq-res" hidden></div>
    </div>`).join("") + `<p class="gq-all"><button type="button" class="linkbtn" id="gqAll">Alle auflösen</button></p>`;
  box.addEventListener("input", e => {
    const r = e.target.closest("input[type=range]"); if (!r) return;
    r.parentElement.querySelector("output").textContent = r.value + " %";
  });
  const reveal = i => {
    const card = box.querySelector(`.gq[data-i="${i}"]`); if (card.classList.contains("done")) return;
    const g = GUESS[i], inp = card.querySelector("input"), val = Number(inp.value);
    const diff = Math.round(Math.abs(val - g.v));
    const rel = diff < 3 ? "Fast genau getroffen." : `Du lagst ${diff} Prozentpunkte ${val < g.v ? "darunter" : "darüber"}.`;
    const res = card.querySelector(".gq-res");
    res.innerHTML = `<div class="gq-scale" aria-hidden="true"><span class="gq-fill" style="width:${g.v}%"></span><span class="gq-mine" style="left:${val}%"></span></div>
      <div class="gq-legend"><span><i class="m"></i>deine Schätzung: ${val} %</span><span><i class="t"></i>Studie: ${g.d}</span></div>
      <p class="gq-big">${g.d}</p>
      <p>${rel} ${esc(g.t)}</p>
      <p class="cite">${esc(g.src)}</p>`;
    res.hidden = false; card.classList.add("done");
    card.querySelector("[data-reveal]").hidden = true; inp.disabled = true;
  };
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-reveal]"); if (b) reveal(Number(b.dataset.reveal));
    if (e.target.closest("#gqAll")) GUESS.forEach((g,i) => reveal(i));
  });
}

/* ---------- Wo liegt die Grenze? ---------- */
const SG = {pick:{}, shown:false};
function sortRender(){
  const lv = ["ok","warn","crit"];
  $("#sort").innerHTML = SORT.map((m,i) => {
    const p = SG.pick[i];
    const res = SG.shown ? `<p class="sg-res ${p===m.l?"same":"diff"}"><span class="dot" style="background:${LV[m.l][1]}"></span><span>In der Arbeit: <b>${LV[m.l][0]}</b>${m.e?"":", in diesem Szenario nicht eingetreten"}. Aus „${esc(SCEN[m.s].t)}“.</span></p>` : "";
    return `<div class="card sg ${p?"pick-"+p:""} ${SG.shown?(p===m.l?"same":"diff"):""}" data-i="${i}">
      <p class="sg-t">${esc(m.t)}</p>
      <div class="sg-btns" role="group" aria-label="Merkmal einordnen">${lv.map(l => `<button type="button" data-l="${l}" class="b-${l}" aria-pressed="${p===l}" ${SG.shown?"disabled":""}><span class="dot" style="background:${LV[l][1]}"></span>${LV[l][0].replace("klärungsbedürftig","klärungs&shy;bedürftig")}</button>`).join("")}</div>
      ${res}</div>`;
  }).join("");
  const n = Object.keys(SG.pick).length;
  const diff = SORT.filter((m,i) => SG.pick[i] && SG.pick[i]!==m.l).length;
  $("#sortbar").classList.toggle("done", SG.shown);
  $("#sortbar").innerHTML = SG.shown
    ? `<p><b>${SORT.length-diff} von ${SORT.length}</b> Merkmalen ordnest du so ein wie die Szenarien.${diff ? ` Bei ${diff} ${diff===1?"liegst":"liegst"} du anders, das ist genau der Stoff für ein Gespräch im Trainerteam.` : ""} Die Stufe „unbedenklich“ ist so wichtig wie die anderen beiden: Sie weist ein auffälliges Detail ausdrücklich als harmlos aus.</p><button type="button" class="btn ghost small" data-sg="reset">Nochmal einordnen</button>`
    : `<p><b>${n} von ${SORT.length}</b> eingeordnet</p><button type="button" class="btn small" data-sg="show" ${n<SORT.length?"disabled":""}>Mit der Arbeit vergleichen</button>`;
}
function sortInit(){
  sortRender();
  $("#sort").addEventListener("click", e => {
    const b = e.target.closest("[data-l]"); if (!b || SG.shown) return;
    const i = Number(b.closest(".sg").dataset.i); SG.pick[i] = b.dataset.l; sortRender();
  });
  $("#sortbar").addEventListener("click", e => {
    const b = e.target.closest("[data-sg]"); if (!b) return;
    if (b.dataset.sg === "show"){ SG.shown = true; sortRender(); }
    if (b.dataset.sg === "reset"){ SG.pick = {}; SG.shown = false; sortRender(); }
  });
}

/* ---------- Lückenfinder ---------- */
const LF = new Set(["trainer","allein"]);
const KS = {y:["✓","ja"], p:["◐","teilweise"], n:["✕","nein"]};
function gapRender(){
  $("#crit").innerHTML = CRITERIA.map(c => `<button type="button" class="fbtn" data-c="${c.id}" aria-pressed="${LF.has(c.id)}">${LF.has(c.id)?"✓ ":"+ "}${esc(c.t)}</button>`).join("");
  const res = OFFERS.map(o => { const v = [...LF].map(id => o.c[id][0]); return v.includes("n") ? "out" : v.includes("p") ? "part" : "in"; });
  const lab = {in:"erfüllt alles Gewählte", part:"nur teilweise", out:"fällt raus"};
  $("#offers").innerHTML = OFFERS.map((o,i) => `<article class="card offer ${o.me?"me":""} st-${res[i]}">
      <header><b>${esc(o.t)}</b><span>${esc(o.w)}</span></header>
      <span class="o-state">${LF.size ? lab[res[i]] : "–"}</span>
      <ul>${CRITERIA.map(c => { const [k, why] = o.c[c.id]; return `<li class="k-${k} ${LF.has(c.id)?"sel":""}"><i title="${KS[k][1]}">${KS[k][0]}</i><span><b>${esc(c.t)}</b>${esc(why)}</span></li>`; }).join("")}</ul>
    </article>`).join("");
  const ins = OFFERS.filter((o,i) => res[i]==="in");
  $("#gapmsg").textContent = !LF.size ? "Wähle mindestens ein Kriterium."
    : !ins.length ? "Kein Angebot erfüllt alle gewählten Kriterien, auch dieser Prototyp nicht."
    : ins.length===1 && ins[0].me ? "Übrig bleibt nur der Prototyp. Genau diese Lücke beschreibt Kapitel 3.5.4."
    : "Erfüllt alles Gewählte: " + ins.map(o => o.t).join(", ") + ".";
}
function gapInit(){
  gapRender();
  $("#crit").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; const k = b.dataset.c; LF.has(k) ? LF.delete(k) : LF.add(k); gapRender(); });
}

/* ---------- Herleitungs-Explorer ---------- */
let hxSel = "1";
function hxRender(){
  const box = $("#hx");
  const ids = [...GFS.map(g => String(g.n)), "ü"];
  const rows = TAB4.filter(r => r.gf===hxSel);
  const reqs = GF_REQS[hxSel].map(id => REQS.find(r => r.id===id));
  const g = GFS.find(x => String(x.n)===hxSel);
  box.innerHTML = `<div class="hx-col hx-b"><span class="label">Befund oder Hinweis · Tab. 4</span>${rows.map(r => `<div class="hx-node hx-bn"><p>${esc(r.b)}</p><span class="cite">${esc(r.q)}</span><p class="hx-e">${esc(r.e)}</p></div>`).join("")}</div>
    <div class="hx-col hx-g"><span class="label">Grundfunktion</span><div class="hx-gl" role="group" aria-label="Grundfunktion wählen">${ids.map(id => `<button type="button" class="hx-node hx-gn" data-gf="${id}" aria-pressed="${id===hxSel}"><b>${id==="ü" ? "alle" : "GF " + id}</b><span>${id==="ü" ? "Übergreifend" : esc(GFS.find(x => String(x.n)===id).t)}</span></button>`).join("")}</div>
      <p class="hx-desc">${g ? esc(g.d) : "Gestaltungsentscheidungen, die für den ganzen Prototyp gelten und keiner einzelnen Grundfunktion zugeordnet sind."}</p></div>
    <div class="hx-col hx-r"><span class="label">Anforderung · Tab. 6 und 7</span>${reqs.map(r => `<div class="hx-node hx-rn"><div class="hx-rh"><b>${r.id}</b><span class="pill p-${r.p.toLowerCase()}">${r.p}</span></div><p>${esc(r.t)}</p></div>`).join("")}
      <button type="button" class="linkbtn" data-req="${reqs[0].id}">in der Anforderungstabelle ansehen</button></div>
    <svg class="hx-lines" aria-hidden="true"></svg>`;
  requestAnimationFrame(hxLines);
}
function hxLines(){
  const box = $("#hx"), svg = box && $(".hx-lines", box); if (!svg) return;
  const br = box.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${br.width} ${br.height}`); svg.setAttribute("width", br.width); svg.setAttribute("height", br.height);
  if (getComputedStyle(svg).display === "none"){ svg.innerHTML = ""; return; }
  const gn = $(`.hx-gn[aria-pressed="true"]`, box).getBoundingClientRect();
  const gy = gn.top - br.top + gn.height/2, gl = gn.left - br.left, gr = gn.right - br.left;
  let d = "";
  $$(".hx-bn", box).forEach(n => { const r = n.getBoundingClientRect(); const x = r.right - br.left, y = r.top - br.top + Math.min(r.height/2, 46), m = (x + gl)/2; d += `<path d="M${x} ${y} C${m} ${y} ${m} ${gy} ${gl} ${gy}"/><circle cx="${x}" cy="${y}" r="3.5"/>`; });
  $$(".hx-rn", box).forEach(n => { const r = n.getBoundingClientRect(); const x = r.left - br.left, y = r.top - br.top + Math.min(r.height/2, 30), m = (gr + x)/2; d += `<path d="M${gr} ${gy} C${m} ${gy} ${m} ${y} ${x} ${y}"/><circle cx="${x}" cy="${y}" r="3.5"/>`; });
  svg.innerHTML = d + `<circle cx="${gl}" cy="${gy}" r="4"/><circle cx="${gr}" cy="${gy}" r="4"/>`;
}
function hxInit(){
  hxRender();
  $("#hx").addEventListener("click", e => { const b = e.target.closest("[data-gf]"); if (!b) return; hxSel = b.dataset.gf; hxRender(); });
  let raf = 0; addEventListener("resize", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(hxLines); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(hxLines);
}

/* ---------- Nutzungsszenario abspielen ---------- */
let stI = -1, stTimer = null;
function storyBar(){
  $("#storybar").innerHTML = `<button type="button" class="btn small" data-st="play">${stTimer ? "Pause" : stI >= STORY.length-1 ? "Nochmal abspielen" : "Abspielen"}</button>
    <button type="button" class="fbtn" data-st="prev" aria-label="Zurück" ${stI<=0?"disabled":""}>←</button>
    <button type="button" class="fbtn" data-st="next" aria-label="Weiter" ${stI>=STORY.length-1?"disabled":""}>→</button>
    <span class="st-prog">${stI < 0 ? STORY.length + " Momente" : `Moment ${stI+1} von ${STORY.length}`}</span>
    <span class="st-line" aria-hidden="true"><i style="width:${stI < 0 ? 0 : (stI+1)/STORY.length*100}%"></i></span>`;
}
function storyGo(i){
  stI = Math.max(0, Math.min(STORY.length-1, i));
  const lis = $$("#story li");
  lis.forEach((li,k) => { li.classList.toggle("on", k===stI); li.classList.toggle("past", k<stI); });
  const ol = $("#story");
  if (ol.scrollWidth > ol.clientWidth + 4) ol.scrollTo({left: lis[stI].offsetLeft - ol.offsetLeft - 8, behavior: BEH});
  storyBar();
}
function storyStop(){ clearInterval(stTimer); stTimer = null; storyBar(); }
function storyInit(){
  storyBar();
  $("#storybar").addEventListener("click", e => {
    const b = e.target.closest("[data-st]"); if (!b) return;
    const a = b.dataset.st;
    if (a === "play"){
      if (stTimer){ storyStop(); return; }
      if (stI >= STORY.length-1) stI = -1;
      storyGo(stI + 1);
      stTimer = setInterval(() => { if (stI >= STORY.length-1){ storyStop(); return; } storyGo(stI + 1); }, 2600);
      storyBar(); return;
    }
    if (stTimer) storyStop();
    storyGo(a === "prev" ? stI - 1 : stI + 1);
  });
  $("#story").addEventListener("click", e => { const li = e.target.closest("li"); if (!li) return; if (stTimer) storyStop(); storyGo($$("#story li").indexOf(li)); });
}

/* ---------- Anonymitäts-Simulator ---------- */
function simRender(){
  const n = Number($("#simN").value), k = Number($("#simK").value);
  $("#simNo").textContent = n; $("#simKo").textContent = k;
  const p = [0.5, 0.2, 0.3], raw = p.map(x => x*n), c = raw.map(Math.floor);
  let rest = n - c.reduce((a,b) => a+b, 0);
  raw.map((x,i) => [x - Math.floor(x), i]).sort((a,b) => b[0]-a[0]).slice(0, rest).forEach(([,i]) => c[i]++);
  const out = $("#simOut");
  if (n < k){
    out.innerHTML = `<div class="sim-spiegel"><span class="label">Einschätzungsspiegel · Entscheidungspunkt 1</span><p class="f11"><b>Noch zu wenige Entscheidungen anderer.</b> ${n} von mindestens ${k}. Statt der Anteile erscheint ein Hinweis, so wie im Ablauf 8a.</p></div><p class="sim-risk lo">Niemand ist erkennbar. Dafür sieht man auch noch nichts vom Verein.</p>`;
    return;
  }
  const per = 100/n;
  const bars = c.map((v,i) => `<div class="sim-row"><b>${LETTERS[i]}</b><div class="sim-dots">${Array.from({length:v}, () => "<i></i>").join("")}</div><span>${Math.round(v/n*100)} %</span></div>`).join("");
  const fmt = x => (Math.round(x*10)/10).toString().replace(".", ",");
  const risk = n <= 2 ? ["hi", "Wer weiß, wer den Punkt außer einem selbst bearbeitet hat, weiß jetzt auch, wie entschieden wurde."]
    : n <= 5 ? ["hi", `Jede Person verschiebt den Wert um ${Math.round(per)} Prozentpunkte. In einem kleinen Team ist schnell klar, wer gemeint ist.`]
    : n < 10 ? ["mid", `Eine Person macht noch ${Math.round(per)} Prozentpunkte aus. Mit etwas Vorwissen lässt sich Einzelnes herauslesen.`]
    : ["lo", `Eine Person macht nur noch ${fmt(per)} Prozentpunkte aus und geht in der Menge unter.`];
  out.innerHTML = `<div class="sim-spiegel"><span class="label">Einschätzungsspiegel · Entscheidungspunkt 1 · ein Punkt ist eine Person</span>${bars}</div><p class="sim-risk ${risk[0]}">${risk[1]}</p>`;
}
function simInit(){ ["simN","simK"].forEach(id => $("#"+id).addEventListener("input", simRender)); simRender(); }

/* ---------- Ablauf zum Durchklicken (Abb. 1) ---------- */
const FN = {
  start:{t:"s", x:290, y:26},
  a1:{t:"a", y:62, h:46, l:["Ausgangssituation des Szenarios anzeigen"]},
  m1:{t:"d", x:290, y:150},
  a2:{t:"a", y:190, h:56, l:["Entscheidungspunkt mit Leitfrage und","genau drei Handlungsoptionen anzeigen"]},
  d1:{t:"d", x:290, y:292},
  save:{t:"a", x:12, w:176, y:270, h:44, l:["Fortschritt speichern"]},
  end1:{t:"e", x:100, y:358},
  a3:{t:"a", y:338, h:44, l:["Handlungsoption wählen"]},
  d2:{t:"d", x:290, y:426},
  fb:{t:"a", x:428, w:208, y:398, h:56, l:["Rückmeldung anzeigen:","Erkennen, Absichern, Handeln"]},
  m2:{t:"d", x:290, y:496},
  a4:{t:"a", y:530, h:56, l:["Situation weiterführen; Fortgang","unabhängig von der gewählten Option"]},
  d3:{t:"d", x:290, y:632},
  a5:{t:"a", y:676, h:56, l:["Merkmale der Situationen","nach Ampelstufe auflisten"]},
  d4:{t:"d", x:290, y:778},
  hint:{t:"a", x:428, w:208, y:750, h:56, l:["Hinweis anzeigen, übrige","Punkte regulär ausweisen"]},
  a6:{t:"a", y:822, h:44, l:["Anteile je Handlungsoption anzeigen"]},
  m3:{t:"d", x:290, y:906},
  a7:{t:"a", y:940, h:56, l:["Ansprechpersonen und","Meldewege des Vereins anzeigen"]},
  a8:{t:"a", y:1016, h:42, l:["Szenario beenden"]},
  a9:{t:"a", y:1076, h:42, l:["Durchlauf als abgeschlossen vermerken"]},
  end2:{t:"e", x:290, y:1152}
};
const FE = [
  ["start","a1",[[290,36],[290,62]]], ["a1","m1",[[290,108],[290,132]]], ["m1","a2",[[290,168],[290,190]]], ["a2","d1",[[290,246],[290,274]]],
  ["d1","save",[[272,292],[188,292]],"[unterbrochen]",[230,284,"middle"]], ["save","end1",[[100,314],[100,346]]],
  ["d1","a3",[[290,310],[290,338]],"[Option gewählt]",[298,330,"start"]], ["a3","d2",[[290,382],[290,408]]],
  ["d2","fb",[[308,426],[428,426]],"[abgerufen]",[368,418,"middle"]], ["fb","m2",[[532,454],[532,496],[308,496]]],
  ["d2","m2",[[290,444],[290,478]],"[ohne Rückmeldung]",[298,466,"start"]], ["m2","a4",[[290,514],[290,530]]], ["a4","d3",[[290,586],[290,614]]],
  ["d3","m1",[[308,632],[650,632],[650,150],[308,150]],"[weiterer Punkt]",[330,624,"start"]], ["d3","a5",[[290,650],[290,676]],"[kein weiterer]",[298,668,"start"]],
  ["a5","d4",[[290,732],[290,760]]], ["d4","hint",[[308,778],[428,778]],"[zu wenige]",[368,770,"middle"]], ["d4","a6",[[290,796],[290,822]],"[genügend]",[298,814,"start"]],
  ["hint","m3",[[532,806],[532,906],[308,906]]], ["a6","m3",[[290,866],[290,888]]], ["m3","a7",[[290,924],[290,940]]],
  ["a7","a8",[[290,996],[290,1016]]], ["a8","a9",[[290,1058],[290,1076]]], ["a9","end2",[[290,1118],[290,1140]]]
];
const FLOW = {
  start:{k:"Start", txt:"Ein Szenario wurde in der Übersicht gewählt, und für den Verein sind Ansprechpersonen und Meldewege hinterlegt. Das ist die Vorbedingung im Use Case.", next:[["Szenario starten","a1"]]},
  a1:{uc:"1", txt:"Der Prototyp zeigt die Ausgangssituation als kurzen Text, mit Altersgruppe, Ort und Vorgeschichte.", r:["F03","F04"], next:[["Weiter","m1"]]},
  m1:{auto:"a2"},
  a2:{uc:"2", txt:ep => `Entscheidungspunkt ${ep} von 3: eine Leitfrage und genau drei Handlungsoptionen, keine davon offensichtlich falsch.`, r:["F03"], next:[["Weiter","d1"]]},
  d1:{k:"Verzweigung", txt:"Wählt die Person eine Option, oder legt sie das Handy erst einmal weg?", next:[["Option wählen","a3"],["Bearbeitung unterbrechen","save"]]},
  save:{uc:"3a", txt:"Der Fortschritt wird gespeichert, und zwar nur auf dem Gerät.", r:["F12","NF05"], next:[["Weiter","end1"]]},
  end1:{k:"Pause", txt:"Vorerst zu Ende. Beim nächsten Öffnen geht es am zuletzt erreichten Entscheidungspunkt weiter.", next:[["Später fortsetzen","a2"]]},
  a3:{uc:"3", txt:"Die Trainerin oder der Trainer wählt eine Option. Für die Entscheidung gibt es keine Zeitbegrenzung.", r:["NF02"], next:[["Weiter","d2"]]},
  d2:{k:"Verzweigung", txt:"Die fachliche Rückmeldung erscheint nur auf Abruf. Wer keine öffnet, bekommt am Ende trotzdem die Auswertung.", next:[["Rückmeldung abrufen","fb"],["Ohne Rückmeldung weiter","m2"]]},
  fb:{uc:"4", txt:"Erkennen, Absichern, Handeln, höchstens drei Sätze je Abschnitt. Die Rückmeldung gehört zum Entscheidungspunkt, nicht zur gewählten Option.", r:["F06","NF06"], next:[["Weiter","m2"]]},
  m2:{auto:"a4"},
  a4:{uc:"5–6", txt:"Die Situation geht weiter. Von der gewählten Option führt keine eigene Kante weg, der Fortgang hängt nicht an der Wahl. Situationen entwickeln sich auch dann weiter, wenn angemessen gehandelt wurde.", r:["F05"], next:[["Weiter","d3"]]},
  d3:{k:"Verzweigung", txt:ep => ep < 3 ? "Es folgt noch ein Entscheidungspunkt. Die Schleife führt zurück nach oben, das ist die Wiederholung im Diagramm." : "Kein weiterer Entscheidungspunkt. Jetzt kommt die Auswertung.", next:ep => ep < 3 ? [["Zum nächsten Entscheidungspunkt","LOOP"]] : [["Zur Auswertung","a5"]]},
  a5:{uc:"7", txt:"Die Merkmale der durchlaufenen Situationen erscheinen nach unbedenklich, klärungsbedürftig und grenzverletzend, auch nicht eingetretene. Die eigenen Entscheidungen werden diesen Stufen nicht zugeordnet.", r:["F07"], next:[["Weiter","d4"]]},
  d4:{k:"Verzweigung", txt:"Liegen für jeden Entscheidungspunkt genug Entscheidungen anderer vor?", next:[["Ja, genügend","a6"],["Nein, zu wenige","hint"]]},
  hint:{uc:"8a", txt:"Bei den betroffenen Punkten erscheint ein Hinweis, die übrigen Anteile werden regulär gezeigt. Bei der Einführung im Verein tritt dieser Fall zwangsläufig ein.", r:["F11"], next:[["Weiter","m3"]]},
  a6:{uc:"8", txt:"Der Anteil je Handlungsoption, ohne Rangfolge und ohne Namen. Er erscheint erst nach allen Rückmeldungen, damit sich niemand während des Durchlaufs an der Mehrheit ausrichtet.", r:["F10","NF04"], next:[["Weiter","m3"]]},
  m3:{auto:"a7"},
  a7:{uc:"9", txt:"Die Ansprechpersonen und Meldewege des Vereins, mit Namen und Kontaktweg.", r:["F08"], next:[["Weiter","a8"]]},
  a8:{uc:"10", txt:"Die Person beendet das Szenario.", next:[["Weiter","a9"]]},
  a9:{uc:"11", txt:"Der Durchlauf wird als abgeschlossen vermerkt. Erst jetzt erhöhen die Entscheidungen den gemeinsamen Zähler, ohne selbst übertragen zu werden.", r:["F10","NF05"], next:[["Weiter","end2"]]},
  end2:{k:"Ende", txt:"Geschafft. Das Szenario lässt sich erneut starten, um die übrigen Optionen nachzulesen.", r:["F13"], next:[["Neu starten","RESTART"]]}
};
const FS = {node:"start", ep:1, steps:0, vn:new Set(["start"]), ve:new Set(), help:false};
function tokPos(id){ const n = FN[id]; return n.t==="a" ? [n.x ?? 140, n.y + n.h/2] : fnCenter(id); }
function fnCenter(id){ const n = FN[id]; if (n.t==="a"){ const x = n.x ?? 140, w = n.w ?? 300; return [x + w/2, n.y + n.h/2]; } return [n.x, n.y]; }
function flSvg(){
  const nodes = Object.entries(FN).map(([id,n]) => {
    if (n.t==="a"){ const x = n.x ?? 140, w = n.w ?? 300, cx = x + w/2, l = n.l, y0 = n.y + n.h/2 - (l.length-1)*8.5 + 5;
      return `<g class="fn fa" data-n="${id}"><rect x="${x}" y="${n.y}" width="${w}" height="${n.h}" rx="13"/>${l.map((t,i) => `<text x="${cx}" y="${y0 + i*17}" text-anchor="middle">${esc(t)}</text>`).join("")}</g>`; }
    if (n.t==="d") return `<g class="fn fd" data-n="${id}"><polygon points="${n.x},${n.y-18} ${n.x+18},${n.y} ${n.x},${n.y+18} ${n.x-18},${n.y}"/></g>`;
    if (n.t==="s") return `<g class="fn fs" data-n="${id}"><circle cx="${n.x}" cy="${n.y}" r="10"/></g>`;
    return `<g class="fn fe2" data-n="${id}"><circle cx="${n.x}" cy="${n.y}" r="12" class="ring"/><circle cx="${n.x}" cy="${n.y}" r="7"/></g>`;
  }).join("");
  const edges = FE.map(([f,t,pts,g,lp]) => {
    const pe = pts[pts.length-1], pp = pts[pts.length-2]; const dx = Math.sign(pe[0]-pp[0]), dy = Math.sign(pe[1]-pp[1]);
    const a = dy ? `${pe[0]-5},${pe[1]-7*dy} ${pe[0]},${pe[1]} ${pe[0]+5},${pe[1]-7*dy}` : `${pe[0]-7*dx},${pe[1]-5} ${pe[0]},${pe[1]} ${pe[0]-7*dx},${pe[1]+5}`;
    return `<g class="fe" data-e="${f}>${t}"><path d="M${pts.map(p => p.join(" ")).join(" L")}"/><polyline points="${a}"/>${g ? `<text x="${lp[0]}" y="${lp[1]}" text-anchor="${lp[2]}">${esc(g)}</text>` : ""}</g>`;
  }).join("");
  const [tx,ty] = tokPos(FS.node);
  return `<svg viewBox="0 0 660 1180" role="img" aria-label="Aktivitätsdiagramm eines Szenariodurchlaufs mit beweglicher Markierung">${edges}${nodes}<g id="flTok" style="transform:translate(${tx}px,${ty}px)"><circle r="17" class="tok-halo"/><circle r="8" class="tok"/></g></svg>`;
}
function flState(){
  const svg = $("#flStage svg"); if (!svg) return;
  $$(".fn", svg).forEach(g => { const id = g.dataset.n; g.classList.toggle("cur", id===FS.node); g.classList.toggle("vis", FS.vn.has(id)); });
  $$(".fe", svg).forEach(g => g.classList.toggle("vis", FS.ve.has(g.dataset.e)));
  const [x,y] = tokPos(FS.node); $("#flTok").style.transform = `translate(${x}px,${y}px)`;
  const st = $("#flStage"), sc = svg.clientWidth / 660, [cx] = fnCenter(FS.node);
  if (st.scrollHeight > st.clientHeight + 4 || st.scrollWidth > st.clientWidth + 4) st.scrollTo({top: Math.max(0, y*sc - st.clientHeight/2), left: Math.max(0, cx*sc - st.clientWidth/2), behavior: BEH});
  flPanel();
}
function flPanel(){
  const f = FLOW[FS.node], val = v => typeof v === "function" ? v(FS.ep) : v;
  if (f.auto){ $$("#flPanel button").forEach(b => b.disabled = true); return; }
  const nx = val(f.next);
  const kind = f.uc ? `Use Case, Schritt ${f.uc}` : f.k;
  $("#flPanel").innerHTML = `<div class="fl-top"><span class="label">${kind}</span><span class="fl-ep">Entscheidungspunkt ${Math.min(FS.ep,3)} von 3</span></div>
    <p class="fl-txt">${esc(val(f.txt))}</p>
    ${f.r ? `<div class="chips">${f.r.map(reqChip).join("")}</div>` : ""}
    ${FS.help ? `<p class="fl-help">Erweiterung im Use Case: Der Zugang zur Beratungsstelle ist in jedem Schritt erreichbar. Der Prototyp verlässt das Szenario und sichert den Fortschritt wie bei einer Unterbrechung (F09).</p>` : ""}
    <div class="fl-btns">${nx.map(([l,t],i) => `<button type="button" class="btn ${i?"ghost":""} small" data-go="${t}">${esc(l)}</button>`).join("")}</div>
    ${!["start","end1","end2","save"].includes(FS.node) ? `<button type="button" class="linkbtn fl-hb" data-go="HELP">Beratungsstelle aufrufen</button>` : ""}
    <p class="fl-count">${FS.steps} ${FS.steps===1?"Schritt":"Schritte"} gegangen</p>`;
}
function flGo(t){
  FS.help = false;
  if (t === "RESTART"){ FS.node="start"; FS.ep=1; FS.steps=0; FS.vn=new Set(["start"]); FS.ve=new Set(); flState(); return; }
  if (t === "HELP"){ FS.help = true; FS.node = "save"; FS.vn.add("save"); FS.steps++; flState(); FS.help = true; flPanel(); return; }
  if (t === "LOOP"){ FS.ep++; t = "m1"; }
  const from = FS.node;
  FS.ve.add(from + ">" + t); FS.vn.add(t); FS.node = t; FS.steps++;
  flState();
  const f = FLOW[t];
  if (f.auto) setTimeout(() => { FS.ve.add(t + ">" + f.auto); FS.vn.add(f.auto); FS.node = f.auto; flState(); }, RM ? 0 : 380);
}
function flowInit(){
  $("#flStage").innerHTML = flSvg(); flState();
  $("#flPanel").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) flGo(b.dataset.go); });
  $("#flOrig").addEventListener("click", e => {
    const on = e.currentTarget.getAttribute("aria-pressed") !== "true";
    e.currentTarget.setAttribute("aria-pressed", String(on));
    $("#flOrigBox").hidden = !on; $(".fl").hidden = on;
  });
}

/* ---------- Wireframe-Hotspots ---------- */
let hsSel = -1;
function hotspotsInit(){
  const w = $("#hsWrap");
  w.insertAdjacentHTML("beforeend", HOTSPOTS.map((h,i) => `<button type="button" class="hs" data-hs="${i}" style="left:${h.x}%;top:${h.y}%;--d:${i*.18}s" aria-label="${i+1}: ${esc(h.t)}">${i+1}</button>`).join(""));
  $("#hsList").innerHTML = HOTSPOTS.map((h,i) => `<li data-hs="${i}"><button type="button" class="hs-item" data-hs="${i}" aria-expanded="false"><b>${i+1}</b><span>${esc(h.t)}</span></button><div class="hs-d"><p>${esc(h.d)}</p><div class="chips">${h.r.map(reqChip).join("")}</div></div></li>`).join("");
  const sel = (i, fromPin) => {
    hsSel = hsSel === i ? -1 : i; w.classList.add("used");
    $$(".hs", w).forEach(b => b.classList.toggle("on", Number(b.dataset.hs) === hsSel));
    $$("#hsList li").forEach(li => { const on = Number(li.dataset.hs) === hsSel; li.classList.toggle("on", on); li.querySelector(".hs-item").setAttribute("aria-expanded", String(on)); });
    if (fromPin && hsSel >= 0){ const li = $$("#hsList li")[hsSel]; const r = li.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) li.scrollIntoView({block:"nearest", behavior: BEH}); }
  };
  w.addEventListener("click", e => { const b = e.target.closest(".hs"); if (b) sel(Number(b.dataset.hs), true); });
  $("#hsList").addEventListener("click", e => { const b = e.target.closest(".hs-item"); if (b) sel(Number(b.dataset.hs), false); });
}

/* ---------- Konzept-Zeitmaschine ---------- */
let tmI = TM_STOPS.length - 1;
const TM_NOTE = ["Gliederung von Kapitel 4 und erster Entwurf des Modells.","Die Rückmeldung bekommt eigene Namen.","Kapitel 4 ist ausgearbeitet, die Ampel wandert zu den Merkmalen der Situation.","Die Eskalationsebenen fliegen raus.","Keine Benutzerkonten mehr, und die Rückmeldung hängt am Entscheidungspunkt.","So steht es in der finalen Fassung."];
function tmRows(){
  const val = row => { let cur = null, prev = null; row.v.forEach(([k,v]) => { if (k <= tmI){ prev = cur; cur = [k,v]; } }); return {v:cur[1], changed: cur[0]===tmI && tmI>0, prev: prev ? prev[1] : null}; };
  $("#tmRows").innerHTML = TM_ROWS.map(r => { const v = val(r); return `<div class="${v.changed?"chg":""}"><dt>${esc(r.k)}</dt><dd>${v.changed && v.prev ? `<s>${esc(v.prev)}</s>` : ""}<span>${esc(v.v)}</span>${v.changed ? "<em>neu</em>" : ""}</dd></div>`; }).join("");
  $$("#tm .tm-ticks button").forEach((b,i) => b.setAttribute("aria-pressed", String(i===tmI)));
  $("#tmNote").textContent = TM_NOTE[tmI];
  $("#tmR").value = tmI;
}
function tmInit(){
  $("#tm").innerHTML = `<div class="tm-ctrl"><input type="range" id="tmR" min="0" max="${TM_STOPS.length-1}" step="1" value="${tmI}" aria-label="Zeitpunkt zwischen 24.08. und Abgabe">
      <div class="tm-ticks">${TM_STOPS.map((s,i) => `<button type="button" data-tm="${i}" style="left:${i/(TM_STOPS.length-1)*100}%">${s}</button>`).join("")}</div></div>
    <p class="tm-note" id="tmNote" aria-live="polite"></p>
    <dl class="tm-rows" id="tmRows"></dl>`;
  $("#tmR").addEventListener("input", e => { tmI = Number(e.target.value); tmRows(); });
  $("#tm").addEventListener("click", e => { const b = e.target.closest("[data-tm]"); if (b){ tmI = Number(b.dataset.tm); tmRows(); } });
  tmRows();
}

/* ---------- Lesefortschritt ---------- */
function readbarInit(){
  const b = $("#readbar"); if (!b) return;
  const f = () => { const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); b.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`; };
  addEventListener("scroll", f, {passive:true}); f();
}

function interactiveInit(){
  chaptersInit(); guessInit(); sortInit(); gapInit(); hxInit(); storyInit(); simInit(); flowInit(); hotspotsInit(); tmInit(); readbarInit();
}
