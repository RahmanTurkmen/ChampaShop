// Mesures Lighthouse (accessibilité, mobile) des pages de ChampaShop : issue #54.
//
// Prérequis : le build de production tourne (npm run build puis node .output/server/index.mjs).
// Usage : npm run lighthouse
//
// Variables d'environnement :
//   LH_BASE_URL   adresse du site (défaut : http://localhost:3000)
//   CHROME_PATH   chemin de Chrome (défaut : emplacement standard du système)
//   LH_USERNAME / LH_PASSWORD   compte de démo DummyJSON. Sans elles, seules les pages
//                 publiques sont mesurées : les étapes de /commande demandent une session.
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import puppeteer from 'puppeteer-core'
import { generateReport, startFlow } from 'lighthouse'

const BASE_URL = (process.env.LH_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const OUT_DIR = new URL('../../docs/lighthouse/', import.meta.url)
const USERNAME = process.env.LH_USERNAME
const PASSWORD = process.env.LH_PASSWORD

/** Panier et comparateur pré-remplis par cookie (même format que les stores). */
const CART = [
  { id: 1, qty: 2 },
  { id: 6, qty: 1 },
]
const COMPARE = [1, 2, 3]

/** Lighthouse en mode mobile (réglage par défaut), catégorie accessibilité seulement. */
const config = {
  extends: 'lighthouse:default',
  settings: { onlyCategories: ['accessibility'] },
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
  ]
  const found = candidates.find((path) => path && existsSync(path))
  if (!found) throw new Error('Chrome introuvable : indiquez son chemin dans CHROME_PATH.')
  return found
}

function cookie(name, value) {
  const { hostname } = new URL(BASE_URL)
  // useCookie de Nuxt stocke du JSON encodé pour l'URL
  return { name, value: encodeURIComponent(JSON.stringify(value)), domain: hostname, path: '/' }
}

/** Attend que le titre principal de la page contienne le texte donné. */
async function waitForHeading(page, text) {
  await page.waitForFunction(
    (expected) => document.querySelector('h1')?.textContent?.includes(expected),
    { timeout: 20_000 },
    text,
  )
}

const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true })
const page = await browser.newPage()
await browser.setCookie(cookie('champashop_cart', CART), cookie('compare', COMPARE))

const flow = await startFlow(page, { name: 'ChampaShop : accessibilité', config })
// Les cookies posés ci-dessus doivent survivre à chaque mesure
const keep = { disableStorageReset: true }

/** Pages mesurées, dans l'ordre : le nom sert aussi de nom de fichier. */
const steps = []
async function navigate(slug, name, path) {
  steps.push(slug)
  await flow.navigate(`${BASE_URL}${path}`, { name, ...keep })
}
async function snapshot(slug, name) {
  steps.push(slug)
  await flow.snapshot({ name })
}

await navigate('01-accueil', 'Accueil', '/')
await navigate('02-catalogue', 'Catalogue', '/produits')
await navigate('03-fiche-produit', 'Fiche produit (avis et histogramme)', '/produits/1')
await navigate('04-comparateur', 'Comparateur', '/comparer?ids=1,2,3')
await navigate('05-panier', 'Panier (invité)', '/panier')
await navigate('06-connexion', 'Connexion (tunnel, invité)', '/connexion?redirect=/commande')

/**
 * Saisie et clics sans passer par les coordonnées de la souris : en mobile, la barre du
 * comparateur (collée en bas de l'écran) peut recouvrir un champ ou le bouton « Continuer ».
 */
async function fill(selector, value) {
  const input = await page.$(selector)
  if (!input) throw new Error(`Champ introuvable : ${selector}`)
  await input.focus()
  await input.evaluate((element) => element.select())
  await page.keyboard.type(value)
}
async function press(selector) {
  const element = await page.$(selector)
  if (!element) throw new Error(`Élément introuvable : ${selector}`)
  await element.evaluate((target) => target.click())
}

/** En cas d'échec dans le tunnel : capture d'écran et messages affichés, pour comprendre. */
async function diagnose(error) {
  const shot = join(tmpdir(), 'champashop-lighthouse-echec.png')
  await page.screenshot({ path: shot, fullPage: true }).catch(() => undefined)
  const state = await page
    .evaluate(() => ({
      url: location.href,
      h1: document.querySelector('h1')?.textContent?.trim(),
      messages: [...document.querySelectorAll('[role="alert"], [role="status"], .shipping__error')]
        .map((element) => element.textContent?.trim())
        .filter(Boolean),
    }))
    .catch(() => undefined)
  console.error(`Échec dans le tunnel : ${error instanceof Error ? error.message : error}`)
  console.error(JSON.stringify(state, null, 2))
  console.error(`Capture d'écran : ${shot}`)
}

let tunnelFailed = false
if (USERNAME && PASSWORD) {
  try {
    // Connexion par le formulaire, comme un visiteur : retour automatique sur /commande
    await fill('#login-username', USERNAME)
    await fill('#login-password', PASSWORD)
    await press('.login__form button[type="submit"]')
    await page.waitForFunction(() => location.pathname === '/commande', { timeout: 20_000 })

    await navigate('07-commande-1-panier', 'Tunnel 1 : panier', '/commande?etape=1')
    await navigate('08-commande-2-connexion', 'Tunnel 2 : connexion', '/commande?etape=2')
    await navigate('09-commande-3-coordonnees', 'Tunnel 3 : coordonnées', '/commande?etape=3')

    // Les étapes 4 et 5 ne sont pas accessibles par URL (données gardées en mémoire) :
    // on les atteint en remplissant le tunnel, puis on mesure l'état de la page (mode snapshot).
    // Le profil de démo DummyJSON a une adresse américaine et un téléphone au format +81, refusés
    // par la validation française : on saisit des coordonnées valides, comme un visiteur.
    const SHIPPING = {
      name: 'Léa Dubois',
      address: '12 rue de la Paix',
      postalCode: '75002',
      city: 'Paris',
      phone: '06 12 34 56 78',
    }
    // Valeur écrite directement, suivie de l'événement « input » qu'écoute v-model : sur cette
    // page, les frappes clavier simulées n'étaient pas toutes prises en compte en émulation mobile.
    for (const [field, value] of Object.entries(SHIPPING)) {
      const input = await page.$(`form input[name="${field}"]`)
      if (!input) throw new Error(`Étape 3 : champ « ${field} » introuvable.`)
      await input.evaluate((element, text) => {
        element.value = text
        element.dispatchEvent(new Event('input', { bubbles: true }))
      }, value)
    }
    const typed = await page.$$eval('form input[name]', (inputs) =>
      Object.fromEntries(inputs.map((input) => [input.name, input.value])),
    )
    for (const [field, value] of Object.entries(SHIPPING)) {
      if (typed[field] !== value)
        throw new Error(`Étape 3 : « ${field} » vaut « ${typed[field]} ».`)
    }
    await press('.checkout__nav button[type="submit"]')
    await waitForHeading(page, 'Livraison')
    await snapshot('10-commande-4-livraison-paiement', 'Tunnel 4 : livraison et paiement')

    // Un moyen de paiement est choisi s'il n'y en a pas, puis « Continuer » soumet le formulaire
    await page.$$eval('form.delivery input[type="radio"]', (radios) => {
      if (radios.length === 0) throw new Error('Étape 4 : aucun moyen de paiement.')
      if (!radios.some((radio) => radio.checked)) radios[0]?.click()
    })
    await press('.checkout__nav button[type="submit"]')
    await waitForHeading(page, 'Confirmation')
    await snapshot('11-commande-5-confirmation', 'Tunnel 5 : confirmation (avant envoi)')

    // Envoi de la commande (POST /carts/add : DummyJSON la simule, rien n'est enregistré)
    const [confirm] = await page.$$('xpath/.//button[contains(., "Confirmer la commande")]')
    if (!confirm) throw new Error('Étape 5 : bouton « Confirmer la commande » introuvable.')
    await confirm.evaluate((button) => button.click())
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll('h2')].some((h) =>
          /Commande n° .* confirmée/.test(h.textContent ?? ''),
        ),
      { timeout: 20_000 },
    )
    await snapshot('12-commande-confirmee', 'Tunnel 5 : commande confirmée')
  } catch (error) {
    // Les pages déjà mesurées sont quand même écrites ; le script sortira en erreur
    tunnelFailed = true
    await diagnose(error)
  }
} else {
  console.warn('LH_USERNAME / LH_PASSWORD absents : étapes connectées du tunnel non mesurées.')
}

await browser.close()

const result = await flow.createFlowResult()
await mkdir(OUT_DIR, { recursive: true })

const date = new Date().toISOString()
const measured = []
for (const [index, step] of result.steps.entries()) {
  const slug = steps[index]
  const score = Math.round((step.lhr.categories.accessibility?.score ?? 0) * 100)
  const failed = Object.values(step.lhr.audits)
    .filter((audit) => audit.score === 0 && audit.scoreDisplayMode === 'binary')
    .map((audit) => audit.id)
  measured.push({
    page: step.name,
    file: `${slug}.html`,
    mode: step.lhr.gatherMode,
    score,
    failed,
    date,
  })
  await writeFile(new URL(`${slug}.html`, OUT_DIR), generateReport(step.lhr, 'html'))
}

// Une mesure sans identifiants ne refait que les pages publiques : les entrées du tunnel déjà
// présentes (et leurs rapports) sont gardées telles quelles, avec leur propre date, pour que
// scores.json corresponde toujours aux rapports du dossier.
const SCORES_FILE = new URL('scores.json', OUT_DIR)
const previous = existsSync(SCORES_FILE) ? JSON.parse(await readFile(SCORES_FILE, 'utf8')) : null
const remeasured = new Set(measured.map((entry) => entry.file))
const kept = (previous?.scores ?? []).filter(
  (entry) => !remeasured.has(entry.file) && existsSync(new URL(entry.file, OUT_DIR)),
)
const scores = [...measured, ...kept].sort((a, b) => a.file.localeCompare(b.file))

const meta = {
  lighthouse: result.steps[0]?.lhr.lighthouseVersion,
  userAgent: result.steps[0]?.lhr.environment.hostUserAgent,
  baseUrl: BASE_URL,
  scores,
}
await writeFile(SCORES_FILE, `${JSON.stringify(meta, null, 2)}\n`)

if (kept.length > 0) {
  console.warn(`Gardées de la mesure précédente : ${kept.map((entry) => entry.page).join(', ')}`)
}

console.table(
  measured.map(({ page: name, mode, score, failed }) => ({
    name,
    mode,
    score,
    failed: failed.join(', '),
  })),
)
const below = measured.filter((entry) => entry.score < 95)
if (below.length > 0) {
  console.error(`Sous 95 : ${below.map((entry) => entry.page).join(', ')}`)
  process.exitCode = 1
}
if (tunnelFailed) {
  console.error('Tunnel incomplet : voir le diagnostic plus haut.')
  process.exitCode = 1
}
