// The cinema version (VERSAO=cinema): an editorial film-magazine layout on a
// calibrated colour-room ground. Frames are never cropped, filtered, zoomed or
// written over: every box takes the frame's own ratio (or letterboxes it on
// black), captions sit under the picture, and the header is opaque wherever it
// can pass over a frame. Every value from content/ goes through esc().

import {
  esc, embedUrl, picture, variant, keep, fullTitle, frames, addressLines, mapHref, telHref, pad2, paragraphs,
  swatches, paletteLabel, ARROW_LEFT, ARROW_RIGHT, PLAY,
} from "./templates.mjs";

/** The four reading groups of the index; each project keeps its own format in captions and credits. */
const GRUPO = {
  "Série": "cinema",
  "Longa-metragem": "cinema",
  "Curta-metragem": "cinema",
  "Entretenimento": "cinema",
  "Publicidade": "publicidade",
  "Conteúdo de marca": "publicidade",
  "Documentário": "documentario",
  "Videoclip": "videoclips",
};
const FILTROS = [
  ["all", "Todos"],
  ["cinema", "Séries & Cinema"],
  ["publicidade", "Publicidade"],
  ["documentario", "Documentário"],
  ["videoclips", "Videoclips"],
];

const UP = `<svg class="ico ico-up" viewBox="0 0 12 24" aria-hidden="true"><path d="M1 7l5-5 5 5M6 2v21"/></svg>`;
const NAV = [["trabalho", "Trabalho"], ["estudio", "Estúdio"], ["contacto", "Contacto"]];

const ratioNum = (im) => (im?.width && im?.height ? im.width / im.height : 16 / 9);
const ar = (im) => `aspect-ratio:${im?.width || 16} / ${im?.height || 9}`;
/** The ratio shown for a project: the CMS override, else the measured one (most common first). */
const ratioOf = (p, im) => p.aspecto || (im ? im.ratio : String(p.proporcao || "").split(" · ")[0]) || "";
const credits = (p) => [p.realizacao && `Real. ${esc(p.realizacao)}`, p.fotografia && `DOP ${esc(p.fotografia)}`].filter(Boolean);
/** A trailer link that several projects share is a placeholder, not theirs: it stays hidden until it is fixed. */
const videoOf = (ctx, p) => (p.video && ctx.projects.filter((q) => q.video === p.video).length === 1 ? embedUrl(p.video) : "");

/** A frame in a box of its own ratio, on black; `alt` is a second still that dissolves in on hover. */
function box(im, { alt = "", sizes = "100vw", eager = false, href = "", cls = "", second = null, attrs = "" } = {}) {
  const tag = href ? "a" : "span";
  const swap = second ? picture(second, { alt: "", sizes, cls: "alt" }) : "";
  return `<${tag}${href ? ` href="${esc(href)}"` : ""} class="box${cls ? " " + cls : ""}" style="${ar(im)}"${attrs}>${picture(im, { alt, sizes, eager, fade: !eager })}${swap}</${tag}>`;
}

/** The other still closest to the cover's ratio (within 3%), for the hover dissolve; any other is letterboxed. */
function secondStill(p, img) {
  const cover = img(p.capa);
  const rest = frames(p, img).filter((im) => im.src !== cover.src);
  const r = ratioNum(cover);
  return rest.find((im) => Math.abs(ratioNum(im) / r - 1) < 0.03) || rest[0] || null;
}

/** Section head: the index number in the margin column, the heading, a note on the right. */
const secHead = (n, id, title, note = "") =>
  `<header class="sec-head"><span class="idx">${n}</span><h2 id="${id}">${title}</h2>${note ? `<p class="sec-note">${note}</p>` : ""}</header>`;

// ---------------------------------------------------------------- layout

function layout(ctx, { title, description, path, image, body, bodyClass = "", current = "", footMail = true }) {
  const { site } = ctx;
  const docTitle = title ? `${title} · ${site.nome}` : `${site.nome} · color grading`;
  const canonical = site.url + path;
  const og = image ? site.url + image : "";
  return `<!doctype html>
<html lang="pt-PT" data-versao="cinema">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(docTitle)}</title>
<meta name="description" content="${esc(description || site.descricao)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.nome)}">
<meta property="og:title" content="${esc(title || site.nome)}">
<meta property="og:description" content="${esc(description || site.descricao)}">
<meta property="og:url" content="${esc(canonical)}">
${og ? `<meta property="og:image" content="${esc(og)}">\n<meta name="twitter:card" content="summary_large_image">` : ""}
<meta name="theme-color" content="#0A0A0B">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/ibm-plex-mono-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${esc(ctx.assets?.cinema || "/cinema.css")}">
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ""}>
<a class="skip" href="#conteudo">Saltar para o conteúdo</a>
<header class="mast" id="topo">
  <div class="mast-in">
    <a class="brand" href="/"><img src="/logo-justo.svg" alt="${esc(site.nome)}" width="77" height="30"></a>
    <p class="station">Sala de cor · Caxias, Lisboa</p>
    <nav aria-label="Principal">
      ${NAV.map(([id, label]) => `<a href="/${id}/"${current === id ? ' class="on"' : ""}${path === `/${id}/` ? ' aria-current="page"' : ""}>${label}</a>`).join("\n      ")}
    </nav>
  </div>
</header>
<main id="conteudo">
${body}
</main>
${footer(ctx, footMail)}
<script src="${esc(ctx.assets?.cinemaJs || "/cinema.js")}" defer></script>
</body>
</html>
`;
}

/** The email set large with a copy button: the quickest way to reach the studio. */
function mailBlock(c, cls = "") {
  if (!c.email) return "";
  return `<div class="mail-row${cls ? " " + cls : ""}">
      <a class="mail" href="mailto:${esc(c.email)}">${esc(c.email).replace("@", "@<wbr>")}</a>
      <button type="button" class="copy" data-copy="${esc(c.email)}"><span class="copy-label">Copiar email</span><span class="copy-done" aria-hidden="true">Copiado</span></button>
      <span class="copy-status visually-hidden" role="status"></span>
    </div>`;
}

function footer(ctx, withMail) {
  const { site } = ctx;
  const c = site.contacto || {};
  const morada = addressLines(c.morada);
  const ig = c.instagram ? c.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "") : "";
  return `<footer class="foot">
  <div class="wrap">
    ${withMail ? `<div class="foot-mail">
      ${c.texto ? `<p class="foot-lead">${keep(c.texto)}</p>` : ""}
      ${mailBlock(c)}
    </div>` : ""}
    <div class="foot-cols">
      ${c.telefone ? `<div><p class="lbl">Telefone</p><p><a href="${esc(telHref(c.telefone))}">${esc(c.telefone)}</a></p></div>` : ""}
      ${morada.length ? `<div><p class="lbl">Morada</p><address><a href="${esc(mapHref(c))}" rel="noopener" target="_blank">${morada.map(esc).join("<br>")}</a></address></div>` : ""}
      ${c.instagram || c.vimeo ? `<div><p class="lbl">Redes</p><ul>${c.instagram ? `<li><a href="${esc(c.instagram)}" rel="me">Instagram ${esc(ig)}</a></li>` : ""}${c.vimeo ? `<li><a href="${esc(c.vimeo)}" rel="me">Vimeo</a></li>` : ""}</ul></div>` : ""}
      <nav aria-label="Páginas"><p class="lbl">Páginas</p><ul>${NAV.map(([id, l]) => `<li><a href="/${id}/">${l}</a></li>`).join("")}<li><a href="/estudio/#processo">Processo</a></li></ul></nav>
    </div>
    <div class="foot-base">
      <a class="foot-brand" href="/" aria-label="${esc(site.nome)}, início"><img src="/logo-justo.svg" alt="" width="77" height="30"></a>
      <p>© ${new Date().getFullYear()} ${esc(site.nome)} · color grading</p>
      <a class="to-top" href="#topo">Voltar ao topo ${UP}</a>
    </div>
  </div>
</footer>`;
}

// ---------------------------------------------------------------- pieces

/** The selection: the owner's picks (CMS `selecao`), after the one that opens the page. */
function picks(ctx) {
  const { site, projects } = ctx;
  const bySlug = new Map(projects.map((p) => [p.slug, p]));
  const chosen = (site.selecao || []).map((s) => bySlug.get(s)).filter(Boolean);
  for (const p of projects) if (chosen.length < 9 && !chosen.includes(p)) chosen.push(p);
  return { hero: chosen[0], sel: chosen.slice(1, 9) };
}

/**
 * The magazine grid: rows of one wide frame or two offset frames. The widest
 * frames take the wide rows; the rest keep the owner's order.
 */
function selectionGrid(ctx, list) {
  const { img } = ctx;
  const pattern = ["w", "p", "w2", "q", "r"]; // w: full width · p: 7+5, right lower · w2: indented · q: 5+7, left lower · r: 4+8
  const slots = [];
  for (let i = 0; slots.flat().length < list.length; i++) {
    const kind = pattern[i % pattern.length];
    slots.push(kind.startsWith("w") ? [kind] : [kind + "a", kind + "b"]);
  }
  const wideCount = slots.filter((s) => s.length === 1).length;
  const byRatio = [...list].sort((a, b) => ratioNum(img(b.capa)) - ratioNum(img(a.capa)));
  const wides = byRatio.slice(0, wideCount);
  const rest = list.filter((p) => !wides.includes(p));
  const order = list.filter((p) => wides.includes(p));
  const out = [];
  for (const s of slots) for (const k of s) {
    const p = k.startsWith("w") ? order.shift() : rest.shift();
    if (p) out.push([k, p]);
  }
  return out
    .map(([k, p]) => {
      const cover = img(p.capa);
      const wide = k.startsWith("w");
      const sizes = wide ? "(max-width: 760px) 100vw, 92vw" : "(max-width: 760px) 100vw, 56vw";
      const cr = credits(p);
      return `<article class="s s-${k}">
        ${box(cover, { alt: fullTitle(p), sizes, href: `/trabalho/${p.slug}/`, cls: "swap", second: secondStill(p, img) })}
        <div class="s-cap">
          <h3><a href="/trabalho/${esc(p.slug)}/">${keep(p.titulo)}</a>${p.subtitulo ? ` <span class="sub">${esc(p.subtitulo)}</span>` : ""}</h3>
          <span class="mono s-y">${p.ano}</span>
          <p class="mono s-meta">${[esc(p.formato), esc(ratioOf(p, cover)), ...cr].filter(Boolean).join(" · ")}</p>
        </div>
      </article>`;
    })
    .join("\n      ");
}

/** The typographic index of every project, filterable by group, with a preview of the cover by the pointer. */
function indexTable(ctx, { headId = "h-indice", n = "02", thumbs = false } = {}) {
  const { projects, img } = ctx;
  const counts = { all: projects.length };
  for (const p of projects) counts[GRUPO[p.formato]] = (counts[GRUPO[p.formato]] || 0) + 1;
  const rows = projects
    .map((p) => {
      const cover = img(p.capa);
      const cr = credits(p);
      const fmt = [...cr, esc(ratioOf(p, null))].filter(Boolean).join(" · ");
      return `<tr data-cat="${GRUPO[p.formato]}" data-src="${esc(variant(cover, 640))}" data-ar="${ratioNum(cover).toFixed(4)}">
          <td class="i-y">${p.ano}</td>
          <td class="i-t">${thumbs ? `<span class="i-thumb" style="${ar(cover)}">${picture(cover, { alt: "", sizes: "96px", fade: true })}</span>` : ""}<a href="/trabalho/${esc(p.slug)}/">${keep(p.titulo)}</a>${p.subtitulo ? ` <span class="sub">${esc(p.subtitulo)}</span>` : ""}</td>
          <td class="i-c">${esc(p.formato)}</td>
          <td class="i-cr">${fmt}</td>
        </tr>`;
    })
    .join("\n        ");
  return `<section class="sec index-sec" id="indice" aria-labelledby="${headId}" data-index>
    ${secHead(n, headId, "Índice", `<span data-count>${projects.length}</span> projetos`)}
    <div class="filters" role="group" aria-label="Filtrar por categoria">
      ${FILTROS.filter(([k]) => counts[k])
        .map(([k, l]) => `<button type="button" data-filter="${k}" aria-pressed="${k === "all"}">${l}<sup>${counts[k]}</sup></button>`)
        .join("\n      ")}
    </div>
    <table class="index${thumbs ? " with-thumbs" : ""}">
      <thead><tr><th scope="col" class="i-y">Ano</th><th scope="col" class="i-t">Projeto</th><th scope="col" class="i-c">Categoria</th><th scope="col" class="i-cr">Créditos / Formato</th></tr></thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
    <div class="peek" aria-hidden="true"></div>
  </section>`;
}

// ---------------------------------------------------------------- pages

export function renderHome(ctx) {
  const { site, img } = ctx;
  const { hero, sel } = picks(ctx);
  const cover = img(hero.capa);
  const anos = sel.map((p) => p.ano);
  const de = Math.min(...anos), ate = Math.max(...anos);
  const sobre = site.sobre || {};
  const firstPara = String(sobre.texto || "").split(/\n\s*\n/)[0] || "";
  const body = `
  <section class="open wrap" aria-labelledby="h-open">
    <div class="open-head">
      <h1 id="h-open" class="display">${esc(site.intro)}</h1>
      <ul class="open-data mono">
        <li>Color grading · Lisboa</li>
        <li>Dois coloristas</li>
        <li>Mais de dez anos de cor</li>
      </ul>
    </div>
    <figure class="feature">
      ${box(cover, { alt: fullTitle(hero), sizes: "(max-width: 1760px) 100vw, 1680px", eager: true, href: `/trabalho/${hero.slug}/` })}
      <figcaption class="cap mono">
        <span>Frame 01 — ${esc(hero.titulo)} · ${hero.ano}</span>
        <span class="cap-mid">${esc(hero.formato)} · ${esc(ratioOf(hero, cover))}</span>
        <a href="/trabalho/${esc(hero.slug)}/" class="cap-link">Ver projeto ${ARROW_RIGHT}</a>
      </figcaption>
    </figure>
  </section>

  <section class="sec wrap" id="selecao" aria-labelledby="h-selecao">
    ${secHead("01", "h-selecao", "Seleção", `${pad2(sel.length)} projetos · ${de === ate ? de : `${de}—${ate}`}`)}
    <div class="sel">
      ${selectionGrid(ctx, sel)}
    </div>
  </section>

  <div class="wrap">${indexTable(ctx)}</div>

  <section class="sec wrap studio-teaser" aria-labelledby="h-estudio">
    ${secHead("03", "h-estudio", "Estúdio")}
    <div class="teaser">
      ${sobre.foto ? `<figure class="room">${picture(img(sobre.foto), { alt: sobre.foto_alt || "", sizes: "(max-width: 760px) 100vw, 520px", fade: true })}<figcaption class="mono">Sala de cor — Caxias, Lisboa</figcaption></figure>` : ""}
      <div class="teaser-text">
        ${sobre.titulo ? `<p class="manifesto">${esc(sobre.titulo)}</p>` : ""}
        ${firstPara ? `<p class="lede">${keep(firstPara)}</p>` : ""}
        <p class="onward"><a href="/estudio/">O estúdio e o processo ${ARROW_RIGHT}</a></p>
      </div>
    </div>
  </section>`;
  return layout(ctx, { path: "/", image: cover?.src, body, bodyClass: "home" });
}

export function renderWork(ctx) {
  const body = `
  <div class="wrap page">
    <header class="page-head"><h1 class="display">Trabalho</h1><p class="lede">${esc(ctx.site.descricao)}</p></header>
    ${indexTable(ctx, { headId: "h-arquivo", n: "01", thumbs: true })}
  </div>`;
  return layout(ctx, { title: "Trabalho", description: `Todo o trabalho da ${ctx.site.nome}: séries, cinema, documentário, videoclips e publicidade.`, path: "/trabalho/", body, bodyClass: "work", current: "trabalho" });
}

const PROCESSO = [
  ["01", "Look Dev", "Referências, testes e conversas com a equipa criativa. A construção de uma linguagem visual antes da sessão de cor."],
  ["02", "Color Grading", "Equilíbrio, contraste, continuidade e decisões criativas, plano a plano, com acompanhamento da equipa."],
  ["03", "Finishing", "Preparação da imagem para o destino final, respeitando o formato e as especificações de entrega."],
];

export function renderStudio(ctx) {
  const { site, img } = ctx;
  const sobre = site.sobre || {};
  const tech = (site.tecnico || []).filter((t) => t?.rotulo && t?.valor);
  const specs = [...tech.map((t) => [t.rotulo, t.valor]), ["Sessões", "Na sala, em Caxias, ou à distância"]];
  const reel = embedUrl(site.showreel);
  const body = `
  <div class="wrap page">
    <header class="page-head"><h1 class="display">${esc(sobre.titulo || "Estúdio")}</h1></header>
    <section class="studio" aria-label="O estúdio">
      ${sobre.foto ? `<figure class="room">${picture(img(sobre.foto), { alt: sobre.foto_alt || "", sizes: "(max-width: 760px) 100vw, 520px", eager: true })}<figcaption class="mono">Sala de cor — Caxias, Lisboa</figcaption></figure>` : ""}
      <div class="studio-text">
        <div class="lede-stack">${paragraphs(sobre.texto)}</div>
        ${reel ? `<p class="trailer"><button type="button" class="play" data-embed="${esc(reel)}" data-title="Showreel">${PLAY} Ver showreel</button></p>` : ""}
        <p class="onward"><a href="/contacto/">Falar connosco ${ARROW_RIGHT}</a></p>
      </div>
    </section>
    <section class="sec" id="especificacoes" aria-labelledby="h-specs">
      ${secHead("01", "h-specs", "Especificações")}
      <dl class="specs">${specs.map(([l, v]) => `<div><dt>${esc(l)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    </section>
    <section class="sec" id="processo" aria-labelledby="h-processo">
      ${secHead("02", "h-processo", "Processo")}
      <ol class="process">${PROCESSO.map(([n, t, d]) => `<li><span class="idx">${n}</span><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol>
    </section>
  </div>`;
  return layout(ctx, { title: "Estúdio", description: `${sobre.titulo || ""} ${ctx.site.descricao}`.trim(), path: "/estudio/", image: sobre.foto ? img(sobre.foto)?.src : "", body, bodyClass: "studio-page", current: "estudio" });
}

export function renderContact(ctx) {
  const c = ctx.site.contacto || {};
  const morada = addressLines(c.morada);
  const ig = c.instagram ? c.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, "@").replace(/\/$/, "") : "";
  const rows = [
    ["Telefone", c.telefone ? `<a href="${esc(telHref(c.telefone))}">${esc(c.telefone)}</a>` : ""],
    ["Morada", morada.length ? `<a href="${esc(mapHref(c))}" rel="noopener" target="_blank">${morada.map(esc).join("<br>")}</a>` : ""],
    ["Instagram", c.instagram ? `<a href="${esc(c.instagram)}" rel="me">${esc(ig)}</a>` : ""],
    ["Vimeo", c.vimeo ? `<a href="${esc(c.vimeo)}" rel="me">Vimeo</a>` : ""],
  ].filter(([, v]) => v);
  const form = c.formspree
    ? `<form class="form" data-email="${esc(c.email || "")}" action="https://formspree.io/f/${esc(c.formspree)}" method="POST" aria-labelledby="h-pedido">
        <h2 id="h-pedido" class="form-h">Pedido de orçamento</h2>
        <div class="field"><label for="f-nome">Nome</label><input id="f-nome" name="nome" autocomplete="name"></div>
        <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="f-projeto">Projeto</label><input id="f-projeto" name="projeto" placeholder="Formato, duração, câmara, data de entrega"></div>
        <div class="field"><label for="f-msg">Mensagem</label><textarea id="f-msg" name="mensagem" rows="5" required></textarea></div>
        <input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp">
        <button type="submit" class="send">Enviar pedido ${ARROW_RIGHT}</button>
        <p class="form-status" role="status"></p>
      </form>`
    : "";
  const body = `
  <div class="wrap page">
    <header class="page-head"><h1 class="display">Contacto</h1>${c.texto ? `<p class="lede">${esc(c.texto)}</p>` : ""}</header>
    <div class="contact">
      <div class="contact-main">
        ${mailBlock(c, "big")}
        <dl class="details">${rows.map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join("")}</dl>
      </div>
      ${form}
    </div>
  </div>`;
  return layout(ctx, { title: "Contacto", description: c.texto, path: "/contacto/", body, bodyClass: "contact-page", current: "contacto", footMail: false });
}

export function renderProject(ctx, p, prev, next) {
  const { img, projects } = ctx;
  const stills = frames(p, img);
  const cover = img(p.capa);
  const total = stills.length;
  const idx = projects.indexOf(p) + 1;
  const embed = videoOf(ctx, p);
  // The contact sheet's cells share the most common ratio among the stills; any other still is letterboxed in it.
  const counts = new Map();
  for (const im of stills) counts.set(im.ratio, (counts.get(im.ratio) || 0) + 1);
  const common = [...counts].sort((a, b) => b[1] - a[1])[0][0];
  const cell = stills.find((im) => im.ratio === common);
  const tall = cell.height > cell.width;
  const camera = [p.camara, ratioOf(p, null)].filter(Boolean).map(esc).join(" · ");
  const ficha = [
    ["Produtora", esc(p.producao || "")],
    ["Realização", esc(p.realizacao || "")],
    ["Direção de fotografia", esc(p.fotografia || "")],
    ["Colorista", esc(p.cor || ctx.site.nome)],
    ["Câmara / Formato", camera],
    ["Entrega", esc(p.entrega || "")],
    ["Agência", esc(p.agencia || "")],
    ["Cliente", esc(p.cliente || "")],
  ].filter(([, v]) => v);
  const first = stills[0];
  const nextIm = next ? img(next.capa) : null;
  const body = `
  <article class="proj">
    <figure class="p-lead" style="--r:${ratioNum(first).toFixed(4)}">
      <a class="still box" href="${esc(first.src)}" data-index="0" style="${ar(first)}">${picture(first, { alt: `${fullTitle(p)}, fotograma 1`, sizes: "100vw", eager: true })}</a>
      <figcaption class="cap mono wrap"><span>Frame 01 — ${esc(first.ratio || "")}</span><span>${pad2(1)} / ${pad2(total)}</span></figcaption>
    </figure>
    <div class="wrap">
      <header class="p-head">
        <p class="crumbs mono"><a href="/trabalho/">${ARROW_LEFT} Trabalho</a><span>${pad2(idx)} / ${pad2(projects.length)}</span></p>
        <h1 class="display">${keep(p.titulo)}</h1>
        <p class="p-sub">${[p.subtitulo && esc(p.subtitulo), `<span class="mono">${esc(p.formato)} · ${p.ano}</span>`].filter(Boolean).join(" ")}</p>
      </header>
      ${p.notas ? `<div class="notes">${paragraphs(p.notas)}</div>` : ""}
      <section class="sec" aria-labelledby="h-ficha">
        ${secHead("01", "h-ficha", "Ficha técnica")}
        <dl class="ficha">${ficha.map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join("")}${
          p.paleta?.length
            ? `<div class="ficha-pal"><dt>Paleta medida</dt><dd><span class="palette" role="img" aria-label="Paleta da grade, da sombra à luz: ${esc(paletteLabel(p))}">${swatches(p)}</span></dd></div>`
            : ""
        }</dl>
        ${embed ? `<div class="player"><button type="button" class="play" data-embed="${esc(embed)}" data-title="Trailer de ${esc(fullTitle(p))}">${PLAY} Ver trailer</button></div>` : ""}
      </section>
      ${
        total > 1
          ? `<section class="sec" aria-labelledby="h-folha">
        ${secHead("02", "h-folha", "Folha de contactos", `${pad2(total)} fotogramas · ${esc(common)}`)}
        <ol class="sheet${tall ? " sheet-tall" : ""}" style="--cell:${cell.width} / ${cell.height}">
          ${stills
            .map(
              (im, i) => `<li><a class="still box" href="${esc(im.src)}" data-index="${i}">${picture(im, { alt: `${fullTitle(p)}, fotograma ${i + 1}`, sizes: tall ? "(max-width: 760px) 50vw, 25vw" : "(max-width: 760px) 50vw, 33vw", fade: true })}</a><p class="mono"><span>${pad2(i + 1)}</span><span>${esc(im.ratio || "")}</span></p></li>`,
            )
            .join("\n          ")}
        </ol>
      </section>`
          : ""
      }
      <nav class="next" aria-label="Outros trabalhos">
        ${
          next
            ? `<a class="next-link" href="/trabalho/${esc(next.slug)}/">
          <span class="next-text"><span class="mono">Seguinte</span><b class="next-title">${keep(next.titulo)}</b><span class="mono">${esc(next.formato)} · ${next.ano}</span></span>
          <span class="box" style="${ar(nextIm)}">${picture(nextIm, { alt: "", sizes: "(max-width: 760px) 100vw, 50vw", fade: true })}</span>
        </a>`
            : ""
        }
        <p class="next-row mono">
          ${prev ? `<a href="/trabalho/${esc(prev.slug)}/">${ARROW_LEFT} ${esc(prev.titulo)}</a>` : "<span></span>"}
          <a href="/trabalho/">Todo o trabalho</a>
        </p>
      </nav>
    </div>
  </article>
  <dialog class="lightbox" aria-label="Fotogramas">
    <p class="lb-n mono" aria-live="polite"></p>
    <button type="button" class="lb-close mono">Fechar</button>
    <button type="button" class="lb-prev" aria-label="Fotograma anterior">${ARROW_LEFT}</button>
    <button type="button" class="lb-next" aria-label="Fotograma seguinte">${ARROW_RIGHT}</button>
  </dialog>`;
  const description = [p.formato + (p.ano ? `, ${p.ano}` : ""), p.realizacao && `realização de ${p.realizacao}`, p.fotografia && `fotografia de ${p.fotografia}`].filter(Boolean).join(", ");
  return layout(ctx, { title: fullTitle(p), description: `${description}. Color grading da ${ctx.site.nome}, em Lisboa.`, path: `/trabalho/${p.slug}/`, image: cover?.src, body, bodyClass: "project", current: "trabalho" });
}

export function renderNotFound(ctx) {
  return layout(ctx, {
    title: "Página não encontrada",
    path: "/404.html",
    body: `<div class="wrap page notfound"><header class="page-head"><h1 class="display">Página não encontrada</h1><p class="lede">O endereço mudou ou foi escrito com um erro.</p></header><p class="onward"><a href="/trabalho/">Ver todo o trabalho ${ARROW_RIGHT}</a></p></div>`,
  });
}
