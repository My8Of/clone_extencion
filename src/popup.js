document.getElementById('downloadBtn').addEventListener('click', async () => {
    const statusDiv = document.getElementById('status');
    const btn = document.getElementById('downloadBtn');

    statusDiv.textContent = "Starting scrape...";
    statusDiv.className = "";
    btn.disabled = true;

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        if (!tab) {
            throw new Error("No active tab found");
        }

        // Send message to content script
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
});

// Listen for status updates from content script content script might send runtime messages back?
// Actually simpler to just let content script handle the download and maybe we can listen for completion?
// For now, let's keep it simple. If the content script takes long, the popup might close. 
// That's fine, the background script handles the download.
// We can add a listener for any progress messages if we want, but "Scraping started" is good enough for v1.

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "SCRAPE_STATUS") {
        const statusDiv = document.getElementById('status');
        const btn = document.getElementById('downloadBtn');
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
