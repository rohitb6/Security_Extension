// Background script for Qlyzer Tools

// Listen for messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'updateContentScripts') {
        updateContentScripts(message.settings);
    } else if (message.action === 'checkBlockedSite') {
        checkBlockedSite(message.url, sendResponse);
        return true; // Required for async sendResponse
    }
    return true;
});

// Update content scripts when settings change
async function updateContentScripts(settings) {
    // Get all tabs and update them with new settings
    const tabs = await chrome.tabs.query({});
    tabs.forEach(tab => {
        try {
            if (tab.url && tab.id) {
                chrome.tabs.sendMessage(tab.id, {
                    action: 'updateSettings',
                    settings: settings
                });
            }
        } catch (error) {
            console.error('Error updating tab:', error);
        }
    });
}

// Check if a site should be blocked
async function checkBlockedSite(url, sendResponse) {
    const result = await chrome.storage.sync.get(['blockedSites', 'childLockEnabled']);
    const blockedSites = result.blockedSites || [];
    const childLockEnabled = result.childLockEnabled || false;
    
    // Check if URL matches any blocked site
    const isBlocked = blockedSites.some(site => {
        try {
            const urlObj = new URL(url);
            return urlObj.hostname.includes(site) || 
                   urlObj.hostname === site || 
                   url.includes(site);
        } catch (e) {
            console.error('Error checking URL:', e);
            return false;
        }
    });
    
    // Check for adult content if child lock is enabled
    const isAdultContent = childLockEnabled && isAdultContentUrl(url);
    
    sendResponse({
        isBlocked: isBlocked || isAdultContent,
        reason: isBlocked ? 'blocked' : (isAdultContent ? 'adult' : '')
    });
}

// Simple adult content detection (in a real app, use a more sophisticated solution)
function isAdultContentUrl(url) {
    const adultKeywords = ['porn', 'adult', 'xxx', 'sex', 'nude', 'naked', 'nsfw'];
    return adultKeywords.some(keyword => url.toLowerCase().includes(keyword));
}

// Listen for tab updates to check for blocked sites
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (changeInfo.status === 'loading' && tab.url) {
        const result = await chrome.storage.sync.get(['blockedSites', 'childLockEnabled']);
        const blockedSites = result.blockedSites || [];
        const childLockEnabled = result.childLockEnabled || false;
        
        if (blockedSites.length > 0 || childLockEnabled) {
            const isBlocked = blockedSites.some(site => {
                try {
                    const urlObj = new URL(tab.url);
                    return urlObj.hostname.includes(site) || 
                           urlObj.hostname === site || 
                           tab.url.includes(site);
                } catch (e) {
                    return false;
                }
            });
            
            const isAdultContent = childLockEnabled && isAdultContentUrl(tab.url);
            
            if (isBlocked || isAdultContent) {
                // Redirect to a blocked page or show a notification
                chrome.tabs.update(tabId, {
                    url: chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(tab.url) + 
                         '&reason=' + (isBlocked ? 'blocked' : 'adult')
                });
            }
        }
    }
});

// Block ads if enabled
chrome.webRequest.onBeforeRequest.addListener(
    (details) => {
        // In a real implementation, you would check if ads blocker is enabled
        // and if the request is for an ad
        return { cancel: true };
    },
    { urls: ["<all_urls>"] },
    ["blocking"]
);
