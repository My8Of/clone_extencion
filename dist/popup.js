(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // src/popup.js
  var require_popup = __commonJS({
    "src/popup.js"(exports) {
      document.getElementById("downloadBtn").addEventListener("click", () => __async(null, null, function* () {
        const statusDiv = document.getElementById("status");
        const btn = document.getElementById("downloadBtn");
        statusDiv.textContent = "Starting scrape...";
        statusDiv.className = "";
        btn.disabled = true;
        try {
          const [tab] = yield chrome.tabs.query({ active: true, currentWindow: true });
          if (!tab) {
            throw new Error("No active tab found");
          }
          chrome.tabs.sendMessage(tab.id, { action: "START_SCRAPE" }, (response) => {
            if (chrome.runtime.lastError) {
              statusDiv.textContent = "Error: Could not connect to content script. Try reloading the page.";
              statusDiv.className = "error";
              btn.disabled = false;
              return;
            }
            if (response && response.status === "started") {
              statusDiv.textContent = "Scraping started. Please wait...";
            } else {
              statusDiv.textContent = "Unknown response from page.";
            }
          });
        } catch (err) {
          statusDiv.textContent = "Error: " + err.message;
          statusDiv.className = "error";
          btn.disabled = false;
        }
      }));
      chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === "SCRAPE_STATUS") {
          const statusDiv = document.getElementById("status");
          const btn = document.getElementById("downloadBtn");
          if (statusDiv) {
            statusDiv.textContent = request.message;
            if (request.type === "error") {
              statusDiv.className = "error";
              btn.disabled = false;
            } else if (request.type === "success") {
              statusDiv.className = "success";
              btn.disabled = false;
            }
          }
        }
      });
    }
  });
  require_popup();
})();
