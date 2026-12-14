function openStart() {
    if (DUEL) { DUEL = false; setStage(cur); paintBg(); } $('opp').hidden = true; $('vsbar').hidden = true; if (NET) { NET = null; RDY = false; vsRdyUi(); send({ k: 'st', mode: MODE, ready: false }); } fit(); clearTimeout(hideT); reset(); const st = $('start'); st.hidden = false; st.classList.remove('bye'); st.scrollTop = 0;
    document.querySelector('.app').inert = true; buildTeam(); runDemo(); $('play').focus({ preventScroll: true });
}
buildShop(); buildTeam(); updSP(); ui();
$('play').onclick = () => {
    reset(); const st = $('start'); st.classList.add('bye'); document.querySelector('.app').inert = false; $('go').focus({ preventScroll: true });
    hideT = setTimeout(() => { st.hidden = true }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 520);
};
$('play').focus({ preventScroll: true });
