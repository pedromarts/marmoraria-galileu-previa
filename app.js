{
const $ = (s) => document.querySelector(s);
const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const suave = calmo ? "auto" : "smooth";

/* ───── Dados: para trocar fotos ou pedras, edite só estas listas ───── */
// "viva" = tem vídeo da obra sendo desenhada: video/<arq>.mp4 e img/vazio-<arq>.webp (o cômodo antes)
const FOTOS = [
  { arq: "gourmet", viva: 1, w: 1080, h: 1350, nome: "Área gourmet", texto: "Balcão com luz embutida", alt: "Área gourmet com balcão em pedra preta, painel de madeira e luz embutida sob o tampo" },
  { arq: "escada-preta", viva: 1, w: 1080, h: 1350, nome: "Escada em preto polido", texto: "Pisos e espelhos", alt: "Escada revestida em pedra preta polida contra parede branca" },
  { arq: "cozinha", viva: 1, w: 1080, h: 1350, nome: "Cozinha", texto: "Bancada preta com cuba dupla", alt: "Bancada de cozinha em pedra preta fosca com cuba dupla e armários de madeira" },
  { arq: "escada-curva", viva: 1, w: 1080, h: 1350, nome: "Escada curva", texto: "Degraus cortados em leque", alt: "Escada curva vista de cima, com degraus em pedra bege de veios marrons" },
  { arq: "ilha", w: 1080, h: 810, nome: "Ilha em mármore", texto: "Tampo com lateral até o piso", alt: "Ilha comprida em mármore branco com veios pretos, com a lateral descendo até o chão" },
  { arq: "recepcao", w: 1080, h: 1350, nome: "Recepção", texto: "Tampo claro em curva", alt: "Mesa de recepção com tampo claro em curva diante de parede de pedra natural" },
  { arq: "lavanderia", w: 1080, h: 1350, nome: "Lavanderia", texto: "Cuba embutida e frontão", alt: "Bancada de lavanderia em pedra bege com cuba embutida e armário azul" },
];
const PEDRAS = [
  { id: "veinado", nome: "Branco veinado", texto: "Veios escuros e marcados. Transforma uma ilha na peça principal da casa." },
  { id: "marrom", nome: "Marrom polido", texto: "Tom quente, próximo do couro e da madeira. Pede luz baixa e metal escuro." },
  { id: "carrara", nome: "Branco Carrara", texto: "Claro e discreto. Abre cozinhas e banheiros pequenos." },
  { id: "preto", nome: "Preto polido", texto: "Sóbrio, com veios brancos finos. Combina com madeira e aço." },
  { id: "ambar", nome: "Branco com âmbar", texto: "Fundo claro e veios dourados, para um lavabo que ninguém esquece." },
];
const SERVICOS = ["Bancada", "Ilha", "Escada", "Soleira", "Revestimento", "Reparo", "Outra peça"];
const FASES = ["No papel", "Em obra", "No final", "Pronta"];

/* ───── Modo diurno e noturno: o site sempre abre no noturno ───── */
const raiz = document.documentElement, botaoTema = $("#tema");
const aplicar = (tema) => {
  raiz.dataset.tema = tema;
  botaoTema.setAttribute("aria-label", tema === "dia" ? "Mudar para o modo noturno" : "Mudar para o modo diurno");
  $("meta[name=theme-color]").content = tema === "dia" ? "#f6f6f6" : "#111111";
};
aplicar(raiz.dataset.tema);
botaoTema.addEventListener("click", () => {
  const novo = raiz.dataset.tema === "dia" ? "noite" : "dia";
  if (calmo || !document.startViewTransition) { aplicar(novo); return; }
  // a luz se espalha em círculo a partir do botão
  const r = botaoTema.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(() => aplicar(novo)).ready.then(() => raiz.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
    { duration: 900, easing: "cubic-bezier(.6,0,.2,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
});

/* ───── Linhas que se desenham quando a seção aparece ───── */
const olho = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visto"); olho.unobserve(e.target); } }), { threshold: .12 });
document.querySelectorAll(".malha, .sobre").forEach((s) => olho.observe(s));

/* ───── Capa: a luz que passa e revela o mármore dourado ───── */
const g = $("#g"), palco = $(".capa-palco");
if (!calmo) {
  let x = 72, y = 20, ax = x, ay = y, toque = 0, visivel = true, quadro = 0;
  const passo = (t) => {
    quadro = visivel ? requestAnimationFrame(passo) : 0;
    if (t - toque > 1800) { ax = 50 + 46 * Math.sin(t / 2600); ay = 48 + 44 * Math.cos(t / 3700); }
    x += (ax - x) * .06; y += (ay - y) * .06;
    g.style.setProperty("--x", x.toFixed(1) + "%"); g.style.setProperty("--y", y.toFixed(1) + "%");
  };
  palco.addEventListener("pointermove", (e) => {
    const r = g.getBoundingClientRect();
    ax = (e.clientX - r.left) / r.width * 100; ay = (e.clientY - r.top) / r.height * 100; toque = performance.now();
  }, { passive: true });
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel && !quadro) quadro = requestAnimationFrame(passo); }).observe(palco);
}

/* ───── Galeria e visor ───── */
const visor = $("#visor"), trilho = $("#visor-trilho");
const comVideo = !calmo && !navigator.connection?.saveData;
const quadro = (f, i) => `
  <figure class="obra obra-${f.arq}"><button type="button" data-i="${i}" aria-label="Ampliar foto: ${f.nome}">
    <img src="img/${f.arq}-540.webp" srcset="img/${f.arq}-540.webp 540w, img/${f.arq}-1080.webp 1080w" sizes="${f.arq === "ilha" ? "(min-width:900px) 46vw, 310px" : "(min-width:900px) 24vw, 47vw"}" width="${f.w}" height="${f.h}" loading="lazy" alt="${f.alt}">${f.viva && comVideo ? `
    <video data-arq="${f.arq}" poster="img/vazio-${f.arq}.webp" muted playsinline preload="none" disablepictureinpicture disableremoteplayback aria-hidden="true" tabindex="-1"></video>` : ""}</button>
    <figcaption><b>${f.nome}</b><span>${f.texto}</span></figcaption></figure>`;
const lista = (viva) => FOTOS.map((f, i) => !!f.viva === viva ? quadro(f, i) : "").join("");
$("#galeria").innerHTML = `<div class="vivas">${lista(true)}</div><div class="tira">${lista(false)}</div>`;

/* A obra se desenha quando aparece na tela e termina na foto real. Se o aparelho barrar o vídeo, fica a foto. */
{
  const videos = [...document.querySelectorAll(".vivas video")];
  const buscar = (v) => { if (!v.src) { v.src = `video/${v.dataset.arq}.mp4`; v.preload = "auto"; } };
  const perto = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { buscar(e.target); perto.unobserve(e.target); } }), { rootMargin: "700px 0px" });
  const palcoVivo = new IntersectionObserver((es) => es.forEach(({ target: v, intersectionRatio: r }) => {
    clearTimeout(v.espera);
    if (r >= .5) {
      if (v.ended) return;
      v.espera = setTimeout(() => { buscar(v); v.play().catch((erro) => { if (erro.name !== "AbortError") v.remove(); }); }, (videos.indexOf(v) % (innerWidth < 900 ? 2 : 4)) * 420);
    } else if (r === 0 && v.src) { v.pause(); v.currentTime = 0; }
  }), { threshold: [0, .5] });
  for (const v of videos) { v.muted = true; v.addEventListener("error", () => v.remove()); perto.observe(v); palcoVivo.observe(v); }
}
trilho.innerHTML = FOTOS.map((f) => `
  <figure><img src="img/${f.arq}-1080.webp" width="${f.w}" height="${f.h}" loading="lazy" alt="${f.alt}"><figcaption><b>${f.nome}</b><span>${f.texto}</span></figcaption></figure>`).join("");
const atual = () => Math.round(trilho.scrollLeft / trilho.clientWidth);
const contar = () => { $("#visor-conta").textContent = `${atual() + 1} de ${FOTOS.length}`; };
const ir = (i, modo = suave) => trilho.scrollTo({ left: ((i + FOTOS.length) % FOTOS.length) * trilho.clientWidth, behavior: modo });
$("#galeria").addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  visor.showModal(); document.documentElement.classList.add("travado"); ir(+b.dataset.i, "instant"); contar();
});
trilho.addEventListener("scroll", contar, { passive: true });
$("#visor-ant").onclick = () => ir(atual() - 1);
$("#visor-prox").onclick = () => ir(atual() + 1);
$("#visor-fechar").onclick = () => visor.close();
visor.addEventListener("close", () => document.documentElement.classList.remove("travado"));
visor.addEventListener("keydown", (e) => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); ir(atual() + d); }
});

/* ───── Pedras: chapas uma atrás da outra ───── */
const pilha = $("#pilha");
pilha.innerHTML = PEDRAS.map((p) => `<button type="button" class="laje" data-id="${p.id}" aria-label="${p.nome}"><img src="img/pedra-${p.id}.webp" width="420" height="790" alt="" draggable="false"></button>`).join("");
const lajes = [...pilha.children];
let ordem = PEDRAS.map((p) => p.id);
const arrumar = () => {
  lajes.forEach((l) => { const p = ordem.indexOf(l.dataset.id); l.style.setProperty("--p", p); l.setAttribute("aria-pressed", p === 0); });
  const p = PEDRAS.find((q) => q.id === ordem[0]);
  $("#ficha-nome").textContent = p.nome; $("#ficha-texto").textContent = p.texto;
};
const girar = (n) => { n = (n + ordem.length) % ordem.length; ordem = [...ordem.slice(n), ...ordem.slice(0, n)]; arrumar(); };
arrumar();
$("#pedra-prox").onclick = () => girar(1);
$("#pedra-ant").onclick = () => girar(-1);
let inicio = null, arrastou = false;
pilha.addEventListener("pointerdown", (e) => { inicio = e.clientX; arrastou = false; });
addEventListener("pointerup", (e) => {
  if (inicio === null) return;
  const d = e.clientX - inicio; inicio = null;
  if (Math.abs(d) > 36) { arrastou = true; girar(d < 0 ? 1 : -1); }
});
addEventListener("pointercancel", () => { inicio = null; });
pilha.addEventListener("click", (e) => {
  if (arrastou) { arrastou = false; return; }
  const l = e.target.closest(".laje"); if (l) girar(ordem.indexOf(l.dataset.id));
});

/* ───── Formulário → WhatsApp ───── */
const form = $("#form"), nome = $("#nome"), aviso = $("#aviso");
$("#opcoes").innerHTML = SERVICOS.map((s, i) => `<label><input type="checkbox" id="servico-${i}" name="servico" value="${s}"><span>${s}</span></label>`).join("");
$("#fases").innerHTML = FASES.map((f, i) => `<label><input type="radio" id="fase-${i}" name="fase" value="${f}"><span>${f}</span></label>`).join("");
$("#fases").addEventListener("change", (e) => $("#fases").style.setProperty("--ate", FASES.indexOf(e.target.value) / (FASES.length - 1)));
const detalhes = $("#detalhes");
const crescer = () => { detalhes.style.height = "auto"; detalhes.style.height = detalhes.scrollHeight + 1 + "px"; };
detalhes.addEventListener("input", crescer);
// "Orçar com esta pedra": a escolha entra como texto nos detalhes, e a pessoa pode apagar
$("#ficha-usar").addEventListener("click", () => {
  const resto = detalhes.value.replace(/^Pedra de interesse: .*\n?/m, "").trim();
  detalhes.value = `Pedra de interesse: ${PEDRAS.find((p) => p.id === ordem[0]).nome}` + (resto ? "\n" + resto : ""); crescer();
});
document.querySelectorAll("[data-servico]").forEach((a) => a.addEventListener("click", () => {
  form.querySelector(`[name=servico][value="${a.dataset.servico}"]`).checked = true;
}));

const montar = () => {
  const servicos = [...form.querySelectorAll("[name=servico]:checked")].map((c) => c.value);
  const linhas = [
    "🏛️ *Pedido de orçamento*", "Marmoraria Galileu", "",
    `👤 *Nome:* ${nome.value.trim()}`,
    `📐 *Projeto:* ${servicos.join(", ") || "A definir"}`,
  ];
  if (form.fase.value) linhas.push(`🏗️ *Momento da obra:* ${form.fase.value}`);
  const local = form.local.value.trim(), det = form.detalhes.value.trim();
  if (local) linhas.push(`📍 *Local:* ${local}`);
  if (det) linhas.push("", `📝 *Detalhes:* ${det}`);
  linhas.push("", "✨ Enviado pelo site");
  return linhas.join("\n");
};
const erroNome = (ligado) => { $("#erro-nome").hidden = !ligado; nome.setAttribute("aria-invalid", ligado); };
nome.addEventListener("input", () => nome.value.trim() && erroNome(false));
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!nome.value.trim()) { erroNome(true); nome.focus(); return; }
  const url = `https://api.whatsapp.com/send?phone=${window.GALILEU.whatsappOrcamento}&text=${encodeURIComponent(montar())}`;
  // Se o navegador (ex.: o do Instagram) bloquear a abertura, o link abaixo do botão resolve.
  const link = Object.assign(document.createElement("a"), { href: url, target: "_blank", rel: "noopener", textContent: "Abrir o WhatsApp" });
  aviso.replaceChildren("Mensagem pronta. Se o WhatsApp não abrir sozinho, toque aqui: ", link);
  if (window.self !== window.top) return; // prévia dentro de outra página: só o link funciona
  if (matchMedia("(pointer: coarse)").matches) location.href = url; else window.open(url, "_blank", "noopener");
});

/* ───── Linha dourada que corre pela página conforme a rolagem e se liga aos textos e às fotos ───── */
{
  const corre = document.createElement("div"); corre.className = "corre"; corre.setAttribute("aria-hidden", "true");
  const ponta = document.createElement("b"); document.body.append(corre);
  let segs = [], T = 0, quadro = 0;
  const alvo = () => { const max = document.documentElement.scrollHeight - innerHeight; const p = max > 0 ? scrollY / max : 1; return scrollY + innerHeight * (.6 + .4 * p); };
  const caixa = (el) => { const r = el.getBoundingClientRect(); return { esq: r.left, dir: r.right, topo: r.top + scrollY, base: r.bottom + scrollY }; };
  const escrito = (el) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return { esq: b.left, dir: b.right, y: Math.round(b.top + scrollY + b.height * .54) }; };
  const montar = () => {
    const borda = parseFloat(getComputedStyle($(".malha"), "::before").left);
    const W = raiz.clientWidth, esq = borda, dir = W - borda - 1, giro = Math.min(240, innerHeight * .28), largo = W >= 900;
    const quebras = ["#trabalhos", "#pedras", "#orcamento", "#sobre", "#contato"].map((s) => caixa($(s)).topo);
    const fim = caixa($("#contato")).base;
    let x = dir, y = $(".topo").offsetHeight, t = y; segs = [];
    for (const [i, q] of quebras.entries()) {
      const vira = Math.min(giro, ((quebras[i + 1] ?? fim) - q) * .5);
      segs.push({ v: 1, x, y, len: q - y, t0: t, t1: q });
      const nx = x === dir ? esq : dir;
      segs.push({ v: 0, x: Math.min(x, nx), y: q, len: Math.abs(nx - x), t0: q, t1: q + vira, volta: nx < x });
      x = nx; y = q; t = q + vira;
    }
    segs.push({ v: 1, x, y, len: fim - y, t0: t, t1: fim });
    const ultima = segs.at(-1), tronco = [...segs];
    // ramais: saem da linha principal e param em um ponto ao lado do texto ou da foto
    const linhaEm = (ry) => tronco.find((s) => s.v && ry >= s.y && ry <= s.y + s.len)?.x ?? esq;
    const ramal = (de, ate, ry, t0 = ry) => {
      const len = Math.abs(ate - de); if (len < 8) return t0;
      const t1 = t0 + Math.min(200, 40 + len * .3);
      segs.push({ v: 0, ramo: 1, x: Math.min(de, ate), y: ry, len, t0, t1, volta: ate < de }); return t1;
    };
    const ligar = (el, ate) => { // margem → texto → próximo elemento
      const r = escrito(el), m = linhaEm(r.y);
      if (m > r.dir) { ramal(m, r.dir + 16, r.y); return; }
      const t1 = ramal(m, r.esq - 10, r.y); ramal(r.dir + 16, largo && ate ? caixa(ate).esq - 18 : dir, r.y, t1);
    };
    ligar($(".cabeca h2"), $(".cabeca p")); ligar($(".servicos h3"), $(".servicos ul")); ligar($(".ficha h2")); ligar($(".orc-texto h2"), $("#form")); ligar($(".sobre-cargo"));
    for (const base of new Set([...document.querySelectorAll(".vivas button")].map((b) => Math.round(caixa(b).base)))) { const m = linhaEm(base); ramal(m, m === esq ? dir : esq, base + (largo ? 8 : 5)); }
    { const f = caixa($(".ficha-atual")); ramal(linhaEm(f.topo), largo ? caixa($("#pilha")).dir + 22 : f.esq, Math.round(f.topo)); }
    { const l = caixa($(".rodape img")), ry = Math.round((l.topo + l.base) / 2); ramal(linhaEm(ry), l.esq - 10, ry); }
    corre.replaceChildren(...segs.flatMap((s) => {
      s.el = document.createElement("i"); if (s.ramo) s.el.className = "ramo";
      s.el.style.cssText = `left:${s.x}px;top:${s.y}px;` + (s.v ? `width:1px;height:${s.len}px;transform-origin:0 0` : `height:1px;width:${s.len}px;transform-origin:${s.volta ? "100%" : "0"} 0`);
      if (!s.ramo) return [s.el];
      s.no = document.createElement("u"); s.no.style.cssText = `left:${s.volta ? s.x : s.x + s.len}px;top:${s.y}px`; return [s.el, s.no];
    }), ponta);
    corre.ultima = ultima; pintar();
  };
  const pintar = () => {
    for (const s of segs) {
      const k = Math.min(1, Math.max(0, (T - s.t0) / (s.t1 - s.t0)));
      if (k !== s.k) { s.k = k; s.el.style.transform = s.v ? `scaleY(${k})` : `scaleX(${k})`; s.no?.classList.toggle("aceso", k === 1); }
      if (!s.ramo && k > 0 && (k < 1 || s === corre.ultima)) ponta.style.transform = s.v ? `translate(${s.x}px,${s.y + s.len * k}px)` : `translate(${s.volta ? s.x + s.len * (1 - k) : s.x + s.len * k}px,${s.y}px)`;
    }
  };
  const andar = () => { const a = alvo(), d = a - T; T = calmo || Math.abs(d) < .5 ? a : T + d * .13; pintar(); quadro = T === a ? 0 : requestAnimationFrame(andar); };
  const acordar = () => { if (!quadro) quadro = requestAnimationFrame(andar); };
  addEventListener("scroll", acordar, { passive: true });
  new ResizeObserver(() => { montar(); acordar(); }).observe(document.body);
  document.fonts?.ready.then(() => { montar(); acordar(); });
}
}
