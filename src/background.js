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
                sendResponse({ success: true, downloadId: downloadId });
            }
        });

        // Return true to indicate we wish to send a response asynchronously
        return true;
    }
});
