// Celular e tablet, até 1100 px (Plano 35, 28/11/26). Acima disso nada aqui roda: cada parte
// confere a largura antes de agir, e os elementos novos do HTML nascem com "hidden".
(function () {
  'use strict';
  var compacto = matchMedia('(max-width: 1100px)');
  var celular = matchMedia('(max-width: 560px)');

  // ---------- Menu: só no topo da página, com o botão de 3 barras ----------
  var cabecalho = document.querySelector('.site-header');
  var botao = document.querySelector('.nav-toggle');
  var folha = document.getElementById('nav-folha');
  var veu = document.querySelector('.nav-veu');
  var aberto = false;
  function abrir() {
    if (!compacto.matches || aberto) return;
    aberto = true;
    folha.hidden = false; veu.hidden = false;
    botao.setAttribute('aria-expanded', 'true');
    botao.setAttribute('aria-label', 'Fechar menu');
    var primeiro = folha.querySelector('a');
    if (primeiro) primeiro.focus({ preventScroll: true });
  }
  function fechar(devolverFoco) {
    if (!aberto) return;
    aberto = false;
    folha.hidden = true; veu.hidden = true;
    botao.setAttribute('aria-expanded', 'false');
    botao.setAttribute('aria-label', 'Abrir menu');
    if (devolverFoco) botao.focus({ preventScroll: true });
  }
  if (cabecalho && botao && folha && veu) {
    botao.addEventListener('click', function () { if (aberto) fechar(true); else abrir(); });
    veu.addEventListener('click', function () { fechar(true); });
    document.addEventListener('keydown', function (evento) { if (evento.key === 'Escape') fechar(true); });
    folha.querySelectorAll('nav a').forEach(function (link) {
      link.addEventListener('click', function (evento) {
        fechar(false);
        // O link "App" é tratado pela cena (data-focus-phone), que leva ao primeiro cartão.
        if (link.hasAttribute('data-focus-phone')) return;
        var secao = document.getElementById(link.hash.slice(1));
        if (!secao) return;
        evento.preventDefault();
        secao.scrollIntoView({ behavior: 'instant', block: 'start' });
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        document.dispatchEvent(new Event('parcelo:navigation-jump'));
      });
    });
    folha.querySelector('.store-pill')?.addEventListener('click', function () { fechar(false); });
    var pedidoMenu = 0;
    function atualizaMenu() {
      pedidoMenu = 0;
      var longeDoTopo = compacto.matches && scrollY > 8;
      if (longeDoTopo && aberto) fechar(false);
      cabecalho.classList.toggle('is-recolhido', longeDoTopo);
    }
    addEventListener('scroll', function () { if (!pedidoMenu) pedidoMenu = requestAnimationFrame(atualizaMenu); }, { passive: true });
    compacto.addEventListener('change', function () { if (!compacto.matches) fechar(false); atualizaMenu(); });
    atualizaMenu();
  }

  // ---------- Trava: quando a rolagem para nos capítulos, encaixa no cartão mais perto ----------
  // Os 8 cartões dividem igualmente o trecho entre o celular parar (giro de 2 telas x .82,
  // as mesmas contas de app.js) e o fim do palco.
  var trilha = document.querySelector('.scene-track');
  var palco = document.querySelector('.stage');
  var tocando = false, timer = 0, encaixando = false;
  function destino() {
    var caixa = trilha.getBoundingClientRect(), altura = palco.clientHeight, rolado = -caixa.top;
    var inicio = altura * 2 * .82, percurso = caixa.height - altura - inicio;
    if (percurso <= 0) return null;
    var passo = percurso / 8;
    if (rolado < inicio - passo * .5 || rolado > inicio + percurso - passo * .25) return null;
    var cartao = Math.max(0, Math.min(7, Math.round((rolado - inicio - passo / 2) / passo)));
    return scrollY + (inicio + (cartao + .5) * passo - rolado);
  }
  function encaixa() {
    timer = 0;
    if (!compacto.matches || tocando) return;
    if (encaixando) { encaixando = false; return; }
    var y = destino();
    if (y === null || Math.abs(y - scrollY) < 3) return;
    encaixando = true;
    scrollTo({ top: y, behavior: 'smooth' });
  }
  if (trilha && palco) {
    addEventListener('touchstart', function () { tocando = true; encaixando = false; clearTimeout(timer); }, { passive: true });
    function soltou() { tocando = false; clearTimeout(timer); timer = setTimeout(encaixa, 220); }
    addEventListener('touchend', soltou, { passive: true });
    addEventListener('touchcancel', soltou, { passive: true });
    addEventListener('scroll', function () {
      if (!compacto.matches) return;
      clearTimeout(timer);
      if (!tocando) timer = setTimeout(encaixa, 220);
    }, { passive: true });
  }

  // ---------- Planos: seletor Grátis / Pro até 560 px ----------
  var seletor = document.querySelector('.pricing-switch');
  var grade = document.querySelector('.pricing-grid');
  if (seletor && grade) {
    var botoes = seletor.querySelectorAll('button');
    function escolhe(plano) {
      botoes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.plano === plano)); });
      grade.dataset.plano = plano;
    }
    botoes.forEach(function (b) { b.addEventListener('click', function () { escolhe(b.dataset.plano); }); });
    function ajustaPlanos() {
      if (celular.matches) { seletor.dataset.pronto = ''; if (!grade.dataset.plano) escolhe('gratis'); }
      else { delete seletor.dataset.pronto; delete grade.dataset.plano; }
    }
    celular.addEventListener('change', ajustaPlanos);
    ajustaPlanos();
  }
})();
