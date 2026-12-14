// ---- Botões de painel ----
const buttons = document.querySelectorAll(".bola");

buttons.forEach(btn => {
  btn.addEventListener("click", () => {
    const content = btn.nextElementSibling;
    document.querySelectorAll(".painel").forEach(c => {
      if (c !== content) c.classList.remove("active");
    });
    content.classList.toggle("active");
  });
});

// ---- Leitor de quadrinhos ----
const state = {
  pages: [],      // elementos <img> ou <canvas>
  current: 0,
};

const viewer     = document.getElementById('viewer');
const pageInfo   = document.getElementById('pageInfo');
const prevBtn    = document.getElementById('prevBtn');
const nextBtn    = document.getElementById('nextBtn');

function updateUI() {
  viewer.innerHTML = '';
  const page = state.pages[state.current];
  if (page) viewer.appendChild(page);

  pageInfo.textContent = `${state.current + 1} / ${state.pages.length}`;
  prevBtn.disabled = state.current === 0;
  nextBtn.disabled = state.current === state.pages.length - 1;
}

function goTo(index) {
  if (index < 0 || index >= state.pages.length) return;
  state.current = index;
  updateUI();
}

function nextPage() { goTo(state.current + 1); }
function prevPage() { goTo(state.current - 1); }

prevBtn.addEventListener('click', prevPage);
nextBtn.addEventListener('click', nextPage);

// Navegação por teclado
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight' || e.key === 'PageDown') nextPage();
  if (e.key === 'ArrowLeft'  || e.key === 'PageUp')   prevPage();
});

// Suporte a swipe em touch (mobile)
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


const objectUrls = [];

async function renderCBZ(file) {
  // limpa URLs antigas
  objectUrls.forEach(URL.revokeObjectURL);
  objectUrls.length = 0;
  state.pages = [];
  state.current = 0;

  const zip = await JSZip.loadAsync(file);
  const imageFiles = [];

  zip.forEach((path, entry) => {
    if (/\.(jpg|jpeg|png|webp|gif)$/i.test(path)) {
      imageFiles.push({ path, entry });
    }
  });

  imageFiles.sort((a, b) => {
    const na = a.path.split('/').pop();
    const nb = b.path.split('/').pop();
    return na.localeCompare(nb, undefined, { numeric: true });
  });

  for (const { entry } of imageFiles) {
    const blob = await entry.async('blob');
    const url = URL.createObjectURL(blob);
    objectUrls.push(url);
    const img = document.createElement('img');
    img.src = url;
    state.pages.push(img);
  }

  updateUI();
}

async function renderPDF(file) {
  objectUrls.forEach(URL.revokeObjectURL);
  objectUrls.length = 0;
  state.pages = [];
  state.current = 0;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.5 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    state.pages.push(canvas);
  }

  updateUI();
}

document.getElementById('fileInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const name = file.name.toLowerCase();

  try {
    if (name.endsWith('.cbz')) await renderCBZ(file);
    else if (name.endsWith('.pdf')) await renderPDF(file);
    else alert('Formato não suportado.');
  } catch (err) {
    console.error(err);
    alert('Erro ao abrir o arquivo: ' + err.message);
  }
});