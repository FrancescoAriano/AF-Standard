import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";

import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  // Con `skipTrailingSlashRedirect` la barra finale la mette il proxy, che non vede /api né i file
  if (!request.nextUrl.pathname.endsWith("/")) {
    // Un `URL` normale: `nextUrl` toglierebbe di nuovo la barra, perché ricorda com'era l'indirizzo
    const url = new URL(request.url);
    url.pathname += "/";
    return NextResponse.redirect(url, 308);
  }
  const response = handleI18nRouting(request);
  // next-intl rimanda `/it/…` all'indirizzo senza prefisso con un 307; la lingua non si sceglie dal browser, quindi il
  // rimando non cambia mai, e un 308 dice ai motori di tenere solo l'indirizzo senza prefisso
  const location = response.headers.get("location");
  return response.status === 307 && location ? NextResponse.redirect(new URL(location, request.url), 308) : response;
}

export const config = {
  // Match all pathnames except for
  // - … if they start with `/api`, `/trpc`, `/_next` or `/_vercel`
  // - … the ones containing a dot (e.g. `favicon.ico`)
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
