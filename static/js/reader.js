const ReaderCore = (() => {
  const objectUrls = [];

  function cleanupUrls() {
    objectUrls.forEach(URL.revokeObjectURL);
    objectUrls.length = 0;
  }

  async function loadCBZ(blob) {
    cleanupUrls();
    const zip = await JSZip.loadAsync(blob);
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

    const pages = [];
    for (const { entry } of imageFiles) {
      const blobImg = await entry.async('blob');
      const url = URL.createObjectURL(blobImg);
      objectUrls.push(url);
      const img = document.createElement('img');
      img.src = url;
      pages.push(img);
    }
    return pages;
  }

  async function loadPDF(blob) {
    cleanupUrls();
    const arrayBuffer = await blob.arrayBuffer();
    const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
    const pages = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 1.5 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({
        canvasContext: canvas.getContext('2d'),
        viewport,
      }).promise;
      pages.push(canvas);
    }
    return pages;
  }

  async function loadFile(blob, name) {
    const lower = name.toLowerCase();
    if (lower.endsWith('.cbz')) return loadCBZ(blob);
    if (lower.endsWith('.pdf')) return loadPDF(blob);
    throw new Error('Formato não suportado: ' + name);
  }

  return { loadFile, cleanupUrls };
})();s