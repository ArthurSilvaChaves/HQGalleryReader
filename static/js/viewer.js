const state = { pages: [], current: 0 };

const viewer   = document.getElementById('viewer');
const pageInfo = document.getElementById('pageInfo');
const prevBtn  = document.getElementById('prevBtn');
const nextBtn  = document.getElementById('nextBtn');

function updateUI() {
  viewer.innerHTML = '';
  const page = state.pages[state.current];
  if (page) viewer.appendChild(page);

  viewer.scrollLeft = 0;
  viewer.scrollTop = 0;

  pageInfo.textContent = state.pages.length
    ? `${state.current + 1} / ${state.pages.length}`
    : '0 / 0';

  prevBtn.disabled = state.current === 0;
  nextBtn.disabled = state.pages.length === 0 ||
                     state.current === state.pages.length - 1;
}

function goTo(i) {
  if (i < 0 || i >= state.pages.length) return;
  state.current = i;
  updateUI();
}
function nextPage() { goTo(state.current + 1); }
function prevPage() { goTo(state.current - 1); }

prevBtn.addEventListener('click', prevPage);
nextBtn.addEventListener('click', nextPage);

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); nextPage(); }
  if (e.key === 'ArrowLeft'  || e.key === 'PageUp')   { e.preventDefault(); prevPage(); }
});

let touchStartX = 0;
viewer.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
});
viewer.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 50) {
    if (dx < 0) nextPage();
    else prevPage();
  }
});

(async function init() {
  const params   = new URLSearchParams(location.search);
  const filename = params.get('file');

  const titleEl = document.getElementById('title');

  if (!filename) {
    titleEl.textContent = 'Nenhum arquivo selecionado';
    viewer.innerHTML = '<p><a href="/">← Voltar à biblioteca</a></p>';
    return;
  }

  titleEl.textContent = filename;

  try {
    const res = await fetch('/api/comic/' + encodeURIComponent(filename));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const blob = await res.blob();

    state.pages = await ReaderCore.loadFile(blob, filename);
    state.current = 0;
    updateUI();
  } catch (err) {
    console.error(err);
    viewer.innerHTML =
      `<p>Erro ao carregar: ${err.message}. <a href="/">Voltar</a></p>`;
  }
})();