import JSZip from 'jszip';

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "START_SCRAPE") {
        sendResponse({ status: "started" });
        scrapePage();
        return true;
    }
});

async function scrapePage() {
    reportStatus("Analyzing page...", "info");

    const zip = new JSZip();

    // Get the folder name from the URL path or domain
    // example: site.com/pagina -> pagina
    // fallback to hostname if path is '/'
    let folderName = "site_download";
    try {
        const url = new URL(window.location.href);
        const pathSegments = url.pathname.split('/').filter(p => p.length > 0);
        if (pathSegments.length > 0) {
            folderName = pathSegments[pathSegments.length - 1];
        } else {
            folderName = url.hostname.replace(/[^a-z0-9]/gi, '_');
        }
    } catch (e) {
        console.error("Error parsing URL for folder name", e);
    }

    const root = zip.folder(folderName);
    const cssFolder = root.folder("css");
    const jsFolder = root.folder("js");
    const imgFolder = root.folder("images");

    // Clone document to modify it without affecting the live page
    const textClone = document.documentElement.outerHTML;
    const parser = new DOMParser();
    const doc = parser.parseFromString(textClone, "text/html");

    const assetMap = new Map(); // Absolute URL -> Local Path in ZIP
    const assetsToFetch = [];

    // Helper to register asset
    function registerAsset(originalUrl, type) {
        if (!originalUrl) return null;

        try {
            const absUrl = new URL(originalUrl, window.location.href).href;

            if (assetMap.has(absUrl)) {
                return assetMap.get(absUrl);
            }

            const filename = absUrl.split('/').pop().split('?')[0] || `asset_${assetsToFetch.length}`;
            // clean filename
            const safeFilename = filename.replace(/[^a-z0-9\._-]/gi, '_');

            let localPath = "";
            let folder = null;

            if (type === 'css') {
                localPath = `css/${safeFilename}`;
                if (!localPath.endsWith('.css')) localPath += '.css';
                folder = cssFolder;
            } else if (type === 'js') {
                localPath = `js/${safeFilename}`;
                if (!localPath.endsWith('.js')) localPath += '.js';
                folder = jsFolder;
            } else if (type === 'img') {
                localPath = `images/${safeFilename}`;
                folder = imgFolder;
            }

            assetMap.set(absUrl, localPath);
            assetsToFetch.push({
                url: absUrl,
                folder: folder,
                filename: localPath.split('/').pop() // just the filename for the folder.file() call
            });

            return localPath;
        } catch (e) {
            console.warn("Invalid URL:", originalUrl);
            return null;
        }
    }

    // 1. Stylesheets
    const links = doc.querySelectorAll('link[rel="stylesheet"]');
    for (const link of links) {
        const newPath = registerAsset(link.getAttribute('href'), 'css');
        if (newPath) {
            link.setAttribute('href', newPath);
        }
    }

    // 2. Scripts
    const scripts = doc.querySelectorAll('script[src]');
    for (const script of scripts) {
        const newPath = registerAsset(script.getAttribute('src'), 'js');
        if (newPath) {
            script.setAttribute('src', newPath);
        }
    }

    // 3. Images and Icons
    const images = doc.querySelectorAll('img, link[rel*="icon"]');
    for (const img of images) {
        const srcAttr = img.tagName.toLowerCase() === 'link' ? 'href' : 'src';
        const newPath = registerAsset(img.getAttribute(srcAttr), 'img');
        if (newPath) {
            img.setAttribute(srcAttr, newPath);
        }
    }

    // Also check standard anchor tags for downloads? Requirement says "html,css,js... baixa todas as imagens e icones". 
    // Probably stick to resource that render the page first.

    reportStatus(`Found ${assetsToFetch.length} assets. Downloading...`, "info");

    // Fetch all assets
    await Promise.all(assetsToFetch.map(async (asset) => {
        try {
            const response = await fetch(asset.url);
            if (response.ok) {
                const blob = await response.blob();
                asset.folder.file(asset.filename, blob);
            } else {
                console.warn("Failed to fetch:", asset.url, response.status);
                // We could write a placeholder or error comment?
            }
        } catch (err) {
            console.warn("Error fetching:", asset.url, err);
        }
    }));

    // Add the modified HTML
    root.file("index.html", doc.documentElement.outerHTML);

    reportStatus("Compressing...", "info");

    try {
        const content = await zip.generateAsync({ type: "blob" });

        const zipUrl = URL.createObjectURL(content);

        chrome.runtime.sendMessage({
            action: "DOWNLOAD_ZIP",
            url: zipUrl,
            filename: `${folderName}.zip`
        }, (response) => {
            if (response && response.success) {
                reportStatus("Download started!", "success");
            } else {
                reportStatus("Download failed: " + (response ? response.error : "Unknown error"), "error");
            }
        });
    } catch (err) {
        reportStatus("Error creating zip: " + err.message, "error");
    }
}

function reportStatus(msg, type) {
    chrome.runtime.sendMessage({
        action: "SCRAPE_STATUS",
        message: msg,
        type: type
    }).catch(() => {
        // Popups might be closed, ignore
    });
    console.log(`[Scraper] ${msg}`);
}
