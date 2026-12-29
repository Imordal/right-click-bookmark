function buildMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.bookmarks.getTree((tree) => {
      const roots = tree[0].children || [];
      roots.forEach((root) => {
        if (root.children && root.children.length > 0) {
          createNode(root, null);
        }
      });
    });
  });
}

function createNode(node, parentId) {
  const item = {
    id: "bm_" + node.id,
    title: node.title || "Untitled",
    contexts: ["all"]
  };
  if (parentId) item.parentId = parentId;
  chrome.contextMenus.create(item);

  if (node.children) {
    node.children.forEach((child) => createNode(child, item.id));
  }
}

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId.startsWith("bm_")) {
    const bmId = info.menuItemId.replace("bm_", "");
    chrome.bookmarks.get(bmId, (results) => {
      if (results && results[0] && results[0].url) {
        chrome.tabs.create({ url: results[0].url });
      }
    });
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "GET_BOOKMARKS") {
    chrome.bookmarks.getTree((tree) => {
      sendResponse(tree[0].children || []);
    });
    return true;
  }
  if (msg.type === "OPEN_URL") {
    if (msg.newTab) {
      chrome.tabs.create({ url: msg.url, active: !msg.background });
    } else if (sender.tab && sender.tab.id) {
      chrome.tabs.update(sender.tab.id, { url: msg.url });
    }
  }
});

chrome.runtime.onInstalled.addListener(buildMenu);
chrome.runtime.onStartup.addListener(buildMenu);
chrome.bookmarks.onCreated.addListener(buildMenu);
chrome.bookmarks.onRemoved.addListener(buildMenu);
chrome.bookmarks.onChanged.addListener(buildMenu);
chrome.bookmarks.onMoved.addListener(buildMenu);
