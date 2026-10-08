/** Next la chiama una volta per istanza del server, prima di servire richieste */
export async function register(): Promise<void> {
  // `env.ts` usa `node:fs`: si importa solo nel runtime Node, come dice la guida di Next
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { validateEnv } = await import("./lib/env");
  validateEnv();
}
