const M = Modifier;
const ES = ["Pasos pequeños, pero cada día.", "Mejor hecho que perfecto.", "No hacen falta ganas, solo empezar.",
  "El 1% de hoy es tu ventaja de mañana.", "No rompas la cadena.", "Empieza con 5 minutos.", "Progreso, no perfección.",
  "En un año te darás las gracias.", "El móvil puede esperar. Tu meta, no.", "Un mal día también cuenta si haces algo.",
  "Compárate solo con tu yo de ayer.", "Lo difícil es arrancar. Luego fluye.", "El cansancio pasa, el orgullo queda.",
  "Una cosa a la vez. Ahora esta.", "No esperes el momento perfecto.", "Descansar no es fallar. Rendirse, sí.",
  "Quien ahorra poco a poco, al final tiene.", "Los vídeos ajenos no construyen tu vida.", "¿Ayer no salió? Hoy hay otra ronda.",
  "Haz que mañana sea más fácil.", "La disciplina sigue sin inspiración.", "Tú también puedes. En serio."];
const PL = ["Małe kroki, ale codziennie.", "Zrobione jest lepsze niż idealne.", "Nie musi się chcieć, wystarczy zacząć.",
  "Dzisiejsze 1% to jutrzejsza przewaga.", "Nie zerwij łańcucha.", "Zacznij od 5 minut.", "Postęp, nie perfekcja.",
  "Za rok podziękujesz sobie za dzisiaj.", "Telefon poczeka. Cel nie zrobi się sam.", "Gorszy dzień też się liczy, jeśli coś zrobisz.",
  "Porównuj się tylko ze sobą z wczoraj.", "Najtrudniej ruszyć. Potem leci.", "Zmęczenie mija, satysfakcja zostaje.",
  "Jedna rzecz naraz. Teraz ta.", "Nie czekaj na idealny moment.", "Odpoczynek to nie porażka. Porzucenie już tak.",
  "Kto odkłada po trochu, ten w końcu ma.", "Cudze filmiki nie zbudują Twojego życia.", "Wczoraj nie poszło? Dziś nowa runda.",
  "Rób tak, żeby jutro było łatwiej.", "Dyscyplina działa, gdy wena ma wolne.", "Też dasz radę. Serio."];
const LANGS = {
  es: { quotes: ES, name: "Español", next: "Nuevo: ", earlier: "Antes", other: "Cambiar a polaco" },
  pl: { quotes: PL, name: "Polski", next: "Nowy o ", earlier: "Wcześniej", other: "Przełącz na hiszpański" },
};
const P = ColorProvider;
const K = { ground: P("#99EBAA", "#042F12"), ink: P("#04270F", "#E7F7E9"), soft: P("#225530", "#AAC4B0"), accent: P("#005725", "#86DF9A"), track: P("#7AC289", "#3D6148"), onAccent: P("#FFFFFF", "#042F12") };
const HOURS6 = 6 * 3600000;
const say = (text, size, weight, color, m = M, more) => Text(text, m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });

// A tap on the plate changes the language.
const plate = (K, word, value, quote, m, size, pad, says) => Column(m.background(K.accent, RoundedCornerShape(16)).clickable(action("lang")).semantics({ contentDescription: says }).padding(pad), { verticalArrangement: Arrangement.spacedBy(6) },
  word ? Row(M.fillMaxWidth(), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) },
    say(word, 15, FontWeight.SemiBold, K.onAccent, M.weight(1)), Icon("arrowsClockwise", M.size(20), { tint: K.onAccent })) : null,
  Box(M.weight(1).fillMaxWidth(), { contentAlignment: Alignment.CenterStart },
    Text(quote, M.fillMaxWidth(), { color: K.onAccent, fontWeight: FontWeight.Bold, letterSpacing: 0, autoSize: TextAutoSize.StepBased({ minFontSize: 13, maxFontSize: size }), maxLines: 7 })),
  value ? say(value, 13, FontWeight.Normal, K.onAccent) : null);

widget = {
  initialState: { lang: "es" },
  refreshMinutes: 360,
  actions: { lang(ctx) { ctx.state.lang = ctx.state.lang === "pl" ? "es" : "pl"; } },
  timeline(ctx) {
    const d = new Date(ctx.now), base = Math.floor(d.getHours() / 6) * 6;
    return Array.from({ length: 8 }, (_, i) => ({ at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), base + 6 * (i + 1)).getTime() + 1000, state: {} }));
  },
  render(ctx) {
    const d = new Date(ctx.now), now = Math.floor((ctx.now - d.getTimezoneOffset() * 60000) / HOURS6), part = Math.floor(d.getHours() / 6);
    const L = LANGS[ctx.state.lang] ?? LANGS.es;
    const W = ctx.width, H = ctx.height, f = ctx.size, low = H < 160, narrow = W < 150;
    const quote = L.quotes[now % L.quotes.length], next = L.next + ((part + 1) * 6) % 24 + ":00";
    const most = low || narrow ? 17 : f === "small" ? 20 : 28;
    const hero = m => plate(K, low ? null : L.name, low || (narrow && H < 340) ? null : next, quote, m, most, narrow ? 8 : 12, quote + " " + L.other);
    const root = child => Surface({ color: K.ground, contentColor: K.ink }, child);
    const E = narrow || low ? 8 : 16;
    if (f === "small" || low) return root(Box(M.fillMaxSize().padding(E), hero(M.fillMaxSize())));
    const clock = m => Column(m, { verticalArrangement: Arrangement.spacedBy(6) }, [0, 6, 12, 18].map((h, k) =>
      Box(M.weight(1).fillMaxWidth().background(k === part ? K.accent : K.track, RoundedCornerShape(12)), { contentAlignment: Alignment.Center },
        say(h + ":00", 13, k === part ? FontWeight.Bold : FontWeight.Medium, k === part ? K.onAccent : K.ink))));
    if (f === "wide") return root(Row(M.fillMaxSize().padding(E), { horizontalArrangement: Arrangement.spacedBy(8) }, hero(M.weight(1).fillMaxHeight()), clock(M.width(72).fillMaxHeight())));
    if (f === "tall") return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(8) }, hero(M.fillMaxWidth().height(Math.round(Math.min(H * 0.55, 300)))), clock(M.weight(1).fillMaxWidth())));
    const earlier = Array.from({ length: 12 }, (_, k) => ({ id: now - k - 1, text: L.quotes[(now - k - 1) % L.quotes.length] }));
    const top = Math.round(H * (H < 340 ? 0.5 : 0.42));
    const n = Math.max(1, Math.floor((H - 2 * E - top - 36) / (40 * Math.min(ctx.fontScale, 1.2))));
    return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: Arrangement.spacedBy(8) },
      hero(M.fillMaxWidth().height(top)),
      say(L.earlier, 15, FontWeight.SemiBold, K.soft, M.padding({ start: 4 })),
      LazyColumn(M.weight(1), items(earlier, { key: q => q.id }, q => Row(M.fillMaxWidth().fillParentMaxHeight(1 / n).padding({ horizontal: 4 }), { verticalAlignment: Alignment.CenterVertically },
        say(q.text, 13, FontWeight.Normal, K.ink, M.weight(1), { maxLines: 3 }))))));
  },
};
