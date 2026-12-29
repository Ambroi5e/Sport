import { expect, type Page } from "@playwright/test";
import { Client } from "pg";

/** Stack Supabase locale (`supabase start`) : jamais la vraie base. */
export const DB_URL = process.env.E2E_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const MAILPIT = process.env.E2E_MAILPIT_URL ?? "http://127.0.0.1:54324";

async function sql<T = Record<string, unknown>>(query: string, params: unknown[] = []): Promise<T[]> {
  const client = new Client({ connectionString: DB_URL });
  await client.connect();
  try {
    return (await client.query(query, params)).rows as T[];
  } finally {
    await client.end();
  }
}

export { sql };

/** Adresse unique par test, pour rejouer la suite sans repartir d'une base vide. */
export function uniqueEmail(name: string) {
  return `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@exemple.test`;
}

/** Crée une invitation valide et renvoie son code (FONTE-XXXX-XXXX). */
export async function createInvitation(): Promise<string> {
  const raw = Array.from({ length: 8 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
  await sql("insert into public.invitations (code_hash, expires_at) values (public.invitation_hash($1), now() + interval '1 day')", [`FONTE${raw}`]);
  return `FONTE-${raw.slice(0, 4)}-${raw.slice(4)}`;
}

/** Code à 6 chiffres du dernier e-mail reçu par cette adresse (Mailpit). */
export async function lastCode(email: string): Promise<string> {
  let code: string | null = null;
  await expect
    .poll(
      async () => {
        const list = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
        const id = list.messages?.[0]?.ID;
        if (!id) return null;
        const message = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
        code = /\b(\d{6})\b/.exec(`${message.Subject} ${message.Text}`)?.[1] ?? null;
        return code;
      },
      { timeout: 15_000 },
    )
    .not.toBeNull();
  return code!;
}

/** Vide la boîte de cette adresse, pour ne lire que le prochain code. */
export async function clearMailbox(email: string) {
  await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`, { method: "DELETE" });
}

/** Inscription sur invitation jusqu'à la fin du premier lancement. */
export async function signUp(page: Page, email: string, name = "Camille", invite?: string) {
  invite ??= await createInvitation();
  await page.goto("/inscription");
  await page.getByLabel("Code d'invitation").fill(invite);
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir le code" }).click();
  await enterCode(page, email);
  await expect(page).toHaveURL(/\/onboarding/);

  await page.getByLabel("Prénom ou surnom").fill(name);
  await page.getByLabel("Année de naissance").fill("1995");
  await page.getByLabel("Taille").fill("178");
  await page.getByText("Homme", { exact: true }).click();
  await page.getByLabel("Poids actuel").fill("80");
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  await page.locator("label").filter({ hasText: /^Prise de masse$/ }).click();
  await page.getByText("Intermédiaire", { exact: true }).click();
  await page.getByRole("button", { name: "Continuer", exact: true }).click();
  // Le même bouton devient « Commencer » à la dernière étape : un clic peut suffire.
  const start = page.getByRole("button", { name: "Commencer" });
  const home = page.getByRole("heading", { level: 1, name: `Salut ${name}` });
  await expect(start.or(home).first()).toBeVisible();
  if (await start.isVisible()) await start.click();
  await expect(home).toBeVisible();
}

export async function enterCode(page: Page, email: string) {
  await expect(page.getByLabel("Code reçu par e-mail")).toBeVisible();
  await page.getByLabel("Code reçu par e-mail").fill(await lastCode(email));
  await page.getByRole("button", { name: "Me connecter" }).click();
}

export async function signIn(page: Page, email: string) {
  await clearMailbox(email);
  await page.goto("/connexion");
  await page.getByLabel("E-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir le code" }).click();
  await enterCode(page, email);
}
