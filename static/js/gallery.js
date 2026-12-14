async function loadGallery() {
  const grid = document.getElementById("grid");

  try {
    const res = await fetch("/api/comics");
    const comics = await res.json();

    if (!comics.length) {
      grid.innerHTML = "<p>Nenhum quadrinho encontrado na pasta.</p>";
      return;
    }

    grid.innerHTML = "";

    comics.forEach(c => {
      const card = document.createElement("a");
      card.className = "card";
      card.href = `/viewer?file=${encodeURIComponent(c.filename)}`;

      const coverDiv = document.createElement("div");
      coverDiv.className = "cover";

      if (c.cover) {
        const img = document.createElement("img");
        img.src = c.cover;
        img.alt = c.name;
        coverDiv.appendChild(img);
      } else {
        const noCover = document.createElement("div");
        noCover.className = "no-cover";
        noCover.textContent = c.type.toUpperCase();
        coverDiv.appendChild(noCover);
      }

      const title = document.createElement("div");
      title.className = "title";
      title.textContent = c.name;

      card.appendChild(coverDiv);
      card.appendChild(title);
      grid.appendChild(card);
    });
  } catch (err) {
    console.error(err);
    grid.innerHTML = "<p>Erro ao carregar a biblioteca.</p>";
  }
}

loadGallery();