// Tests automatiques de « Mes heures Allin ».
// Chaque test ouvre l'appli comme sur un téléphone, avec de fausses données. Rien ne sort vers Internet.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");

const RACINE = path.join(__dirname, "..");
const ADRESSE = "http://appli.test/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2" };
const LS = "allin-heures-v1";
const PROFIL = { prenom: "Jean", nom: "Dupont", matricule: "123", lieu: "CZ", midi: { start: "12:00", end: "13:00" } };

// Ouvre l'appli. « docs » : ce qui est déjà enregistré sur le téléphone (null = toute première ouverture).
// « date » : le jour du téléphone (par défaut le mardi 10 mars 2026).
async function ouvrir(page, docs = { profil: PROFIL }, { date = "2026-03-10T09:00:00+01:00" } = {}) {
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(String(e)));
  page.on("dialog", d => d.accept());
  await page.clock.setFixedTime(new Date(date));
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin + "/" !== ADRESSE) return route.abort(); // rien ne sort vers Internet
    const f = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const fichier = path.join(RACINE, f);
    if (!fichier.startsWith(RACINE) || !fs.existsSync(fichier)) return route.fulfill({ status: 404, body: "" });
    route.fulfill({ body: fs.readFileSync(fichier), contentType: TYPES[path.extname(fichier)] || "application/octet-stream" });
  });
  if (docs) await page.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [LS, JSON.stringify(docs)]);
  await page.goto(ADRESSE);
  await expect(page.locator("#syncInfo")).toContainText("sur ce téléphone");
  return erreurs;
}
// ce qui est enregistré sur le téléphone
const stock = page => page.evaluate(k => JSON.parse(localStorage.getItem(k) || "{}"), LS);
// ce qui est écrit sur les feuilles de la semaine (PDF)
const textesFeuille = page => page.evaluate(() => { const out = []; weekDoc(() => { const d = new window.jspdf.jsPDF({ unit: "mm", format: "a4" }); const t = d.text.bind(d); d.text = (s, ...a) => { out.push(String(s)); return t(s, ...a); }; return d; }); return out; });

async function saisirIntervention(page, { de = "08:00", a = "10:00", ot = "62618", client = "GAEC DU TEST", hs = null } = {}) {
  await page.click("#addTask");
  await page.selectOption("#tStart", de);
  await page.selectOption("#tEnd", a);
  await page.fill("#tOt", ot);
  await page.fill("#tClient", client);
  if (hs) await page.selectOption("#tHs", hs);
  await page.click("#tSave");
}

test("1re ouverture : le profil est demandé, puis l'appli s'ouvre sans erreur", async ({ page }) => {
  const erreurs = await ouvrir(page, null);
  await expect(page.locator("#vProfil")).toBeVisible();
  await expect(page.locator("#pRecap")).not.toBeChecked(); // « Récap OT » décoché pour un nouveau profil
  await page.click("#pSave");
  await expect(page.locator("#pErr")).toBeVisible(); // nom et prénom obligatoires
  await page.fill("#pPrenom", "Jean");
  await page.fill("#pNom", "Dupont");
  await page.click("#pSave");
  await expect(page.locator("#vHeures")).toBeVisible();
  await expect(page.locator("#btnRecap")).toBeHidden();
  await expect(page.locator("#btnFrais")).toBeHidden();
  expect(erreurs).toEqual([]);
});

test("heures : une intervention saisie est enregistrée et retrouvée à la réouverture", async ({ page }) => {
  await ouvrir(page);
  await saisirIntervention(page);
  await expect(page.locator("#tasks")).toContainText("GAEC DU TEST");
  await expect(page.locator("#dTotal")).toHaveText("2h00");
  expect((await stock(page))["j_2026-03-10"].tasks[0]).toMatchObject({ start: "08:00", end: "10:00", ot: "62618", client: "GAEC DU TEST" });
  await page.reload();
  await expect(page.locator("#tasks")).toContainText("GAEC DU TEST");
});

test("heures : une intervention qui chevauche une autre est découpée autour d'elle", async ({ page }) => {
  await ouvrir(page);
  await saisirIntervention(page, { de: "09:00", a: "10:00", ot: "1" });
  await saisirIntervention(page, { de: "08:00", a: "11:00", ot: "2" });
  const t = (await stock(page))["j_2026-03-10"].tasks.filter(x => x.ot === "2").map(x => x.start + "-" + x.end).sort();
  expect(t).toEqual(["08:00-09:00", "10:00-11:00"]);
  await expect(page.locator("#dTotal")).toHaveText("3h00");
});

test("heures : une fin avant le début est refusée", async ({ page }) => {
  await ouvrir(page);
  await page.click("#addTask");
  await page.selectOption("#tStart", "10:00");
  await page.selectOption("#tEnd", "09:00");
  await page.click("#tSave");
  await expect(page.locator("#tErr")).toBeVisible();
});

test("heures sup : dans l'intervention, imprimées en bas de la feuille, pas recopiées avec la veille", async ({ page }) => {
  await ouvrir(page);
  await saisirIntervention(page, { hs: "90" });
  await expect(page.locator("#tasks")).toContainText("dont 1h30 sup");
  const textes = await textesFeuille(page);
  expect(textes).toContain("62618");
  expect(textes).toContain("1h30");
  await page.locator("#days .day").nth(2).click(); // mercredi
  await page.click("#copyPrev");
  await expect.poll(async () => ((await stock(page))["j_2026-03-11"] || { tasks: [] }).tasks.length).toBe(1);
  expect((await stock(page))["j_2026-03-11"].tasks[0].hs).toBeUndefined();
});

test("bug corrigé : les anciennes heures sup du jour s'affichent dès l'ouverture", async ({ page }) => {
  await ouvrir(page, { profil: PROFIL, "j_2026-03-10": { tasks: [{ id: "a", start: "08:00", end: "10:00", ot: "1" }], hs: [{ ot: "62618", h: "2h" }] } });
  await page.click("#addAbs");
  await expect(page.locator("#hsOld")).toBeVisible();
  await expect(page.locator(".hsOt")).toHaveValue("62618");
});

test("absence : congé du matin, affiché, et imprimé dans la grille et en bas de la feuille", async ({ page }) => {
  await ouvrir(page);
  await page.click("#addAbs");
  await expect(page.locator("#dLieu")).toHaveCount(0); // plus de case « Lieu du jour »
  await expect(page.locator("#absDurBox")).toBeHidden();
  await page.click("#absSug >> text=Congé");
  await expect(page.locator("#absDur button[data-v=jour]")).toHaveAttribute("aria-pressed", "true");
  await page.click("#absDur button[data-v=matin]");
  await page.click("#dSave");
  expect((await stock(page))["j_2026-03-10"]).toMatchObject({ absence: "Congé", absDuree: "matin" });
  await expect(page.locator("#addAbs")).toHaveText("Absence : Congé (matin)");
  await saisirIntervention(page, { de: "13:30", a: "17:15" });
  await expect(page.locator("#dTotal")).toHaveText("3h45");
  const textes = await textesFeuille(page);
  expect(textes).toContain("Congé (matin)");
  expect(textes).toContain("ABSENCE : CONGÉ");
  expect(textes).toContain("08h15 - 12h00");
});

test("absence : récup en heures choisies, non comptées, sans « trou », imprimée", async ({ page }) => {
  await ouvrir(page);
  await saisirIntervention(page);
  await page.click("#addAbs");
  await page.click("#absSug >> text=Récup");
  await expect(page.locator("#absDur button[data-v=heures]")).toHaveAttribute("aria-pressed", "true");
  await page.selectOption("#absDe", "16:00");
  await page.selectOption("#absA", "14:00");
  await page.click("#dSave");
  await expect(page.locator("#aErr")).toBeVisible(); // fin avant le début
  await page.selectOption("#absDe", "14:00");
  await page.selectOption("#absA", "16:30");
  await page.click("#dSave");
  await expect(page.locator("#addAbs")).toHaveText("Absence : Récup de 14h00 à 16h30 (2h30)");
  await expect(page.locator("#dTotal")).toHaveText("2h00");
  await expect(page.locator("#dayTl .tl-blk.abs")).toHaveCount(1);
  const textes = await textesFeuille(page);
  expect(textes).toContain("Récup de 14h00 à 16h30 (2h30)");
  expect(textes).toContain("ABSENCE : RÉCUP");
  // effacer le motif retire toute l'absence
  await page.click("#tasks .task.abs");
  await page.fill("#dAbs", "");
  await page.click("#dSave");
  const j = (await stock(page))["j_2026-03-10"];
  expect(j.absence).toBe("");
  expect(j.absDuree).toBeUndefined();
});

test("absence : une récup le vendredi finit à 16h20 par défaut", async ({ page }) => {
  await ouvrir(page, undefined, { date: "2026-03-13T09:00:00+01:00" });
  await page.click("#addAbs");
  await page.click("#absSug >> text=Récup");
  await expect(page.locator("#absA")).toHaveValue("16:20");
});

test("semaine : jours vides sans tiret, total affiché une seule fois", async ({ page }) => {
  await ouvrir(page);
  await saisirIntervention(page);
  const v = await page.locator("#days em.hv").allTextContents();
  expect(v.filter(x => x === "")).toHaveLength(6);
  await expect(page.locator("#wInfo")).toHaveText("");
});

test("jours fériés : rien à saisir sauf si « J'ai travaillé ce jour »", async ({ page }) => {
  await ouvrir(page, undefined, { date: "2026-05-01T09:00:00+02:00" });
  await expect(page.locator("#dCount")).toHaveText("Férié");
  await expect(page.locator("#addTask")).toBeHidden();
  await page.click("#ferWork");
  await expect(page.locator("#addTask")).toBeVisible();
});

test("PDF : la semaine est produite, avec le bon numéro de semaine en fin d'année", async ({ page }) => {
  await ouvrir(page);
  await saisirIntervention(page);
  const r = await page.evaluate(() => { const x = weekDoc(); return { nom: x.name, debut: x.doc.output().slice(0, 4) }; });
  expect(r).toEqual({ nom: "Heures_S11_2026.pdf", debut: "%PDF" });
  const noms = await page.evaluate(() => {
    const t = { tasks: [{ id: "a", start: "08:00", end: "09:00" }], hs: [] };
    docs.set("j_2026-12-29", t); docs.set("j_2027-01-05", t);
    weekStart = new Date(2026, 11, 28); const a = weekDoc().name;
    weekStart = new Date(2027, 0, 4); const b = weekDoc().name;
    return [a, b];
  });
  expect(noms).toEqual(["Heures_S53_2026.pdf", "Heures_S1_2027.pdf"]);
});

test("sécurité : des données piégées s'affichent comme du texte, sans exécuter de code", async ({ page }) => {
  const piege = '"><img src=x onerror="window.__pirate=1">';
  const erreurs = await ouvrir(page, { profil: PROFIL, "j_2026-03-10": { tasks: [{ id: "t1" + piege, start: "08:00", end: "10:00", ot: "1" + piege, client: "EARL" + piege }], hs: [], absence: "Congé" + piege } });
  await expect(page.locator("#tasks")).toContainText("EARL");
  expect(await page.evaluate(() => window.__pirate)).toBeUndefined();
  expect(await page.locator("img[src=x]").count()).toBe(0);
  expect(erreurs).toEqual([]);
});

test("import : une sauvegarde abîmée ne bloque pas l'appli, le bon est repris", async ({ page }) => {
  await ouvrir(page);
  const fichier = test.info().outputPath("sauvegarde.json");
  fs.writeFileSync(fichier, JSON.stringify({ docs: { "j_2026-03-02": { tasks: "x" }, "j_2026-03-03": { tasks: [{ start: 8 }] }, "f_1": { date: 5 }, "j_2026-03-04": { tasks: [{ id: "z", start: "09:00", end: "10:00", client: "BON" }], hs: [] } } }));
  await page.click("#btnProfil");
  await page.setInputFiles("#accImport", fichier);
  await expect.poll(async () => Object.keys(await stock(page)).filter(k => k.startsWith("j_")).sort()).toEqual(["j_2026-03-04"]);
  await page.reload();
  await expect(page.locator("#wTitle")).toContainText("Semaine");
});

test("options du profil : Récap OT et Note de frais ajoutent leur bouton en haut", async ({ page }) => {
  await ouvrir(page, { profil: { ...PROFIL, recap: false } }); // profil enregistré avec les deux cases décochées
  await expect(page.locator("#btnRecap")).toBeHidden();
  await saisirIntervention(page);
  await page.click("#btnProfil");
  await page.check("#pRecap");
  await page.check("#pFrais");
  await page.click("#pSave");
  await expect(page.locator("#btnRecap")).toBeVisible();
  await expect(page.locator("#btnFrais")).toBeVisible();
  await page.click("#btnRecap");
  await expect(page.locator("#rcList")).toContainText("OT 62618");
  await page.click("#btnFrais");
  await expect(page.locator("#vFrais")).toBeVisible();
});

test("profil ancien (sans le réglage Récap OT) : le bouton reste là", async ({ page }) => {
  await ouvrir(page, { profil: { prenom: "Jean", nom: "Dupont" } });
  await expect(page.locator("#btnRecap")).toBeVisible();
});

test("installation : tous les fichiers gardés hors ligne existent, et la page ne contacte que son site", () => {
  const sw = fs.readFileSync(path.join(RACINE, "sw.js"), "utf8");
  const liste = JSON.parse(sw.match(/const SHELL = (\[[^\]]*\]);/)[1]);
  for (const f of liste) expect(fs.existsSync(path.join(RACINE, f === "./" ? "index.html" : f)), f).toBe(true);
  const page = fs.readFileSync(path.join(RACINE, "index.html"), "utf8");
  for (const m of page.matchAll(/<script src="([^"]+)"/g)) expect(fs.existsSync(path.join(RACINE, m[1])), m[1]).toBe(true);
  expect(page).toContain("connect-src 'self'");
  expect(fs.existsSync(path.join(RACINE, "installer.html"))).toBe(true);
});

// Glisse un doigt sur l'écran (comme un vrai toucher), de (x, y) jusqu'à dy pixels plus bas.
async function glisser(page, x, y, dy, { pas = 10, attente = 16 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const t = (type, yy) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: yy }] });
  await t("touchStart", y);
  for (let i = 1; i <= pas; i++) { await t("touchMove", y + dy * i / pas); await page.waitForTimeout(attente); }
  await t("touchEnd", y + dy);
}
test.describe("formulaire en feuille", () => {
  test.use({ hasTouch: true });
  test("on le ferme en le descendant avec le doigt, n'importe où dessus ; un petit mouvement lent ne le ferme pas", async ({ page }) => {
    const erreurs = await ouvrir(page, undefined);
    await page.click("#addTask");
    await expect(page.locator("#taskForm")).toBeVisible();
    await page.waitForTimeout(500);
    const box = await page.locator("#tfTitle").boundingBox(); // le doigt sur le titre, pas sur la petite barre grise
    await glisser(page, box.x + 40, box.y + 5, 30, { pas: 6, attente: 60 });
    await page.waitForTimeout(400);
    await expect(page.locator("#taskForm")).toBeVisible();
    await glisser(page, box.x + 40, box.y + 5, 250);
    await expect(page.locator("#taskForm")).toBeHidden();
    await expect(page.locator("#addTask")).toBeVisible();
    expect(erreurs).toEqual([]);
  });
});

// ---------- fiche OT photographiée : n° d'OT, client, matériel ----------
// (fiches inventées : aucun vrai client dans les tests)
test("fiche OT : le texte lu donne le n° d'OT, le client et le matériel", async ({ page }) => {
  await ouvrir(page);
  const r = await page.evaluate(() => {
    const t1 = parseOT("FICHE INTERVENTION CLIENT N° CZ00061234 |\n| TRACTEUR 4 Roues Motrices 1\n=. FENDT Type : 724 NS : WAB12345 Intervention : Atelier\nType:Répar.Ate");
    const t2 = parseOT("À FICHE INTERVENTION CESSION N° CZ00060007\nE Parc : 86000001 TRACTEUR 4 Roues Motrices\n2 VALTRA Type : Nt35D NS : YK5N135 Intervention : Atelier");
    const t3 = parseOT("ENTRETIEN Débroussailleuse\nKUHN Type : PROLONGER GIl NS : KAUA1056");
    return [t1, t2, t3, parseClient("i0| GAEC DES ESSAIS\n| 1 RUE DU MOULIN\n79000 NIORT"),
      parseClient("0| AA GARANTIE MATERIEL NEUF\nPour: EARL DU BOCAGE (012345)\nCHEZ MR TEST")];
  });
  expect(r[0]).toMatchObject({ ot: "61234", mat: "Tracteur Fendt 724" });
  expect(r[1]).toMatchObject({ ot: "60007", mat: "Tracteur Valtra N135D" });
  expect(r[2]).toMatchObject({ mat: "Débroussailleuse Kuhn PROLONGER GII" });
  expect(r[3]).toBe("GAEC DES ESSAIS");
  expect(r[4]).toBe("AA GARANTIE MATERIEL NEUF\nEARL DU BOCAGE"); // fiche de cession : les deux, sur deux lignes
});

test("fiche OT : la photo de la fiche remplit l'intervention (lecture sur le téléphone)", async ({ page, browser }) => {
  test.setTimeout(90000);
  // une fausse fiche, dessinée comme les vraies, puis « photographiée »
  const p2 = await browser.newPage({ viewport: { width: 1500, height: 1100 } });
  await p2.setContent(`<body style="margin:0;background:#f4f1e8;font-family:Arial,sans-serif;color:#111;position:relative;width:1500px;height:1100px">
    <div style="position:absolute;left:186px;top:40px;font:bold 28px Arial">ALLIN</div>
    <div style="position:absolute;left:186px;top:80px;font:17px Arial;line-height:22px">SAS au capital de 106 499 euros<br>BP11 - ZA de l'Avenir<br>79160 - COULONGES SUR L'AUTIZE</div>
    <div style="position:absolute;left:362px;top:222px;font:bold 21px Arial">FICHE INTERVENTION CLIENT &nbsp; N° &nbsp;CZ00061234</div>
    <div style="position:absolute;left:170px;top:265px;width:615px;height:140px;border:2px solid #111"></div>
    <div style="position:absolute;left:785px;top:265px;width:585px;height:160px;border:2px solid #111"></div>
    <div style="position:absolute;left:182px;top:272px;font:bold 17px Arial">N°Client &nbsp; Atelier/V.D. &nbsp; Enregistré le &nbsp; Par &nbsp; Folio</div>
    <div style="position:absolute;left:182px;top:300px;font:17px Arial">020000 &nbsp; 01 AGRI &nbsp; Lun 02/11/26 11:53 &nbsp; AFBL &nbsp; 1/1</div>
    <div style="position:absolute;left:182px;top:335px;font:17px Arial">Nature: Payant Garantie Contrat &nbsp; <b>Type:Répar.Ate</b></div>
    <div style="position:absolute;left:795px;top:275px;font:17px Arial;line-height:22px"><b>GAEC DES ESSAIS</b><br>1 RUE DU MOULIN<br>79000 NIORT<br>&nbsp;06.00.00.00.00</div>
    <div style="position:absolute;left:172px;top:420px;font:17px Arial;line-height:22px"><b>TRACTEUR 4 Roues Motrices</b><br>FENDT &nbsp;Type : 724 &nbsp;NS : WAB12345</div>
    <div style="position:absolute;left:795px;top:440px;font:17px Arial">Intervention : Atelier</div>
    <div style="position:absolute;left:150px;top:600px;width:1260px;height:30px;background:#bbb;font:bold 17px Arial;text-align:center;line-height:30px">Travaux demandés</div>
    <div style="position:absolute;left:155px;top:640px;font:17px Arial">VOIR FUITE HYDRAULIQUE</div></body>`);
  const photo = await p2.screenshot({ type: "jpeg", quality: 85 });
  await p2.close();
  const erreurs = await ouvrir(page);
  await page.click("#addTask");
  await page.setInputFiles("#tScan", { name: "fiche.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.locator("#tOt")).toHaveValue("61234", { timeout: 60000 });
  await expect(page.locator("#tClient")).toHaveValue("GAEC DES ESSAIS");
  await expect(page.locator("#tMat")).toHaveValue("Tracteur Fendt 724");
  await expect(page.locator("#toast")).toContainText("Fiche lue");
  expect(erreurs).toEqual([]);
});

/* ---------- animations ---------- */
const REPOS = () => document.getAnimations().every(a => a.effect.getTiming().iterations === Infinity) && !document.querySelector(".abar.kb,[data-ferme],[data-fantome],[data-bouge],[data-neuf],[data-anime],.t-digit-group,.coche,main [inert]");
const auRepos = async page => { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.waitForFunction(REPOS); }; // le mouvement commence à l'image suivante
const SEMAINE = () => ({ profil: { ...PROFIL, recap: true, frais: true }, "j_2026-03-10": { tasks: [{ id: "a", start: "08:15", end: "10:30", ot: "70111", client: "PREMIER" }], hs: [] }, "j_2026-03-09": { tasks: [{ id: "b", start: "08:15", end: "17:15", ot: "70112", client: "SECOND" }], hs: [] }, f_1: { date: "2026-03-04", cat: "carburant", ttc: 61.2, tva: 10.2 } });

test("animations : une fois l'écran au repos, tout est exactement comme sans elles", async ({ browser }) => {
  test.setTimeout(90000);
  const vues = [];
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "fr-FR", timezoneId: "Europe/Paris", serviceWorkers: "block", reducedMotion });
    await page.addInitScript(() => { Element.prototype.scrollIntoView = () => {}; }); // le défilement doux n'est pas une de nos animations
    const erreurs = await ouvrir(page, SEMAINE()), l = [];
    const voir = async () => { await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await auRepos(page); l.push(await page.evaluate(() => [...document.querySelectorAll("header *,main *:not(option),.abar *")].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return e.tagName + (e.id || e.className) + [r.x, r.y, r.width, r.height].map(v => v.toFixed(1)) + (e.children.length ? "" : e.textContent); }))); };
    await voir(); await page.click("#instLater"); await voir(); await saisirIntervention(page, { de: "10:30", a: "12:00" }); await voir();
    for (let i = 0; i < 2; i++) { await page.click("#tasks .task >> nth=0"); await page.click("#tDel"); await page.click("#tDel"); await voir(); } // la frise disparaît avec la dernière
    for (const s of ["#days .day >> nth=0", "#wPrev", "#wToday", "#btnFrais", "#mPrev", "#mNext"]) { await page.click(s); await voir(); }
    await page.click("#addForfait"); await voir(); await page.click("#eSave"); await voir();
    for (const s of ["#btnRecap", ".rc-ot summary", ".rc-ot summary", "#btnProfil", "#btnProfil", "#abarIn button"]) { await page.click(s); await voir(); }
    expect(erreurs).toEqual([]); vues.push(l); await page.close();
  }
  vues[0].forEach((v, i) => expect(v, "étape " + (i + 1)).toEqual(vues[1][i]));
});

test("animations : un double appui n'enregistre pas deux fois, et le bon total est écrit tout de suite", async ({ page }) => {
  const erreurs = await ouvrir(page, SEMAINE());
  await page.click("#addTask"); await page.selectOption("#tEnd", "11:30"); await auRepos(page);
  await page.locator("#tSave").scrollIntoViewIfNeeded(); const b = await page.locator("#tSave").boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.click(x, y); expect(await page.locator("#dTotal").textContent()).toBe("3h15"); await page.mouse.click(x, y);
  await auRepos(page); expect((await stock(page))["j_2026-03-10"].tasks).toHaveLength(2);
  expect(erreurs).toEqual([]);
});

test("animations : sans animations.js ou sans animations.css, l'appli marche pareil", async ({ browser }) => {
  for (const absent of ["animations.js", "animations.css"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    await page.addInitScript(f => new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if ((n.src || n.href || "").endsWith(f)) { n.type = "bloque"; n.remove(); } }))).observe(document, { childList: true, subtree: true }), absent);
    const erreurs = await ouvrir(page, SEMAINE());
    await saisirIntervention(page, { de: "10:30", a: "12:00" }); await expect(page.locator("#taskForm")).toBeHidden();
    await expect(page.locator("#dTotal")).toHaveText("3h45"); await page.click("#btnRecap"); await expect(page.locator(".rc-ot")).toHaveCount(3); expect(erreurs).toEqual([]); await page.close();
  }
});

test("l'en-tête reste en haut sur une longue page, et ne cache pas ce qu'on ouvre", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 }); await page.emulateMedia({ reducedMotion: "reduce" });
  const docs = SEMAINE(); for (let i = 2; i < 22; i++) docs["f_" + i] = { date: "2026-03-05", cat: "repas", ttc: 10, tva: 1 };
  const erreurs = await ouvrir(page, docs), haut = s => page.evaluate(q => document.querySelector(q).getBoundingClientRect().top, s);
  await page.click("#btnFrais"); await page.evaluate(() => scrollTo({ top: 99999, behavior: "instant" })); expect(await page.evaluate(() => scrollY)).toBeGreaterThan(640); expect(await haut("header.top")).toBe(0);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.click("#addForfait");
  await expect.poll(() => haut("#expForm")).toBeLessThan(100); await page.waitForTimeout(400);
  expect(await haut("#efTitle")).toBeGreaterThan(await page.evaluate(() => document.querySelector("header.top").getBoundingClientRect().bottom));
  expect(erreurs).toEqual([]);
});
