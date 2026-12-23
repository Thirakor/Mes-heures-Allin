/* Mes heures Allin : tout ce qui bouge à l'écran, et rien d'autre. Les durées et les courbes se règlent dans animations.css.
   L'appli se redessine comme elle l'a toujours fait. Ici, on note ce qui est affiché juste avant, on compare, et on anime ce qui a changé :
   - on va ailleurs (rubrique, semaine, jour, mois) : le contenu glisse dans le sens où l'on va ;
   - on modifie : la ligne s'ouvre ou se replie, l'histogramme et la frise se remplissent, les chiffres des totaux tournent.
   L'appli n'appelle que « Anim.brancher() » au démarrage et « Anim.fait() » quand un PDF est parti. À l'arrêt, la page est la même que sans ce fichier.
   Mouvements repris de transitions.dev (Jakub Antalik), usage libre. */
"use strict";
window.Anim = (() => {
  const $ = id => document.getElementById(id), calme = matchMedia("(prefers-reduced-motion: reduce)");
  const reglage = nom => getComputedStyle(document.documentElement).getPropertyValue(nom).trim(), nb = nom => parseFloat(reglage(nom)) || 0;
  const bouge = () => !calme.matches && !!reglage("--ease-smooth-out"); // téléphone réglé sur « Réduire les animations », ou animations.css pas chargé : rien ne bouge
  // La courbe est posée sur l'image de départ, pas sur l'animation entière : sinon, Safari l'ignore quand c'est la carte graphique qui anime.
  const jouer = (e, de, a, duree, delay = 0, { courbe = "--ease-smooth-out", ...plus } = {}) => e.animate([{ ...de, easing: reglage(courbe) || "ease-out" }, a], { duration: nb(duree), delay, fill: "backwards", ...plus });
  const place = e => e.getBoundingClientRect(), visible = e => !!e && e.offsetParent !== null, sens = (a, b) => a > b ? 1 : a < b ? -1 : 0;

  /* ---------- les mouvements ---------- */
  // Ce qui arrive glisse dans le sens où l'on va (1 : après, -1 : avant)
  const glisser = (liste, s, dy = 0) => [...liste].filter(visible).forEach(e => jouer(e, { opacity: 0, translate: `${nb("--page-slide-distance") * s}px ${dy}px` }, { opacity: 1, translate: "0px 0px" }, "--page-slide-dur"));
  // Des éléments apparaissent l'un après l'autre, en montant un peu
  const monter = (liste, delai = 0) => [...liste].filter(visible).forEach((e, i) => jouer(e, { opacity: 0, translate: `0 ${nb("--stagger-distance")}px`, filter: `blur(${nb("--stagger-blur")}px)` }, { opacity: 1, translate: "0 0", filter: "blur(0px)" }, "--stagger-dur", delai + i * nb("--stagger-stagger")));
  // Un texte en remplace un autre
  const remplacer = (e, delai = 0) => visible(e) && jouer(e, { opacity: 0, translate: `0 ${nb("--text-swap-translate-y")}px`, filter: `blur(${nb("--text-swap-blur")}px)` }, { opacity: 1, translate: "0 0", filter: "blur(0px)" }, "--text-swap-dur", delai);
  // Un bouton ou une pastille arrive
  const eclore = (e, delai = 0) => visible(e) && jouer(e, { opacity: 0, scale: nb("--chips-scale"), filter: `blur(${nb("--chips-blur")}px)` }, { opacity: 1, scale: 1, filter: "blur(0px)" }, "--chips-enter", delai);
  // Le fond du choix en cours part de l'ancien choix (là où il en était) et glisse jusqu'au nouveau
  function pastille(vers, de) {
    if (!visible(vers)) return; const calque = { pseudoElement: "::after" };
    if (!de) return jouer(vers, { opacity: 0 }, { opacity: 1 }, "--tabs-dur", 0, calque);
    const s = getComputedStyle(de, "::after"), deja = new DOMMatrixReadOnly(s.transform === "none" ? "" : s.transform).m41;
    jouer(vers, { transform: `translateX(${de.offsetLeft - vers.offsetLeft + deja}px)`, width: s.width }, { transform: "translateX(0px)", width: vers.offsetWidth + "px" }, "--tabs-dur", 0, calque);
  }
  // Quelque chose s'est ouvert ou fermé au-dessus : ce qui suit descend ou remonte en douceur (« dy » : d'où il vient)
  const decaler = (liste, dy, delai = 0) => { if (Math.abs(dy) >= 1) [...liste].filter(visible).forEach(e => jouer(e, { translate: `0 ${dy}px` }, { translate: "0 0" }, "--resize-dur", delai)); };
  // Un bloc s'ouvre dans la page
  const deplier = e => { e.dataset.bouge = ""; jouer(e, { height: "0px", paddingBlock: "0px", marginBottom: -creuxDe(e) + "px", opacity: 0 }, { height: e.offsetHeight + "px", marginBottom: "0px", opacity: 1 }, "--resize-dur").onfinish = () => delete e.dataset.bouge; };
  const creuxDe = e => parseFloat(getComputedStyle(e.parentElement).rowGap) || 0;

  // L'histogramme de la semaine. « avant » vide : les barres poussent depuis zéro, un jour après l'autre.
  const barres = () => [...document.querySelectorAll("#days i.mb u")];
  function histogramme(avant, delai = 0) {
    barres().forEach((u, n) => { const de = avant ? avant[n] || "0%" : "0%"; if (de !== u.style.height) jouer(u, { height: de }, { height: u.style.height }, "--progress-dur", avant ? delai : n * nb("--progress-stagger")); });
  }
  // La frise de la journée : un nouveau bloc se remplit de gauche à droite, un bloc modifié change de place, un bloc retiré s'efface
  const blocs = () => { const vus = {}; return [...document.querySelectorAll("#dayTl .tl-blk")].map(e => ({ e, c: e.dataset.id + (vus[e.dataset.id] = (vus[e.dataset.id] || 0) + 1), l: e.style.left, w: e.style.width })); };
  function frise(avant, delai = 0) {
    const ici = blocs(); let n = 0;
    for (const x of ici) {
      const o = avant.find(y => y.c === x.c);
      if (!o) jouer(x.e, { clipPath: "inset(0 100% 0 0 round 8px)" }, { clipPath: "inset(0 0% 0 0 round 8px)" }, "--progress-dur", delai + n++ * nb("--progress-stagger"));
      else if (o.l !== x.l || o.w !== x.w) jouer(x.e, { left: o.l, width: o.w }, { left: x.l, width: x.w }, "--resize-dur", delai);
    }
    const piste = document.querySelector("#dayTl .tl-track"); if (visible(piste)) for (const o of avant) if (!ici.some(x => x.c === o.c)) { o.e.onclick = null; o.e.inert = true; piste.append(o.e); jouer(o.e, { opacity: 1 }, { opacity: 0 }, "--rows-exit", delai, { fill: "both" }).onfinish = () => o.e.remove(); }
  }

  /* Une liste (la journée, les frais, le récap par OT). Une ligne de plus ouvre sa place et s'éclaire, une ligne retirée s'efface puis se replie.
     Quand l'une prend la place de l'autre (la première intervention d'un jour vide, par exemple), elle part de sa taille. */
  const cle = e => e.dataset.id || e.dataset.n || e.className;
  const texte = e => e.textContent;
  const contenu = z => [...z.children].filter(e => !("fantome" in e.dataset)).map(e => ({ e, c: cle(e), h: e.offsetHeight, t: texte(e) }));
  function communs(a, b) { // les lignes gardées, dans le même ordre avant et après
    const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)), p = [];
    for (let i = n; i--;) for (let j = m; j--;) t[i][j] = a[i].c === b[j].c ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    for (let i = 0, j = 0; i < n && j < m;) a[i].c === b[j].c ? p.push([i++, j++]) : t[i + 1][j] >= t[i][j + 1] ? i++ : j++;
    return p;
  }
  function liste(z, avant, delai = 0) {
    const ici = contenu(z), creux = parseFloat(getComputedStyle(z).rowGap) || 0; let n = 0, i = 0, j = 0;
    const tenir = (e, a) => { e.dataset.bouge = ""; a.onfinish = a.oncancel = () => delete e.dataset.bouge; }; // le bloc suit sa hauteur, ses coins restent ronds
    const eclairer = (e, d) => { if (!e.matches(".task:not(.midi),.exp")) return; e.style.setProperty("--retard", d + "ms"); e.dataset.neuf = ""; setTimeout(() => delete e.dataset.neuf, d + nb("--rows-flash-dur") + 50); };
    const taille = (x, h, d) => tenir(x.e, jouer(x.e, { height: h + "px", minHeight: "0px" }, { height: x.h + "px", minHeight: "0px" }, "--resize-dur", d));
    const fantome = o => { const e = o.e; e.dataset.fantome = ""; e.inert = true; e.onclick = null; e.setAttribute("aria-hidden", "true"); delete e.dataset.id; delete e.dataset.n; delete e.dataset.neuf; return e; };
    const ouvrir = x => {
      const d = delai + n++ * nb("--stagger-stagger");
      tenir(x.e, jouer(x.e, { height: "0px", minHeight: "0px", paddingBlock: "0px", marginBottom: -creux + "px" }, { height: x.h + "px", minHeight: "0px", marginBottom: "0px" }, "--rows-enter", d));
      jouer(x.e, { opacity: 0 }, { opacity: 1 }, "--rows-enter", d); eclairer(x.e, d);
    };
    const prendre = (x, o) => { // l'ancienne s'efface par-dessus la nouvelle
      const e = fantome(o); z.append(e); Object.assign(e.style, { position: "absolute", top: x.e.offsetTop + "px", left: x.e.offsetLeft + "px", right: x.e.offsetParent.clientWidth - x.e.offsetLeft - x.e.offsetWidth + "px", width: "auto", height: o.h + "px", minHeight: 0, margin: 0, pointerEvents: "none" });
      jouer(e, { opacity: 1 }, { opacity: 0 }, "--rows-collapse", delai, { fill: "both" }).onfinish = () => e.remove();
      if (x.h !== o.h) taille(x, o.h, delai); jouer(x.e, { opacity: 0 }, { opacity: 1 }, "--rows-collapse", delai); eclairer(x.e, delai);
    };
    const replier = (o, avantQui) => {
      const e = fantome(o); z.insertBefore(e, avantQui || null); e.dataset.bouge = "";
      jouer(e, { opacity: 1, translate: "0 0" }, { opacity: 0, translate: `0 ${-nb("--rows-distance")}px` }, "--rows-exit", delai, { fill: "both" });
      jouer(e, { height: o.h + "px", minHeight: "0px", marginBottom: "0px" }, { height: "0px", minHeight: "0px", paddingBlock: "0px", marginBottom: -creux + "px" }, "--rows-collapse", delai + nb("--rows-exit"), { fill: "both" }).onfinish = () => e.remove();
    };
    for (const [p, q] of [...communs(avant, ici), [avant.length, ici.length]]) {
      const partis = avant.slice(i, p), venus = ici.slice(j, q), o = avant[p], x = ici[q];
      venus.forEach((v, k) => partis[k] ? prendre(v, partis[k]) : ouvrir(v)); partis.slice(venus.length).forEach(v => replier(v, x?.e));
      if (o && x) { if (Math.abs(o.h - x.h) > 1) taille(x, o.h, delai); if (o.t !== x.t) eclairer(x.e, delai); }
      i = p + 1; j = q + 1;
    }
  }

  /* Un total : « 12h45 » devient « 15h00 », « 28,50 » devient « 43,50 ». On cale les deux sur le « h » ou la virgule ; les chiffres qui changent sortent et entrent.
     Le vrai texte est déjà le bon (il est lu, copié, testé) : par-dessus, un décor joue le mouvement, puis s'en va. */
  const NOMBRES = ["sumBar", "dTotal", "sTot", "sRepas", "sGaz", "sDiv", "sTva", "sNb"], nombre = id => id === "sumBar" ? $(id).querySelector("b") || $(id) : $(id);
  const decors = new WeakMap(), valeur = t => { const [, a, u, b] = t.match(/^(\d+)([h,]?)(\d*)/) || []; return u === "h" ? a * 60 + +b : +(a + "." + (b || 0)); };
  function noter(e) { // le texte et la place de chaque caractère à l'écran
    const n = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode(), t = n ? n.data : ""; if (!t || !visible(e)) return { t };
    const b = place(n.parentElement), r = document.createRange(), s = getComputedStyle(n.parentElement);
    return { t, g: b.left, h: b.top + (b.height - (parseFloat(s.lineHeight) || b.height)) / 2, s, x: [...t].map((_, i) => { r.setStart(n, i); r.setEnd(n, i + 1); return place(r).left; }) };
  }
  function ranger(e) { const d = decors.get(e); if (d) { clearTimeout(d.fin); d.g.remove(); delete e.dataset.anime; decors.delete(e); } }
  function chiffres(e, av, delai = 0) {
    const ap = noter(e); if (!av || av.t === ap.t) return; ranger(e); if (!av.x || !ap.x || !/^\d/.test(av.t) || !/^\d/.test(ap.t)) return;
    const z = place(e.offsetParent), g = document.createElement("span"), pivot = t => { const i = t.search(/[^\d]/); return i < 0 ? t.length : i; }, h0 = pivot(av.t), h1 = pivot(ap.t), dx = (av.x[h0] ?? av.x[h0 - 1]) - (ap.x[h1] ?? ap.x[h1 - 1]); let n = 0;
    g.className = "t-digit-group"; g.setAttribute("aria-hidden", "true");
    for (const p of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "fontVariantNumeric", "color"]) g.style[p] = ap.s[p];
    for (const [k, v] of Object.entries({ left: ap.g - z.left + "px", top: ap.h - z.top + "px", "--sens": valeur(ap.t) < valeur(av.t) ? -1 : 1, "--retard": delai + "ms" })) g.style.setProperty(k, v);
    const poser = (classe, o, i, de, a) => { const x = document.createElement("span"); x.className = classe; x.textContent = o.t[i]; x.style.left = o.x[i] - ap.g + "px"; x.style.setProperty("--digit-i", n);
      g.append(x); if (de !== a) jouer(x, { translate: de + "px" }, { translate: a + "px" }, "--resize-dur", delai, { fill: "both" }); return x; };
    for (let k = -Math.max(h0, h1); k < Math.max(av.t.length - h0, ap.t.length - h1); k++) { // colonne par colonne, de part et d'autre du « h » ou de la virgule
      const i = h0 + k, j = h1 + k, ancien = av.t[i], neuf = ap.t[j];
      if (ancien === neuf) { poser("t-digit", ap, j, av.x[i] - ap.x[j], 0).dataset.same = ""; continue; }
      if (ancien) poser("t-digit-old", av, i, 0, -dx);
      if (neuf) poser("t-digit", ap, j, dx, 0);
      n++;
    }
    e.after(g); e.dataset.anime = "";
    decors.set(e, { g, fin: setTimeout(() => ranger(e), delai + nb("--digit-dur") + nb("--digit-enter-delay") + n * nb("--digit-stagger") + 30) });
  }

  /* ---------- l'écran entier ---------- */
  const PAGES = ["H", "R", "F", "P"], LISTES = ["tasks", "expList", "rcList"], PLUS = ["copyPrev", "addMidi", "addAbs", "wToday"], HAUT = ["btnRecap", "btnFrais", "btnProfil"], FORMS = ["taskForm", "midiForm", "absForm"];
  const formulaire = () => FORMS.some(id => !$(id).hidden), carte = () => $("tasks").parentElement, haut = e => visible(e) ? place(e).top : null;
  const lieu = () => ({ page: view, semaine: iso(weekStart), jour: selDay, mois: +month, q: $("rcSearch").value });
  let vu = null, avant = null; // où l'on était ; ce qui était affiché
  function photo() {
    const l = {}; for (const id of LISTES) if (visible($(id))) l[id] = contenu($(id));
    return { form: formulaire(), jour: [...$("days").children].findIndex(j => j.classList.contains("sel")), barres: barres().map(u => u.style.height), heures: [...document.querySelectorAll("#days .hv")].map(e => e.textContent), frise: blocs(), listes: l,
      hauts: [$("sumBar"), carte(), $("tasks")].map(haut), nombres: Object.fromEntries(NOMBRES.map(id => [id, noter(nombre(id))])), compte: $("dCount").textContent, plus: Object.fromEntries(PLUS.map(id => [id, visible($(id)) && $(id).textContent])), boutons: HAUT.map(id => $(id).textContent) };
  }
  // À appeler avant de toucher à l'écran : l'appli peut se redessiner plusieurs fois de suite, on compare une seule fois, juste avant l'affichage.
  function prevenir() { if (avant) return; if (!bouge()) { vu = null; return; } avant = photo(); requestAnimationFrame(comparer); }
  function comparer() {
    const av = avant, la = vu, ici = vu = lieu(); avant = null; if (!bouge()) return;
    const delai = av.form && !formulaire() ? nb("--sheet-close-dur") / 2 : 0; // un formulaire se referme : on le laisse dégager
    if (!la) { if (ici.page === "H") { histogramme(); frise([]); monter($("tasks").children); } return; } // l'appli vient de s'ouvrir
    HAUT.forEach((id, n) => { if ($(id).textContent !== av.boutons[n]) remplacer($(id)); });
    const s = sens(PAGES.indexOf(ici.page), PAGES.indexOf(la.page)), tourner = (...ids) => ids.forEach(id => chiffres(nombre(id), av.nombres[id], delai));
    if (s) { glisser(document.querySelectorAll("main>section:not([hidden])>.card,main>section:not([hidden])>div>*"), s); if (ici.page === "H") histogramme(); return; } // on change de rubrique
    if (ici.page === "H") {
      const sem = sens(ici.semaine, la.semaine), jour = sem || sens(ici.jour, la.jour), dy = n => av.hauts[n] == null ? 0 : av.hauts[n] - haut([$("sumBar"), carte(), $("tasks")][n]), dp = dy(0), dc = dy(1);
      tourner("sumBar"); for (const id of PLUS) if (visible($(id)) && av.plus[id] !== $(id).textContent) av.plus[id] ? remplacer($(id), delai) : eclore($(id), delai);
      decaler([$("sumBar")], dp); decaler([carte()], dc);
      if (sem) { glisser([document.querySelector(".panel .lbl")], sem); glisser([$("days")], sem, dp); histogramme(); } else histogramme(av.barres, delai);
      if (jour) { glisser([carte().querySelector(".nav"), $("dayTl"), $("tasks"), carte().querySelector(".total")], jour); frise([]); if (!sem) choisirJour(av.jour); return; }
      tourner("dTotal"); if (av.compte !== $("dCount").textContent) remplacer($("dCount"), delai);
      document.querySelectorAll("#days .hv").forEach((e, n) => { if (e.textContent !== av.heures[n]) remplacer(e, delai); });
      frise(av.frise, delai); const suite = [...carte().children]; decaler(suite.slice(suite.indexOf($("tasks"))), dy(2) - dc, delai); // la frise vient d'apparaître, ou de partir
      if (av.listes.tasks) liste($("tasks"), av.listes.tasks, delai);
    } else if (ici.page === "F") {
      const m = sens(ici.mois, la.mois); tourner("sTot", "sRepas", "sGaz", "sDiv", "sTva", "sNb");
      if (m) glisser([document.querySelector("#vFrais .lbl"), $("expList")], m); else if (av.listes.expList) liste($("expList"), av.listes.expList, delai);
    } else if (ici.page === "R" && ici.q === la.q && av.listes.rcList) liste($("rcList"), av.listes.rcList, delai); // pendant une recherche, tout de suite
  }
  // Le jour choisi : son fond glisse jusqu'à lui
  function choisirJour(n) {
    const J = [...$("days").children], ici = J.find(j => j.classList.contains("sel")), la = J[n]; if (!la || !ici || la === ici) return;
    jouer(ici, { transform: `translateX(${la.offsetLeft - ici.offsetLeft}px)` }, { transform: "translateX(0px)" }, "--tabs-dur", 0, { pseudoElement: "::after" });
  }

  /* ---------- formulaires, messages, erreurs ---------- */
  // Ce qu'on ferme (formulaire, message, aperçu) s'en va en douceur, puis disparaît vraiment. Entre les deux, plus rien n'y répond.
  const VERS = {
    form: e => [{ transform: `translateY(${+e.dataset.tire || 0}px)` }, { transform: "translateY(100%)" }, "--sheet-close-dur"], // il redescend, depuis le doigt si on l'a tiré
    toast: e => [message(1), message(0), "--toast-close"],
    apercu: e => [{ height: e.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0, paddingBlock: "0px", marginBottom: -creuxDe(e) + "px" }, "--resize-dur"],
    barre: () => [{ translate: "0 0" }, { translate: "0 140%" }, "--sheet-close-dur"],
  };
  const message = v => v ? { opacity: 1, translate: "0 0", scale: 1, filter: "blur(0px)" } : { opacity: 0, translate: `0 ${nb("--toast-distance")}px`, scale: nb("--toast-scale"), filter: `blur(${nb("--toast-blur")}px)` };
  function suivreOuverture(e, genre, ouvre) {
    let part = null; const fin = () => { part?.cancel(); part = null; delete e.dataset.ferme; e.inert = false; };
    new MutationObserver(l => {
      const ouvert = l[0].oldValue == null; if (!bouge()) return;
      if (e.hidden && ouvert) { e.dataset.ferme = ""; e.inert = true; part = jouer(e, ...VERS[genre](e), 0, { fill: "both" }); part.onfinish = fin; }
      else if (!e.hidden) { fin(); ouvre?.(e, ouvert); }
      delete e.dataset.tire;
    }).observe(e, { attributes: true, attributeOldValue: true, attributeFilter: ["hidden"] });
  }
  // Le contenu d'un formulaire change de hauteur (message, suggestions, heures d'absence) : il s'étire ou se resserre par le haut, le bas ne bouge pas
  function suivreHauteur(f) {
    let la = null, pause = null; const mesure = () => f.hidden ? null : { h: f.offsetHeight, y: new Map([...f.children].filter(e => e.offsetHeight).map(e => [e, e.offsetTop - f.offsetHeight])) };
    new ResizeObserver(() => {
      if (pause) return; const ici = mesure(), av = la, dy = ici && av && ici.h - av.h; la = ici; if (!dy || Math.abs(dy) < 1 || !bouge()) return;
      const s = getComputedStyle(f), r = s.borderTopLeftRadius, p = parseFloat(s.paddingTop);
      if (dy > 0) jouer(f, { clipPath: `inset(${dy}px 0 0 0 round ${r} ${r} 0 0)` }, { clipPath: `inset(0px 0 0 0 round ${r} ${r} 0 0)` }, "--resize-dur");
      else { pause = jouer(f, { paddingTop: p - dy + "px" }, { paddingTop: p + "px" }, "--resize-dur"); pause.onfinish = pause.oncancel = () => { pause = null; la = mesure(); }; }
      for (const [e, y] of ici.y) { const d = av.y.has(e) ? av.y.get(e) - y : 0; if (Math.abs(d) >= 1) jouer(e, { translate: `0 ${d}px` }, { translate: "0 0" }, "--resize-dur"); }
    }).observe(f);
  }
  // Une erreur : le message apparaît, et le champ à corriger tremble
  const CHAMPS = { tErr: ["tStart", "tEnd"], mErr: ["mStart", "mEnd"], aErr: ["absDe", "absA"], eErr: ["eTtc"] };
  function erreur(p) {
    const t = p.textContent, vides = CHAMPS[p.id].filter(id => !$(id).value), ids = /n° d'OT/.test(t) ? ["tOt"] : /date/.test(t) ? ["eDate"] : vides.length ? vides : CHAMPS[p.id].slice(/après/.test(t) ? -1 : 0);
    jouer(p, { opacity: 0 }, { opacity: 1 }, "--error-dur"); const d = nb("--shake-distance"), o = nb("--shake-overshoot"), easing = reglage("--ease-smooth-out");
    ids.forEach(id => $(id).animate([0, d, -d, o, 0].map(x => ({ translate: x + "px", easing })), { duration: nb("--shake-dur") }));
  }
  // Un PDF est parti : une coche se dessine à la place du texte du bouton, puis le texte revient
  function fait(b = document.querySelector("#abarIn .main")) {
    if (!b) return; clearTimeout(b.fin); b.querySelector(".coche")?.remove(); b.insertAdjacentHTML("beforeend", '<svg class="coche" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'); void b.offsetWidth; b.dataset.fait = "";
    b.fin = setTimeout(() => { delete b.dataset.fait; b.fin = setTimeout(() => b.querySelector(".coche")?.remove(), nb("--done-swap")); }, nb("--done-hold"));
  }

  /* ---------- quand le téléphone lit une fiche ou un ticket ---------- */
  // Les cases qu'il vient de remplir s'allument l'une après l'autre
  const cascade = ids => ids.map($).filter(visible).forEach((e, i) => { const d = i * nb("--fill-stagger"); jouer(e, { filter: `blur(${nb("--reveal-blur")}px)`, opacity: .3 }, { filter: "blur(0px)", opacity: 1 }, "--reveal-dur", d); e.style.setProperty("--retard", d + "ms"); e.dataset.lu = ""; setTimeout(() => delete e.dataset.lu, d + nb("--rows-flash-dur") + 50); });
  function lecture(texte, ids) { let av = null; new MutationObserver(() => { if ($(texte).querySelector(".spin")) av ||= ids.map(id => $(id).value); else if (av) { const v = av; av = null; if (bouge()) { remplacer($(texte)); cascade(ids.filter((id, i) => $(id).value !== v[i])); } } }).observe($(texte), { childList: true }); }

  function brancher() {
    // 1. avant chaque appui et chaque fois que l'appli se redessine
    document.addEventListener("click", prevenir, true);
    addEventListener("resize", () => NOMBRES.forEach(id => ranger($(id)))); // téléphone tourné en plein mouvement : les chiffres ne sont plus à leur place
    const autour = f => function (...a) { prevenir(); return f.apply(this, a); };
    render = autour(render); renderWeek = autour(renderWeek); renderMonth = autour(renderMonth); renderRecap = autour(renderRecap);

    // 2. la pastille de la durée d'absence
    new MutationObserver(l => {
      if (!bouge()) return; const av = new Map(); for (const m of l) if (!av.has(m.target)) av.set(m.target, m.oldValue);
      const choisi = b => b.getAttribute("aria-pressed") === "true";
      for (const [b, o] of av) if (choisi(b) && o !== "true") pastille(b, [...av].find(([x, y]) => x !== b && y === "true" && !choisi(x))?.[0]);
    }).observe($("absDur"), { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ["aria-pressed"] });

    // 3. ce qui s'ouvre et se ferme : formulaires, messages, barre du bas, rappels, aperçus
    FORMS.map($).forEach(f => { suivreOuverture(f, "form", (e, deja) => deja || jouer(e, { transform: "translateY(100%)" }, { transform: "translateY(0)" }, "--sheet-open-dur")); suivreHauteur(f); });
    suivreOuverture($("toast"), "toast", (t, deja) => deja ? remplacer(t.lastChild) : jouer(t, message(0), message(1), "--toast-open"));
    suivreOuverture($("abar"), "barre", (e, deja) => deja || jouer(e, { translate: "0 140%" }, { translate: "0 0" }, "--sheet-open-dur"));
    ["expForm", "bkRemind", "instRemind"].forEach(id => suivreOuverture($(id), "apercu", (e, deja) => deja || !vu || !visible(e) || deplier(e)));
    ["wPreview", "mPreview"].forEach(id => suivreOuverture($(id), "apercu", e => setTimeout(() => monter(e.querySelectorAll("canvas,.hint")), 0)));
    ["absDurBox", "absHBox", "clSug", "tAtHint"].forEach(id => new MutationObserver(() => { if (bouge() && visible($(id))) jouer($(id), { opacity: 0 }, { opacity: 1 }, "--resize-dur"); }).observe($(id), { attributes: true, attributeFilter: ["hidden"] }));
    Object.keys(CHAMPS).forEach(id => new MutationObserver(() => { if (bouge() && visible($(id))) erreur($(id)); }).observe($(id), { attributes: true, attributeFilter: ["hidden"], childList: true }));

    // 4. les petits textes qui changent : « Confirmer ? », temps total
    for (const id of ["tDel", "eDel", "tCalc", "absCalc", "mCalc"]) { let t = $(id).textContent; new MutationObserver(() => { const n = $(id).textContent; if (n !== t && n && t && bouge()) remplacer($(id)); t = n; }).observe($(id), { childList: true, characterData: true, subtree: true }); }

    // 5. la lecture d'une fiche OT ou d'un ticket
    lecture("tScanTxt", ["tOt", "tMat", "tClient"]); lecture("eStatus", ["eDate", "eCat", "eTtc", "eTva"]);

    // 6. le détail d'une OT du récap : il s'ouvre et se referme en douceur
    $("rcList").addEventListener("click", e => {
      const d = e.target.closest("summary")?.parentElement; if (!d || !bouge()) return; const j = d.querySelector(".rc-days"), ferme = { height: "0px", paddingBlock: "0px", opacity: 0 };
      if (!d.open) return requestAnimationFrame(() => { if (visible(j)) { j.dataset.bouge = ""; jouer(j, ferme, { height: j.offsetHeight + "px", opacity: 1 }, "--resize-dur").onfinish = () => delete j.dataset.bouge; } });
      e.preventDefault(); if (j.inert) return; j.inert = true; j.dataset.bouge = ""; jouer(j, { height: j.offsetHeight + "px", opacity: 1 }, ferme, "--sheet-close-dur").onfinish = () => { d.open = false; j.inert = false; delete j.dataset.bouge; };
    });
  }
  return { brancher, fait, bouge };
})();
