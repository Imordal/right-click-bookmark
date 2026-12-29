let menuHost = null;

function closeMenu() {
  if (menuHost) {
    menuHost.remove();
    menuHost = null;
  }
}

function loadFavicon(img, pageUrl) {
  chrome.runtime.sendMessage({ type: "GET_FAVICON", url: pageUrl }, (dataUrl) => {
    if (dataUrl && dataUrl.startsWith("data:image")) {
      img.src = dataUrl;
    } else {
      img.replaceWith(createFallbackIcon());
    }
  });
}

function createFallbackIcon() {
  const span = document.createElement("span");
  span.className = "bm-fallback";
  span.textContent = "🌐";
  return span;
}

function createList(nodes, shadow) {
  const ul = document.createElement("ul");
  ul.className = "bm-list";

  nodes.forEach((node) => {
    if (!node.url && (!node.children || node.children.length === 0)) return;

    const li = document.createElement("li");
    li.className = "bm-item";

    const row = document.createElement("div");
    row.className = "bm-row";

    if (node.url) {
      const img = document.createElement("img");
      img.className = "bm-icon";
      img.onerror = () => img.replaceWith(createFallbackIcon());
      loadFavicon(img, node.url);
      row.appendChild(img);

      const label = document.createElement("span");
      label.className = "bm-label";
      label.textContent = node.title || node.url;
      row.appendChild(label);

      row.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      row.addEventListener("mousedown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.button === 2 || e.ctrlKey || e.metaKey) {
          chrome.runtime.sendMessage({ type: "OPEN_URL", url: node.url, newTab: true, background: false });
        } else if (e.button === 0) {
          chrome.runtime.sendMessage({ type: "OPEN_URL", url: node.url, newTab: false });
        }
        closeMenu();
      });
    } else {
      const folderIcon = document.createElement("span");
      folderIcon.className = "bm-folder";
      folderIcon.textContent = "📁";
      row.appendChild(folderIcon);

      const label = document.createElement("span");
      label.className = "bm-label";
      label.textContent = node.title || "Folder";
      row.appendChild(label);

      const arrow = document.createElement("span");
      arrow.className = "bm-arrow";
      arrow.textContent = "▸";
      row.appendChild(arrow);

      const sub = createList(node.children, shadow);
      sub.classList.add("bm-sub");
      li.appendChild(sub);

      li.addEventListener("mouseenter", () => {
        const rect = li.getBoundingClientRect();
        sub.style.display = "block";
        sub.style.left = rect.right + 280 > window.innerWidth ? "-280px" : "100%";
        sub.style.top = rect.top + sub.offsetHeight > window.innerHeight ? "auto" : "-6px";
        sub.style.bottom = rect.top + sub.offsetHeight > window.innerHeight ? "0" : "auto";
      });

      li.addEventListener("mouseleave", () => {
        sub.style.display = "none";
      });
    }

    li.prepend(row);
    ul.appendChild(li);
  });

  return ul;
}

function showMenu(x, y) {
  closeMenu();
  chrome.runtime.sendMessage({ type: "GET_BOOKMARKS" }, (roots) => {
    if (!roots || !roots.length) return;

    menuHost = document.createElement("div");
    menuHost.style.position = "fixed";
    menuHost.style.zIndex = "2147483647";
    menuHost.style.left = x + "px";
    menuHost.style.top = y + "px";

    const shadow = menuHost.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = `
      .bm-list {
        list-style: none; margin: 0; padding: 6px;
        background: #202124; color: #e8eaed;
        border: 1px solid #3c4043; border-radius: 10px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.5);
        font: 15px/1.45 system-ui, -apple-system, sans-serif;
        min-width: 260px; max-width: 340px;
      }
      .bm-sub { display: none; position: absolute; z-index: 2; }
      .bm-item { position: relative; }
      .bm-row {
        display: flex; align-items: center; gap: 10px;
        padding: 8px 12px; border-radius: 6px; cursor: pointer;
        user-select: none;
      }
      .bm-row:hover { background: #35363a; }
      .bm-icon { width: 20px; height: 20px; flex-shrink: 0; border-radius: 3px; }
      .bm-fallback, .bm-folder { font-size: 17px; flex-shrink: 0; width: 20px; text-align: center; }
      .bm-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1; }
      .bm-arrow { color: #9aa0a6; font-size: 13px; }
    `;

    const rootList = createList(roots, shadow);
    shadow.append(style, rootList);
    document.body.appendChild(menuHost);

    const rect = rootList.getBoundingClientRect();
    if (x + rect.width > window.innerWidth) menuHost.style.left = Math.max(8, window.innerWidth - rect.width - 8) + "px";
    if (y + rect.height > window.innerHeight) menuHost.style.top = Math.max(8, window.innerHeight - rect.height - 8) + "px";
  });
}

document.addEventListener("contextmenu", (e) => {
  if (menuHost && menuHost.contains(e.target)) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  if (e.altKey) {
    e.preventDefault();
    e.stopPropagation();
    showMenu(e.clientX, e.clientY);
  } else {
    closeMenu();
  }
}, true);

document.addEventListener("mousedown", (e) => {
  if (menuHost && !menuHost.contains(e.target)) closeMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});
