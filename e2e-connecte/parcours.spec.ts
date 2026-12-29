import { expect, test, type Page } from "@playwright/test";
import { clearMailbox, createInvitation, signUp, sql, uniqueEmail } from "./aides";

/**
 * Parcours d'un vrai compte, du premier code reçu à la suppression du compte, puis
 * cloisonnement entre deux comptes. Les tests s'enchaînent sur le même compte.
 */
test.describe.configure({ mode: "serial" });

const alice = uniqueEmail("alice");
let page: Page;
let workoutUrl = "";

test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
});

test.afterAll(async () => {
  await page.close();
});

test("inscription sur invitation et premier lancement", async () => {
  await signUp(page, alice, "Alice");
  const [profile] = await sql<{ display_name: string; onboarded: boolean }>(
    "select p.display_name, p.onboarded_at is not null as onboarded from public.profiles p join auth.users u on u.id = p.user_id where u.email = $1",
    [alice],
  );
  expect(profile).toEqual({ display_name: "Alice", onboarded: true });
});

test("une invitation ne sert qu'une fois, un faux code est refusé", async ({ browser }) => {
  const invite = await createInvitation();
  const first = await browser.newPage();
  await signUp(first, uniqueEmail("chloe"), "Chloé", invite);
  await first.close();

  for (const code of [invite, "FONTE-ZZZZ-ZZZZ"]) {
    const other = await browser.newPage();
    const email = uniqueEmail("intrus");
    await other.goto("/inscription");
    await other.getByLabel("Code d'invitation").fill(code);
    await other.getByLabel("E-mail").fill(email);
    await other.getByRole("button", { name: "Recevoir le code" }).click();
    await expect(other.getByText(/invitation/i).filter({ hasNotText: "Code d'invitation" }).first()).toBeVisible();
    await expect(other.getByLabel("Code reçu par e-mail")).toHaveCount(0);
    expect(await sql("select 1 from auth.users where email = $1", [email])).toHaveLength(0);
    await other.close();
  }
});

test("première séance : une série validée, puis terminée", async () => {
  await page.goto("/entrainement");
  await page.getByRole("button", { name: "Séance libre" }).click();
  await page.waitForURL(/\/entrainement\/seance\/[0-9a-f-]{36}$/);
  workoutUrl = new URL(page.url()).pathname;
  await page.getByRole("link", { name: "Ajouter un exercice" }).click();
  await page.getByRole("button", { name: "Ajouter Développé couché", exact: true }).click();
  await page.getByLabel("Série 1, charge en kg").fill("60");
  await page.getByLabel("Série 1, répétitions").fill("8");
  await page.getByRole("button", { name: "Valider la série 1" }).click();
  // La série part par la file d'attente du téléphone : on attend qu'elle soit en base.
  await expect
    .poll(async () => (await sql("select s.weight_kg::float as kg, s.reps from public.workout_sets s join auth.users u on u.id = s.user_id where u.email = $1 and s.completed_at is not null", [alice])))
    .toEqual([{ kg: 60, reps: 8 }]);
  await page.getByRole("button", { name: "Terminer la séance" }).click();
  const confirm = page.getByRole("button", { name: /Terminer/ }).last();
  if (await confirm.isVisible()) await confirm.click();
  await expect
    .poll(async () => (await sql("select 1 from public.workouts w join auth.users u on u.id = w.user_id where u.email = $1 and w.ended_at is not null", [alice])).length)
    .toBe(1);
  await page.goto("/entrainement/historique");
  await expect(page.getByRole("link", { name: /Séance libre/ })).toBeVisible();
});

test("un repas noté apparaît dans le journal du jour", async () => {
  await page.goto("/nutrition/aliments/nouveau?repas=dejeuner");
  await page.getByRole("textbox", { name: "Nom", exact: true }).first().fill("Skyr nature");
  await page.getByLabel("Calories").fill("60");
  await page.getByLabel("Protéines").fill("11");
  await page.getByLabel("Glucides").fill("4");
  await page.getByLabel("Lipides").fill("0.2");
  await page.getByRole("button", { name: "Créer et choisir la quantité" }).click();
  const grams = page.getByLabel("Quantité", { exact: true });
  await grams.fill("150");
  await page.getByRole("button", { name: "Ajouter au déjeuner" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nutrition" })).toBeVisible();
  await expect(page.getByText("Skyr nature")).toBeVisible();
  await expect(page.getByText("90 kcal").first()).toBeVisible();
});

test("l'export contient ses propres données", async () => {
  const response = await page.request.get("/reglages/donnees/export");
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain("Skyr nature");
  expect(body).toContain("Séance libre");
  expect(body).toContain(alice);
});

test("un second compte ne voit rien du premier", async ({ browser }) => {
  const bruno = uniqueEmail("bruno");
  const other = await browser.newPage();
  await signUp(other, bruno, "Bruno");
  await other.goto("/entrainement/historique");
  await expect(other.getByText("Aucune séance terminée")).toBeVisible();
  const response = await other.goto(workoutUrl);
  expect(response?.status()).toBe(404);
  await other.goto("/nutrition");
  await expect(other.getByText("Skyr nature")).toHaveCount(0);
  const exported = await (await other.request.get("/reglages/donnees/export")).text();
  expect(exported).not.toContain("Skyr nature");
  expect(exported).not.toContain(alice);
  await other.close();
});

test("supprimer son compte efface tout, et la connexion n'est plus possible", async () => {
  await page.goto("/reglages/supprimer");
  await page.getByLabel("Tape SUPPRIMER pour confirmer").fill("SUPPRIMER");
  await page.getByRole("button", { name: "Supprimer définitivement mon compte" }).click();
  await page.waitForURL(/compte-supprime/);
  expect(await sql("select 1 from auth.users where email = $1", [alice])).toHaveLength(0);
  expect(await sql("select 1 from public.workouts w where not exists (select 1 from auth.users u where u.id = w.user_id)")).toHaveLength(0);
  expect(await sql("select 1 from public.food_logs f where not exists (select 1 from auth.users u where u.id = f.user_id)")).toHaveLength(0);

  await clearMailbox(alice);
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(alice);
  await page.getByRole("button", { name: "Recevoir le code" }).click();
  await expect(page.getByLabel("Code reçu par e-mail")).toHaveCount(0);
  await expect(page.getByRole("alert").or(page.locator("[aria-invalid=true]")).first()).toBeVisible();
});
