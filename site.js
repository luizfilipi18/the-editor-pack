/* Interacoes do site. Sem bibliotecas; funciona abrindo o index.html direto. */
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const raiz = document.currentScript?.src.replace(/site\.js.*$/, "") || "";
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  const visto = (el, f, op = {}) => { if (!el) return; const o = new IntersectionObserver(es => es.forEach(e => f(e.isIntersecting, e)), op); o.observe(el); };

  /* medicao: so carrega se houver ID no config.json e a pessoa aceitar */
  const R = window.RASTREIO || {};
  const trackEvent = window.trackEvent = (nome, dados = {}) => {
    window.fbq?.(nome === "comprar" ? "track" : "trackCustom", nome === "comprar" ? "InitiateCheckout" : nome, dados);
    window.gtag?.("event", nome === "comprar" ? "begin_checkout" : nome, dados);
  };
  const script = u => { const s = document.createElement("script"); s.async = true; s.src = u; document.head.append(s); };
  const medir = () => {
    if (R.meta) { const f = window.fbq = function () { f.callMethod ? f.callMethod(...arguments) : f.queue.push(arguments); }; f.push = f; f.loaded = true; f.version = "2.0"; f.queue = []; script("https://connect.facebook.net/en_US/fbevents.js"); f("init", R.meta); f("track", "PageView"); }
    if (R.ga) { window.dataLayer = []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", R.ga); script("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(R.ga)); }
  };
  const aviso = $("#cookies");
  if (aviso) {
    if (guarda("cookies") === "sim") medir(); else if (!guarda("cookies")) aviso.hidden = false;
    aviso.addEventListener("click", e => { const v = e.target.dataset.cookie; if (!v) return; guarda("cookies", v); aviso.hidden = true; if (v === "sim") medir(); });
  }

  /* idioma escolhido e links de compra com os parametros da campanha */
  const atual = document.documentElement.lang.slice(0, 2), troca = $(".idioma");
  if (troca) {
    if (guarda("idioma") && guarda("idioma") !== atual && !document.referrer.startsWith(location.origin)) location.replace(troca.getAttribute("href") + location.search);
    troca.addEventListener("click", () => { guarda("idioma", troca.dataset.idioma); troca.search = location.search; });
  }
  /* aviso em ingles, so na versao em portugues; some de vez ao fechar ou ao escolher um idioma */
  const ing = $("#ingles");
  if (ing && !guarda("idioma") && !guarda("aviso-ingles")) {
    /* navegador em portugues: o aviso nunca fica por cima dos botoes de compra */
    const cobre = new Set(); let pronto = false, fechou = false;
    const mostra = () => { ing.hidden = !pronto || fechou || cobre.size > 0; };
    if (/^pt/i.test(navigator.language)) [$(".hero .botao"), $("#oferta"), $(".fim .botao")].forEach(el => visto(el, v => { v ? cobre.add(el) : cobre.delete(el); mostra(); }));
    setTimeout(() => { pronto = true; mostra(); }, 1200);
    $(".ingles-x", ing).addEventListener("click", () => { guarda("aviso-ingles", "fechado"); fechou = true; mostra(); });
    $(".ingles-ir", ing).addEventListener("click", e => { guarda("idioma", "en"); e.currentTarget.search = location.search; });
  }
  const campanha = [...new URLSearchParams(location.search)].filter(([k]) => /^(utm_|src$|sck$|fbclid$|gclid$)/.test(k));
  $$("[data-comprar]").forEach(a => {
    if (campanha.length) { const u = new URL(a.href); campanha.forEach(([k, v]) => u.searchParams.set(k, v)); a.href = u; }
    a.addEventListener("click", () => trackEvent("comprar", { local: a.dataset.comprar }));
  });

  /* menu do celular */
  const hamb = $(".hamb"), menu = $("#menu");
  const abreMenu = v => { menu.classList.toggle("aberto", v); hamb.setAttribute("aria-expanded", v); const t = hamb.getAttribute("aria-label"); if (v !== (hamb.dataset.estado === "1")) { hamb.setAttribute("aria-label", hamb.dataset.fechar); hamb.dataset.fechar = t; hamb.dataset.estado = v ? "1" : "0"; } document.documentElement.style.overflow = v ? "hidden" : ""; };
  hamb?.addEventListener("click", () => abreMenu(hamb.getAttribute("aria-expanded") !== "true"));
  menu?.addEventListener("click", e => e.target.closest("a") && abreMenu(false));
  addEventListener("keydown", e => { if (e.key === "Escape" && menu?.classList.contains("aberto")) { abreMenu(false); hamb.focus(); } });
  matchMedia("(min-width: 1000px)").addEventListener("change", () => abreMenu(false));
  if (!$("#barra")) return;

  /* a pagina e a timeline: agulha e tempo seguem a rolagem */
  const secoes = $$("[data-clipe]"), segs = $$("[data-seg]"), agulha = $("#agulha"), tempo = $("#tempo"), prog = $("#progresso");
  let espera = false;
  const rola = () => {
    espera = false;
    const max = document.documentElement.scrollHeight - innerHeight, y = scrollY, p = Math.min(1, Math.max(0, y / max));
    const linha = y + 90, tops = secoes.map(s => s.getBoundingClientRect().top + y); tops[0] = 90;
    let i = tops.findLastIndex(t => t <= linha); if (i < 0) i = 0;
    const fim = tops[i + 1] ?? max + 90, q = Math.min(1, (linha - tops[i]) / Math.max(1, fim - tops[i]));
    agulha.style.transform = `translateX(${(i + q) / secoes.length * 100}%)`;
    segs.forEach((a, k) => k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    prog.style.transform = `scaleX(${p})`;
    const f = Math.round(p * 90 * 30), d = n => String(Math.floor(n)).padStart(2, "0");
    tempo.textContent = `00:${d(f / 1800)}:${d(f / 30 % 60)}:${d(f % 30)}`;
  };
  addEventListener("scroll", () => { if (!espera) { espera = true; requestAnimationFrame(rola); } }, { passive: true });
  addEventListener("resize", rola); rola();
  const cm = $("#compra-movel"), tapa = new Set();
  [$(".hero .botao"), $("#oferta")].forEach(el => visto(el, v => { v ? tapa.add(el) : tapa.delete(el); cm.classList.toggle("some", tapa.size > 0); }));

  /* videos so rodam enquanto aparecem */
  const pv = $("#p-video"), som = $("#som");
  /* o navegador so toca sozinho sem som; ao ativar, o video recomeca para a narracao fazer sentido */
  som?.addEventListener("click", () => {
    pv.muted = !pv.muted; som.setAttribute("aria-pressed", !pv.muted); $("span", som).textContent = pv.muted ? som.dataset.ligar : som.dataset.desligar;
    if (!pv.muted) { pv.currentTime = 0; pv.play().catch(() => {}); trackEvent("ouvir_video"); }
  });
  if (pv) { if (calmo) { pv.removeAttribute("autoplay"); pv.pause(); pv.controls = true; } else visto(pv, v => v ? pv.play().catch(() => {}) : pv.pause()); }
  visto($(".faixa"), v => { if (!calmo) $$(".faixa video").forEach(x => v ? x.play().catch(() => {}) : x.pause()); }, { rootMargin: "150px" });

  /* dificulta salvar as amostras: sem botao direito e sem arrastar imagem */
  addEventListener("contextmenu", e => { if (!e.target.closest("input")) e.preventDefault(); });
  addEventListener("dragstart", e => e.preventDefault());
  $$("video").forEach(v => { v.disablePictureInPicture = true; v.disableRemotePlayback = true; });

  /* abas baguncadas viram uma caixa */
  const bag = $(".bagunca");
  const mede = () => $$("li", bag).forEach(l => { l.style.setProperty("--dx", bag.clientWidth / 2 - l.offsetLeft - l.offsetWidth / 2 + "px"); l.style.setProperty("--dy", bag.clientHeight / 2 - l.offsetTop - l.offsetHeight / 2 + "px"); });
  let relogio;
  visto(bag, v => { clearTimeout(relogio); if (v) relogio = setTimeout(() => { mede(); bag.classList.add("juntou"); }, calmo ? 0 : 1300); }, { threshold: .55 });

  /* trilhas: abre uma por vez, numeros contam uma vez */
  $$("button.trilha-topo").forEach(b => b.addEventListener("click", () => {
    const t = b.closest(".trilha"), abre = !t.classList.contains("aberta"), antes = b.getBoundingClientRect().top;
    $$(".trilha").forEach(x => { const v = x === t && abre; x.classList.toggle("aberta", v); $("button.trilha-topo", x)?.setAttribute("aria-expanded", v); });
    scrollBy({ top: b.getBoundingClientRect().top - antes, behavior: "instant" });
    if (abre) { trackEvent("abrir_trilha", { trilha: t.className }); if ($("#fundo-video", t)) mostraFundo(); }
    rola();
  }));
  const fmt = new Intl.NumberFormat(document.documentElement.lang, { useGrouping: "always" });
  if (!calmo) $$("[data-conta]").forEach(b => { let ja = false; visto(b, v => {
    if (!v || ja) return; ja = true; const n = +b.dataset.conta, t0 = performance.now();
    const passo = t => { const p = Math.min(1, (t - t0) / 700); b.textContent = fmt.format(Math.round(n * (1 - (1 - p) ** 3))); if (p < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo);
  }); });

  /* fundos com troca de cor */
  const fv = $("#fundo-video"), fi = $("#fundo-img"); let estilo = "xadrez", cor = "azul", fundoVisivel = false;
  function mostraFundo() {
    const m = raiz + "midia/", anim = $("[data-filtro][aria-pressed=true]")?.dataset.filtro === "animados"; fv.hidden = !anim; $("#amostras").hidden = !anim;
    $$(".mini").forEach(b => b.classList.toggle("ativo", b.dataset.alvo === estilo));
    if (!anim) { fv.pause(); fi.src = m + estilo + ".webp"; return; }
    const b = `${m}fundos/${estilo}-${cor}`; fi.src = b + ".webp"; if (fv.dataset.b !== b) { fv.dataset.b = b; fv.poster = b + ".webp"; fv.src = b + ".mp4"; } if (!calmo && fundoVisivel) fv.play().catch(() => {});
  }
  if (fv) {
    visto(fv.parentElement, v => { fundoVisivel = v; v ? mostraFundo() : fv.pause(); });
    $$(".mini").forEach(b => b.addEventListener("click", () => { estilo = b.dataset.alvo; mostraFundo(); }));
    $$("[data-cor]").forEach(b => b.addEventListener("click", () => { cor = b.dataset.cor; $$("[data-cor]").forEach(x => x.setAttribute("aria-pressed", x === b)); $$(".mini[data-tipo=animados] img").forEach(i => { i.src = raiz + "midia/fundos/" + i.parentElement.dataset.alvo + "-" + cor + "-p.webp"; }); mostraFundo(); }));
    $$("[data-filtro]").forEach(b => b.addEventListener("click", () => { $$("[data-filtro]").forEach(x => x.setAttribute("aria-pressed", x === b)); $$(".mini").forEach(x => x.hidden = x.dataset.tipo !== b.dataset.filtro); estilo = $(`.mini[data-tipo="${b.dataset.filtro}"]`).dataset.alvo; mostraFundo(); }));
  }
  const ft = $("#fonte-texto"); ft?.addEventListener("input", () => $$("[data-fonte]").forEach(s => s.textContent = ft.value || ft.defaultValue));

  visto($("#oferta"), v => { if (v && !window.viuOferta) { window.viuOferta = true; trackEvent("ver_oferta"); } });
})();
