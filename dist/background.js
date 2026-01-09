(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // src/background.js
  var require_background = __commonJS({
    "src/background.js"() {
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === "DOWNLOAD_ZIP") {
          chrome.downloads.download({
            url: request.url,
            filename: request.filename,
            saveAs: true
          }, (downloadId) => {
            if (chrome.runtime.lastError) {
              console.error("Download failed:", chrome.runtime.lastError);
              sendResponse({ success: false, error: chrome.runtime.lastError.message });
            } else {
              console.log("Download started with ID:", downloadId);
              sendResponse({ success: true, downloadId });
            }
          });
          return true;
        }
      });
    }
  });
  require_background();
})();
