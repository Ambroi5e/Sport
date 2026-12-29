import { expect, test } from "@playwright/test";
import { signUp, uniqueEmail } from "./aides";

/**
 * Liens cassés : depuis l'accueil d'un compte neuf, chaque lien interne trouvé est
 * ouvert (en largeur, 300 pages au plus) et doit répondre sans erreur.
 */
test("aucun lien interne cassé", async ({ page }) => {
  test.setTimeout(180_000);
  await signUp(page, uniqueEmail("liens"), "Lina");
  const origin = new URL(page.url()).origin;
  const seen = new Set<string>(["/"]);
  const queue = ["/"];
  const broken: string[] = [];
  let visited = 0;
  while (queue.length && visited < 300) {
    const path = queue.shift()!;
    visited += 1;
    // Les exports se téléchargent : seule une page HTML est ouverte dans l'onglet.
    const head = await page.request.get(path);
    if (head.status() >= 400) {
      broken.push(`${path} → ${head.status()}`);
      continue;
    }
    if (!head.headers()["content-type"]?.includes("text/html")) continue;
    const response = await page.goto(path);
    if ((response?.status() ?? 0) >= 400) {
      broken.push(`${path} → ${response?.status()}`);
      continue;
    }
    const hrefs = await page.locator("a[href]").evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).href));
    for (const href of hrefs) {
      const url = new URL(href);
      if (url.origin !== origin) continue;
      // Les jours et semaines précédents mènent aux mêmes écrans, à l'infini.
      for (const param of ["jour", "semaine", "date", "mois"]) url.searchParams.delete(param);
      const next = url.pathname + url.search;
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  expect(queue).toEqual([]);
  expect(broken).toEqual([]);
});
