// Checks a participation proof link: a certificate or a submitted-project page on the issuer's own domain.
// Only exact issuer hosts and certificate/submission paths are accepted, and redirects may not leave those
// hosts, so this endpoint can't be used to fetch arbitrary URLs.

interface Issuer {
  host: string;
  issuer: string;
  kind: "certificate" | "submission";
  path: RegExp;
}

const ISSUERS: Issuer[] = [
  { host: "unstop.com", issuer: "Unstop", kind: "certificate", path: /^\/(certificate-preview|certificate|certificates)\/[\w-]+/i },
  { host: "www.kaggle.com", issuer: "Kaggle", kind: "certificate", path: /^\/certification\/[\w-]+/i },
  { host: "www.theforage.com", issuer: "Forage", kind: "certificate", path: /^\/completion-certificates\/[\w/-]+/i },
  { host: "www.hackerearth.com", issuer: "HackerEarth", kind: "certificate", path: /^\/(certificate|certificates)\/[\w-]+/i },
  { host: "devpost.com", issuer: "Devpost", kind: "submission", path: /^\/software\/[\w-]+\/?$/i },
  { host: "devfolio.co", issuer: "Devfolio", kind: "submission", path: /^\/projects\/[\w-]+\/?$/i },
];

const UA = "Mozilla/5.0 (compatible; ProofCheck/1.0)";

/** Paths that look like proof but are app pages ("start a new project", search, etc.). */
const RESERVED = /^\/(software|projects)\/(new|search|popular|trending|built-with|edit|create|submit)\/?$/i;

function matchIssuer(u: URL): Issuer | undefined {
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return undefined;
  if (RESERVED.test(u.pathname)) return undefined;
  return ISSUERS.find((i) => i.host === u.hostname && i.path.test(u.pathname));
}

export async function POST(request: Request) {
  let body: { url?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, reason: "Send a link to check." }, { status: 400 });
  }
  if (typeof body.url !== "string" || body.url.length > 500) {
    return Response.json({ ok: false, reason: "Send a link to check." }, { status: 400 });
  }

  let url: URL;
  try {
    url = new URL(body.url.trim());
  } catch {
    return Response.json({ ok: false, reason: "That doesn't look like a link." });
  }

  const issuer = matchIssuer(url);
  if (!issuer) {
    return Response.json({
      ok: false,
      reason:
        "We can verify certificate links from Unstop, Kaggle, Forage and HackerEarth, and submitted-project pages on Devpost (devpost.com/software/…) and Devfolio (devfolio.co/projects/…).",
    });
  }

  // Follow at most 3 redirects. Each hop must still be a valid proof page for the same issuer:
  // a redirect to a login or home page means the link isn't a real certificate or submission.
  let current = url;
  for (let hop = 0; hop < 4; hop++) {
    let res: Response;
    try {
      res = await fetch(current, { redirect: "manual", headers: { "user-agent": UA }, signal: AbortSignal.timeout(10000) });
    } catch {
      return Response.json({ ok: false, reason: `${issuer.issuer} didn't respond. Try again in a minute.` });
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) break;
      const next = new URL(loc, current);
      if (matchIssuer(next)?.issuer !== issuer.issuer) {
        return Response.json({ ok: false, reason: "That link redirects to another page (often a login or home page), so it isn't a verifiable proof." });
      }
      current = next;
      continue;
    }
    res.body?.cancel().catch(() => {});
    if (res.ok) return Response.json({ ok: true, issuer: issuer.issuer, kind: issuer.kind });
    if (res.status === 404 || res.status === 410) {
      return Response.json({ ok: false, reason: `${issuer.issuer} says that page doesn't exist. Check the link.` });
    }
    return Response.json({ ok: false, reason: `${issuer.issuer} wouldn't confirm that page right now (status ${res.status}). Try again later.` });
  }
  return Response.json({ ok: false, reason: "Too many redirects." });
}
