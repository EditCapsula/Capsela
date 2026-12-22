// Edge Function weather (recette 26/08/2026) — proxy vers OpenWeatherMap.
//
// Reprend à l'identique la route Next /api/weather, qu'elle remplace. Le
// déplacement n'est pas cosmétique : l'export statique de Next
// (output: "export", nécessaire pour l'empaquetage Capacitor) n'embarque
// pas les Route Handlers qui lisent la requête. Cette route était le seul
// morceau de l'app à exiger un serveur Node ; une fois ici, le bundle Next
// devient purement statique et n'a plus besoin d'être hébergé sur un
// serveur d'application.
//
// Fichier volontairement autonome (aucun import), même convention que
// delete-account et analyze-dressing-photo : déployable en copiant-collant
// ce seul fichier dans l'éditeur en ligne du dashboard Supabase.
//
// Sécurité : OPENWEATHER_API_KEY est lue côté serveur uniquement, comme
// elle l'était dans la route Next. Elle n'a jamais transité par le
// navigateur et ne doit jamais porter le préfixe NEXT_PUBLIC_.
//
// Pas de vérification de JWT ici, contrairement à delete-account : la météo
// d'une position n'est pas une donnée personnelle et ne touche aucun
// compte. Le garde-fou est ailleurs — les coordonnées ne sont envoyées que
// si l'utilisatrice a consenti à la géolocalisation (profile.prefs.geoConsent).
//
// Déploiement SANS la CLI Supabase (dashboard) :
//   1. Dashboard Supabase → Edge Functions → "Deploy a new function".
//   2. Nom de la fonction : weather (exactement ce nom).
//   3. Coller l'intégralité de ce fichier, puis Deploy.
//   4. Ajouter le secret OPENWEATHER_API_KEY (Settings → Edge Functions →
//      Secrets), la même valeur que celle utilisée par la route Next.
//
// Déploiement avec la CLI (équivalent) :
//   supabase secrets set OPENWEATHER_API_KEY=...
//   supabase functions deploy weather
//
// ------------------------------------------------------------------
// 24/09/2026 — `mode=geo`, autocomplétion de ville pour « Planifier une
// tenue ». Même remarque de compatibilité que `mode=forecast` ci-dessous :
// sans le paramètre, la réponse ne change pas d'un octet, et AVANT le
// redéploiement l'ancienne fonction ignore `mode` et rend la météo actuelle —
// une réponse sans `places`, que le client détecte par la FORME et traite
// comme « pas de suggestion », en retombant sur la saisie libre. Aucune
// fenêtre de casse dans un sens comme dans l'autre.
//
// 23/09/2026 — `mode=forecast`, ajouté pour « Planifier une tenue ».
//
// Sans ce paramètre, la réponse est IDENTIQUE à celle d'avant : la tenue du
// jour et l'accueil ne voient aucune différence. Cette fonction peut donc
// être redéployée sans coordination avec le client.
//
// Et l'inverse est vrai aussi, ce qui est le point important : tant que la
// version ci-dessous n'est PAS déployée, l'ancienne ignore `mode` et renvoie
// la météo actuelle — une réponse sans champ `slots`. Le client teste
// exactement ça (lib/weather.ts) et retombe alors sur « prévision
// indisponible », sans erreur visible. Aucune fenêtre de casse entre les
// deux déploiements, dans un sens comme dans l'autre.
//
// L'horizon n'est écrit nulle part : il vaut ce que l'abonnement OpenWeather
// renvoie. /data/2.5/forecast donne 5 jours par pas de 3 h sur le palier
// gratuit ; un palier supérieur en donnerait davantage, et le client s'y
// adapterait sans changer une ligne, puisqu'il déduit l'horizon de la
// longueur de `slots`.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};


// ------------------------------------------------------------------
// 22/12/2026 — PRÉVISIONS PAR MET NORWAY, CLIMATOLOGIE PAR NASA POWER (remplacent Open-Meteo).
//
// Pourquoi : l'offre gratuite d'Open-Meteo (09/2026 → 22/12/2026) est réservée à un usage NON commercial, et ses conditions classent
// expressément comme commerciale une app qui vend des abonnements ou affiche de la publicité — Capsela fait les deux. Arbitré le
// 22/12/2026 par la propriétaire : passer à MET Norway (gratuit y compris en usage commercial, licence CC BY 4.0) plutôt que de payer
// l'offre commerciale d'Open-Meteo.
//
// CE QUE ÇA CHANGE (mesuré le 22/12/2026 sur Paris, Bangkok, Bogota et Sydney, mêmes réponses dans les quatre cas) :
// - l'horizon passe de 16 jours à environ 9 jours et demi : un point par heure sur les ~2,5 premiers jours, puis un toutes les 6 h ;
// - le RISQUE DE PLUIE (%) n'existe pas hors des pays nordiques : `jours` n'est plus renvoyé, le client n'affiche rien (il le prévoit) ;
// - l'indice UV n'est donné que « par ciel clair » et sur les ~2,5 premiers jours : ce n'est pas l'indice du jour, il n'est pas renvoyé ;
// - MET Norway ne donne ni le fuseau du lieu ni de recherche de ville : les deux viennent d'OpenWeather (même clé, palier gratuit).
//
// CONDITIONS DE MET NORWAY (docs.api.met.no/doc/TermsOfService) : un User-Agent qui nomme l'application (un User-Agent générique est
// bloqué, pas ralenti), des coordonnées à 4 décimales au plus, la mention de la source (CC BY 4.0 : Mentions légales de l'app).
// NASA POWER : données publiques, à citer ; même mention.
//
// COMPATIBILITÉ : `mode=forecast` garde sa forme ({ city, country, timezone, slots }) ; si MET Norway échoue, la branche OpenWeather
// d'origine répond (5 jours). `mode=climate` garde sa forme ({ climat }).

/** Nomme l'application auprès de MET Norway et de la NASA, comme leurs conditions le demandent. */
const USER_AGENT = "Capsela/2.8 +https://www.capsela.app";

/**
 * Un point au centième de degré (environ 1 km) pour MET Norway et la NASA : assez pour la météo, sans leur donner la position exacte.
 * MET Norway refuse au-delà de 4 décimales.
 */
function pointApproche(v: string): string {
  const n = Number(v);
  return Number.isFinite(n) ? String(Math.round(n * 100) / 100) : "";
}

/** Codes de symbole MET Norway (« lightrainshowers_day »…) → les libellés que l'app reconnaît déjà (isRainy, labelPrecipitation, isSunny). */
function libelleSymbole(code: string): string {
  const c = code.replace(/_(day|night|polartwilight)$/, "");
  if (c.includes("thunder")) return "Orageux";
  if (c.includes("snow")) return "Neigeux";
  // Le grésil (« sleet ») est de la pluie mêlée de neige : traité comme de la pluie, ce qui garde les chaussures fermées.
  if (c.includes("sleet")) return c.startsWith("light") ? "Pluie légère" : "Pluvieux";
  if (c.includes("rain")) return c.startsWith("light") ? "Pluie légère" : "Pluvieux";
  if (c === "fog") return "Brumeux";
  if (c === "clearsky") return "Ensoleillé";
  if (c === "fair" || c === "partlycloudy") return "Éclaircies";
  return "Nuageux";
}

/** Un lieu cherché par son nom (OpenWeather, /geo/1.0/direct, le premier résultat). Le nom français quand il existe. */
async function geocoderParNom(nom: string, apiKey: string): Promise<{ lat: number; lon: number; name: string; country: string } | null> {
  try {
    const res = await fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(nom)}&limit=1&appid=${apiKey}`);
    if (!res.ok) return null;
    const d = await res.json();
    const r = Array.isArray(d) ? d[0] : null;
    if (!r || typeof r.lat !== "number" || typeof r.lon !== "number") return null;
    const locales = r.local_names as Record<string, string> | undefined;
    return { lat: r.lat, lon: r.lon, name: locales?.fr || r.name || nom, country: typeof r.country === "string" ? r.country : "" };
  } catch {
    return null;
  }
}

/**
 * Décalage horaire du LIEU en secondes, que MET Norway ne donne pas (ses heures sont en UTC) : celui de la météo actuelle d'OpenWeather.
 * Un seul décalage pour toute la prévision, comme avant avec Open-Meteo : un changement d'heure pendant les 9 jours décale d'une heure
 * les jours qui le suivent, sans changer leur date.
 */
async function decalageDuLieu(lat: string, lon: string, apiKey: string): Promise<number | null> {
  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&appid=${apiKey}`
    );
    if (!res.ok) return null;
    const d = await res.json();
    return typeof d?.timezone === "number" ? d.timezone : null;
  } catch {
    return null;
  }
}

/**
 * Prévision de MET Norway (Locationforecast 2.0) : ts en secondes UTC, température et libellé de chaque point. TOUS les points sont
 * gardés (un par heure, puis un toutes les 6 h) : le client agrège par fenêtres de la journée et ne suppose aucun pas. Le libellé d'un
 * point est le temps de la période qui le suit (l'heure, sinon les 6 h) ; le dernier point, qui n'en a pas, n'est pas gardé.
 */
async function previsionMetNorway(lat: string, lon: string): Promise<{ ts: number; temp: number; label: string }[] | null> {
  try {
    const res = await fetch(
      `https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${pointApproche(lat)}&lon=${pointApproche(lon)}`,
      { headers: { "User-Agent": USER_AGENT } }
    );
    if (!res.ok) return null;
    const d = await res.json();
    const serie: unknown[] = Array.isArray(d?.properties?.timeseries) ? d.properties.timeseries : [];
    const slots: { ts: number; temp: number; label: string }[] = [];
    for (const brut of serie) {
      const e = brut as { time?: string; data?: Record<string, { summary?: { symbol_code?: string }; details?: Record<string, unknown> }> };
      const ts = e.time ? Date.parse(e.time) / 1000 : NaN;
      const temp = e.data?.instant?.details?.air_temperature;
      const symbole = e.data?.next_1_hours?.summary?.symbol_code ?? e.data?.next_6_hours?.summary?.symbol_code;
      if (!Number.isFinite(ts) || typeof temp !== "number" || typeof symbole !== "string") continue;
      slots.push({ ts, temp: Math.round(temp), label: libelleSymbole(symbole) });
    }
    return slots.length ? slots : null;
  } catch {
    return null;
  }
}

/**
 * CLIMATOLOGIE d'un lieu à une date : les cinq années précédentes, fenêtre de ± 3 jours autour de la même date, moyenne des
 * minimales et maximales et part des jours de pluie (≥ 1 mm). Rien n'est inventé : ce sont des mesures passées, dites comme telles.
 * Source : NASA POWER (données journalières, mondiales, publiques) depuis le 22/12/2026 ; même méthode qu'avec Open-Meteo.
 */
async function climatologie(lat: string, lon: string, mois: number, jour: number): Promise<{ tempMin: number; tempMax: number; pluie: number; annees: number } | null> {
  const an = new Date().getUTCFullYear();
  const jourNasa = (ms: number) => new Date(ms).toISOString().slice(0, 10).replaceAll("-", "");
  const requetes = [1, 2, 3, 4, 5].map(async (k) => {
    const centre = Date.UTC(an - k, mois - 1, jour);
    try {
      const res = await fetch(
        `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN,PRECTOTCORR&community=RE` +
          `&latitude=${pointApproche(lat)}&longitude=${pointApproche(lon)}` +
          `&start=${jourNasa(centre - 3 * 86400000)}&end=${jourNasa(centre + 3 * 86400000)}&format=JSON`,
        { headers: { "User-Agent": USER_AGENT } }
      );
      if (!res.ok) return null;
      const d = await res.json();
      return (d?.properties?.parameter as Record<string, Record<string, unknown>> | undefined) ?? null;
    } catch {
      return null;
    }
  });
  const reponses = (await Promise.all(requetes)).filter((r) => r);
  // -999 est la valeur de remplissage de NASA POWER (donnée manquante) : écartée, jamais moyennée.
  const valeurs = (o: Record<string, unknown> | undefined) => Object.values(o ?? {}).filter((v): v is number => typeof v === "number" && v > -900);
  const maxs: number[] = [], mins: number[] = [], pluies: number[] = [];
  for (const r of reponses) {
    maxs.push(...valeurs(r!.T2M_MAX));
    mins.push(...valeurs(r!.T2M_MIN));
    pluies.push(...valeurs(r!.PRECTOTCORR).map((v) => (v >= 1 ? 1 : 0)));
  }
  if (!maxs.length || !mins.length) return null;
  const moy = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return { tempMin: Math.round(moy(mins)), tempMax: Math.round(moy(maxs)), pluie: pluies.length ? Math.round((moy(pluies) + Number.EPSILON) * 100) / 100 : 0, annees: reponses.length };
}

/** Libellés français des conditions OpenWeather — repris tels quels de la route Next remplacée. */
const WEATHER_LABELS: Record<string, string> = {
  Clear: "Ensoleillé",
  Clouds: "Nuageux",
  Rain: "Pluvieux",
  Drizzle: "Pluie légère",
  Thunderstorm: "Orageux",
  Snow: "Neigeux",
  Mist: "Brumeux",
  Fog: "Brumeux",
  Haze: "Brumeux",
  Smoke: "Brumeux",
  Dust: "Poussière",
  Sand: "Sable",
  Ash: "Cendres",
  Squall: "Rafales",
  Tornado: "Tornade",
};

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const apiKey = Deno.env.get("OPENWEATHER_API_KEY");
  if (!apiKey) {
    // 501 et non 500 : la fonction est déployée mais pas configurée. Le
    // client traite tout échec de la même façon — repli sur la ville
    // renseignée — donc ce statut ne sert qu'au diagnostic.
    return json({ error: "OPENWEATHER_API_KEY non configurée" }, 501);
  }

  // Coordonnées acceptées dans le corps (invoke envoie du JSON) comme dans
  // la query string, pour rester appelable à la main pendant un test.
  let lat: string | null = null;
  let lon: string | null = null;
  let city: string | null = null;
  let bodyMode: string | null = null;
  let corpsMois: unknown = null;
  let corpsJour: unknown = null;

  const url = new URL(req.url);
  lat = url.searchParams.get("lat");
  lon = url.searchParams.get("lon");
  city = url.searchParams.get("city");

  if (!lat && !city && req.method === "POST") {
    // (lat/lon ou city viennent toujours avec `mode` : une seule lecture.)
    try {
      const body = await req.json();
      lat = body?.lat != null ? String(body.lat) : null;
      lon = body?.lon != null ? String(body.lon) : null;
      city = body?.city != null ? String(body.city) : null;
      bodyMode = body?.mode != null ? String(body.mode) : null;
      corpsMois = body?.mois;
      corpsJour = body?.jour;
    } catch {
      // Corps absent ou illisible : traité comme des paramètres manquants.
    }
  }

  // mode=forecast : prévision, et non plus météo actuelle (23/09/2026,
  // « Planifier une tenue »). Tout le reste de l'app continue d'appeler la
  // fonction SANS ce paramètre et reçoit exactement la même réponse qu'avant.
  let mode = url.searchParams.get("mode");
  if (!mode && bodyMode) mode = bodyMode;

  // mode=geo : autocomplétion de ville (recette 24/09/2026). MÊME CLÉ, MÊME
  // FOURNISSEUR — /geo/1.0/direct fait partie du palier gratuit OpenWeather
  // déjà utilisé ici. Aucun nouveau service, aucun nouveau secret.
  //
  // Placé avant la construction de `query` : celle-ci exige lat/lon ou city,
  // alors que la recherche part d'un fragment de nom (« Par… ») qui n'est ni
  // l'un ni l'autre.
  //
  // Renvoie les COORDONNÉES en plus du nom. C'est tout l'intérêt : la
  // prévision se demande ensuite sur lat/lon, donc sur le lieu choisi, et non
  // sur une chaîne que /data/2.5/forecast réinterprète à sa façon — c'est ce
  // qui règle « Parme » rendu pour « Parm » et les homonymes.
  if (mode === "geo") {
    const q = (city || "").trim();
    if (q.length < 2) return json({ places: [] });
    try {
      const res = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=5&appid=${apiKey}`
      );
      if (!res.ok) return json({ error: `OpenWeather a répondu ${res.status}` }, 502);
      const data = await res.json();
      const brut: unknown[] = Array.isArray(data) ? data : [];
      // Proxy mince, comme les deux autres branches : le nom affiché, le
      // dédoublonnage et la mise en forme sont du vocabulaire applicatif et
      // vivent côté client, avec leurs tests.
      const places = brut
        .map((raw) => {
          const e = raw as Record<string, unknown>;
          // local_names.fr quand il existe : « Londres » plutôt que « London ».
          const locales = e.local_names as Record<string, string> | undefined;
          const name = (locales?.fr as string | undefined) || (e.name as string | undefined) || "";
          if (!name || typeof e.lat !== "number" || typeof e.lon !== "number") return null;
          return {
            name,
            country: typeof e.country === "string" ? e.country : "",
            state: typeof e.state === "string" ? e.state : "",
            lat: e.lat,
            lon: e.lon,
          };
        })
        .filter((v) => v !== null);
      return json({ places });
    } catch {
      return json({ error: "Impossible de contacter OpenWeather" }, 502);
    }
  }

  // mode=reverse : la ville d'une position (08/10/2026, « Utiliser ma position actuelle » de Planifier). Même clé, même palier
  // gratuit : /geo/1.0/reverse. Même forme de réponse que mode=geo (`places`), donc la même lecture côté client.
  if (mode === "reverse") {
    if (!lat || !lon) return json({ error: "lat/lon requis" }, 400);
    try {
      const res = await fetch(
        `https://api.openweathermap.org/geo/1.0/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&limit=1&appid=${apiKey}`
      );
      if (!res.ok) return json({ error: `OpenWeather a répondu ${res.status}` }, 502);
      const data = await res.json();
      const brut: unknown[] = Array.isArray(data) ? data : [];
      const places = brut
        .map((raw) => {
          const e = raw as Record<string, unknown>;
          const locales = e.local_names as Record<string, string> | undefined;
          const name = (locales?.fr as string | undefined) || (e.name as string | undefined) || "";
          if (!name || typeof e.lat !== "number" || typeof e.lon !== "number") return null;
          return {
            name,
            country: typeof e.country === "string" ? e.country : "",
            state: typeof e.state === "string" ? e.state : "",
            lat: e.lat,
            lon: e.lon,
          };
        })
        .filter((v) => v !== null);
      return json({ places });
    } catch {
      return json({ error: "Impossible de contacter OpenWeather" }, 502);
    }
  }

  // mode=climate : les températures habituelles d'un lieu à une date (09/2026) — body { lat, lon, mois, jour }.
  if (mode === "climate") {
    const mois = Number(corpsMois), jr = Number(corpsJour);
    if (!lat || !lon || !(mois >= 1 && mois <= 12) || !(jr >= 1 && jr <= 31)) return json({ error: "lat, lon, mois et jour requis" }, 400);
    const climat = await climatologie(lat, lon, mois, jr);
    return climat ? json({ climat }) : json({ error: "Climatologie indisponible" }, 502);
  }

  // mode=forecast : d'abord MET Norway (environ 9 jours) ; sans coordonnées, le nom est géocodé. Échec : la branche OpenWeather
  // ci-dessous (5 jours). Le fuseau du lieu est demandé à OpenWeather EN MÊME TEMPS que la prévision : sans lui, pas de prévision
  // MET Norway (les dates seraient celles d'UTC, pas celles du lieu), et la branche OpenWeather répond.
  if (mode === "forecast") {
    let la = lat, lo = lon, nom = city || "", pays = "";
    if ((!la || !lo) && city) {
      const g = await geocoderParNom(city, apiKey);
      if (g) {
        la = String(g.lat);
        lo = String(g.lon);
        nom = g.name;
        pays = g.country;
      }
    }
    if (la && lo) {
      const [slots, timezone] = await Promise.all([previsionMetNorway(la, lo), decalageDuLieu(la, lo, apiKey)]);
      if (slots && timezone != null) return json({ city: nom, country: pays, timezone, slots });
    }
  }

  let query: string;
  if (lat && lon) query = `lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
  else if (city) query = `q=${encodeURIComponent(city)}`;
  else return json({ error: "lat/lon ou city requis" }, 400);

  if (mode === "forecast") {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?${query}&units=metric&lang=fr&appid=${apiKey}`
      );
      if (!res.ok) return json({ error: `OpenWeather a répondu ${res.status}` }, 502);

      const data = await res.json();
      const list: unknown[] = Array.isArray(data.list) ? data.list : [];

      // Proxy mince, comme la branche « météo actuelle » juste en dessous :
      // aucune agrégation ici. Le découpage en jours et en moments de la
      // journée est du vocabulaire applicatif — il vit dans le client
      // (lib/prevision.ts), avec ses tests, et pas dans une fonction qu'il
      // faut redéployer à la main pour corriger une règle de regroupement.
      //
      // `timezone` est renvoyé parce qu'il est indispensable et qu'il n'est
      // pas devinable : les `dt` sont en UTC, or « mardi matin » se lit dans
      // le fuseau du LIEU, pas dans celui du téléphone. Planifier une tenue
      // pour une autre ville sans lui donnerait le bon jour au mauvais
      // endroit.
      const slots = list
        .map((raw) => {
          const e = raw as Record<string, unknown>;
          const w = (e.weather as Record<string, unknown>[] | undefined)?.[0];
          const main = w?.main as string | undefined;
          const label = (main && WEATHER_LABELS[main]) || capitalize((w?.description as string) || "") || "—";
          const temp = (e.main as Record<string, unknown> | undefined)?.temp;
          if (typeof e.dt !== "number" || typeof temp !== "number") return null;
          return { ts: e.dt, temp: Math.round(temp), label };
        })
        .filter((s) => s !== null);

      return json({
        city: data.city?.name || city || "",
        country: data.city?.country || "",
        // Décalage du lieu en secondes (OpenWeather le donne tel quel).
        timezone: typeof data.city?.timezone === "number" ? data.city.timezone : 0,
        slots,
      });
    } catch {
      return json({ error: "Impossible de contacter OpenWeather" }, 502);
    }
  }

  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?${query}&units=metric&lang=fr&appid=${apiKey}`
    );
    if (!res.ok) return json({ error: `OpenWeather a répondu ${res.status}` }, 502);

    const data = await res.json();
    const main: string | undefined = data.weather?.[0]?.main;
    const label = (main && WEATHER_LABELS[main]) || capitalize(data.weather?.[0]?.description) || "—";

    return json({
      city: data.name || city || "",
      country: data.sys?.country || "",
      temp: Math.round(data.main?.temp ?? 0),
      label,
    });
  } catch {
    return json({ error: "Impossible de contacter OpenWeather" }, 502);
  }
});
