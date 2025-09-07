// Background script for Qlyzer Security Tools

// Initialize default settings if they don't exist
chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.local.get([
        'adBlockerEnabled', 'youtubeAdBlockerEnabled', 'childLockEnabled',
        'blockedSites', 'scamAlertEnabled', 'pageLockEnabled',
        'blockAdultSites', 'safeSearch', 'adsBlocked', 'youtubeAdsBlocked', 'scamsDetected'
    ], function(data) {
        const defaults = {
            adBlockerEnabled: false,
            youtubeAdBlockerEnabled: false,
            childLockEnabled: false,
            blockedSites: [],
            scamAlertEnabled: false,
            pageLockEnabled: false,
            blockAdultSites: true,
            safeSearch: true,
            adsBlocked: 0,
            youtubeAdsBlocked: 0,
            scamsDetected: 0
        };

        const settings = {};
        for (const [key, value] of Object.entries(defaults)) {
            if (data[key] === undefined) {
                settings[key] = value;
            }
        }

        if (Object.keys(settings).length > 0) {
            chrome.storage.local.set(settings);
        }
    });
});

// Listen for messages from popup and content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'updateAdBlocker') {
        updateAdBlocker(request.enabled);
    } else if (request.action === 'updateYoutubeAdBlocker') {
        updateYoutubeAdBlocker(request.enabled);
    } else if (request.action === 'updateBlockedSites') {
        updateBlockedSites(request.sites);
    } else if (request.action === 'updateScamAlert') {
        updateScamAlert(request.enabled);
    } else if (request.action === 'updateChildLock') {
        updateChildLock(request.enabled);
        chrome.storage.local.set({ childLockEnabled: request.enabled });
    } else if (request.action === 'updatePageLock') {
        if (request.enabled) {
            startPageLockTimer();
        } else {
            clearPageLockTimer();
        }
        chrome.storage.local.set({ pageLockEnabled: request.enabled });
    }
    
    // Always respond to keep the message channel open for async responses
    return true;
});

// Ad Blocker Implementation
function updateAdBlocker(enabled) {
    if (enabled) {
        // Add listener for web requests to block ads
        chrome.webRequest.onBeforeRequest.addListener(
            blockAds,
            { urls: ["<all_urls>"] },
            ["blocking"]
        );
    } else {
        // Remove the listener when disabled
        chrome.webRequest.onBeforeRequest.removeListener(blockAds);
    }
}

// YouTube Ad Blocker Implementation
function updateYoutubeAdBlocker(enabled) {
    if (enabled) {
        // Add listener specifically for YouTube ads
        chrome.webRequest.onBeforeRequest.addListener(
            blockYoutubeAds,
            { urls: ["*://*.youtube.com/*", "*://*.youtube-nocookie.com/*"] },
            ["blocking"]
        );
    } else {
        // Remove the YouTube ad blocker
        chrome.webRequest.onBeforeRequest.removeListener(blockYoutubeAds);
    }
}

// Block ads based on known ad servers and patterns
function blockAds(details) {
    const url = details.url.toLowerCase();
    
    // Common ad server patterns (simplified for example)
    const adPatterns = [
        /doubleclick\.net/i,
        /googlesyndication\.com/i,
        /adservice\.google\./i,
        /pagead\d?\./i,
        /ads\d*\./i,
        /adserver\./i,
        /advertising\.com/i,
        /adnxs\.com/i,
        /openx\.net/i,
        /adform\.net/i
    ];

    // Check if URL matches any ad pattern
    const isAd = adPatterns.some(pattern => pattern.test(url));
    
    if (isAd) {
        // Increment blocked ads counter
        chrome.storage.local.get(['adsBlocked'], function(data) {
            const count = (data.adsBlocked || 0) + 1;
            chrome.storage.local.set({ adsBlocked: count });
            
            // Notify popup to update stats
            chrome.runtime.sendMessage({
                action: 'updateStats',
                type: 'adBlock'
            });
        });
        
        return { cancel: true };
    }
    
    return { cancel: false };
}

// Block YouTube specific ads
function blockYoutubeAds(details) {
    const url = details.url.toLowerCase();
    const hostname = new URL(url).hostname;
    
    // Skip if not a YouTube domain
    if (!hostname.includes('youtube.com') && !hostname.includes('youtube-nocookie.com') && 
        !hostname.includes('youtu.be') && !hostname.includes('googlevideo.com')) {
        return { cancel: false };
    }
    
    // YouTube ad patterns - more comprehensive list
    const youtubeAdPatterns = [
        // General ad patterns
        /(^|\/)(ad|adx|ads?|_ad|adse?rv(er|ice)?s?|sponsor|promo|banner|doubleclick|adverti(s|z)ing?|telemetry|beacon|track(er|ing)?|analytics?|metric|measurement|pixel|tag|trc)/i,
        
        // YouTube specific patterns
        /youtube\.com\/(api\/stats\/ads?|ptracking|pagead|get_midroll|ad_|ads?\/|log_event|log_interaction|log_visibility)/i,
        
        // Video ad patterns
        /(googlevideo\.com\/videoplayback.*(mime=.*(mp4|webm).*&(ctier|id)=[AL]_)|youtube\.com\/ptracking|youtube\.com\/api\/stats\/qoe|youtube\.com\/api\/stats\/watchtime|youtube\.com\/yts\/jsbin|youtube\.com\/yts\/swfbin|youtube\.com\/yts\/cssbin|youtube\.com\/yts\/imgbin|youtube\.com\/yts\/swf|youtube\.com\/yts\/js|youtube\.com\/yts\/css|youtube\.com\/yts\/img|youtube\.com\/yts\/v|youtube\.com\/yts\/s|youtube\.com\/yts\/videos|youtube\.com\/yts\/video|youtube\.com\/yts\/embed|youtube\.com\/yts\/watch|youtube\.com\/yts\/playlist|youtube\.com\/yts\/results|youtube\.com\/yts\/channel|youtube\.com\/yts\/user|youtube\.com\/yts\/feed|youtube\.com\/yts\/subscriptions|youtube\.com\/yts\/playlists|youtube\.com\/yts\/history|youtube\.com\/yts\/likes|youtube\.com\/yts\/dislikes|youtube\.com\/yts\/favorites|youtube\.com\/yts\/watch_later|youtube\.com\/yts\/subscription_center|youtube\.com\/yts\/browse|youtube\.com\/yts\/trending|youtube\.com\/yts\/music|youtube\.com\/yts\/gaming|youtube\.com\/yts\/news|youtube\.com\/yts\/live|youtube\.com\/yts\/sports|youtube\.com\/yts\/learning|youtube\.com\/yts\/fashion|youtube\.com\/yts\/beauty|youtube\.com\/yts\/autos|youtube\.com\/yts\/movies|youtube\.com\/yts\/tv|youtube\.com\/yts\/360|youtube\.com\/yts\/vr)/i,
        
        // Ad serving domains
        /(ads\.youtube\.com|doubleclick\.net|googlesyndication\.com|2mdn\.net|youtube\.com\/api\/stats\/ads|youtube\.com\/ptracking|youtube\.com\/pagead|youtube\.com\/get_midroll|youtube\.com\/ad_|youtube\.com\/ads?\/)/i,
        
        // Pre-roll and mid-roll ads
        /(googlevideo\.com\/videoplayback.*(mime=.*(mp4|webm).*&(ctier|id)=[AL]_)|youtube\.com\/api\/stats\/qoe|youtube\.com\/api\/stats\/watchtime|youtube\.com\/yts\/jsbin|youtube\.com\/yts\/swfbin|youtube\.com\/yts\/cssbin|youtube\.com\/yts\/imgbin|youtube\.com\/yts\/swf|youtube\.com\/yts\/js|youtube\.com\/yts\/css|youtube\.com\/yts\/img|youtube\.com\/yts\/v|youtube\.com\/yts\/s|youtube\.com\/yts\/videos|youtube\.com\/yts\/video|youtube\.com\/yts\/embed|youtube\.com\/yts\/watch|youtube\.com\/yts\/playlist|youtube\.com\/yts\/results|youtube\.com\/yts\/channel|youtube\.com\/yts\/user|youtube\.com\/yts\/feed|youtube\.com\/yts\/subscriptions|youtube\.com\/yts\/playlists|youtube\.com\/yts\/history|youtube\.com\/yts\/likes|youtube\.com\/yts\/dislikes|youtube\.com\/yts\/favorites|youtube\.com\/yts\/watch_later|youtube\.com\/yts\/subscription_center|youtube\.com\/yts\/browse|youtube\.com\/yts\/trending|youtube\.com\/yts\/music|youtube\.com\/yts\/gaming|youtube\.com\/yts\/news|youtube\.com\/yts\/live|youtube\.com\/yts\/sports|youtube\.com\/yts\/learning|youtube\.com\/yts\/fashion|youtube\.com\/yts\/beauty|youtube\.com\/yts\/autos|youtube\.com\/yts\/movies|youtube\.com\/yts\/tv|youtube\.com\/yts\/360|youtube\.com\/yts\/vr)/i,
        
        // Ad tracking and analytics
        /(youtube\.com\/(api\/stats\/ads|ptracking|pagead|get_midroll|ad_|ads?\/|log_event|log_interaction|log_visibility|s\/player\/[^\/]+\/player.*\.(js|html)|youtube\.com\/yts\/jsbin|youtube\.com\/yts\/swfbin|youtube\.com\/yts\/cssbin|youtube\.com\/yts\/imgbin|youtube\.com\/yts\/swf|youtube\.com\/yts\/js|youtube\.com\/yts\/css|youtube\.com\/yts\/img|youtube\.com\/yts\/v|youtube\.com\/yts\/s|youtube\.com\/yts\/videos|youtube\.com\/yts\/video|youtube\.com\/yts\/embed|youtube\.com\/yts\/watch|youtube\.com\/yts\/playlist|youtube\.com\/yts\/results|youtube\.com\/yts\/channel|youtube\.com\/yts\/user|youtube\.com\/yts\/feed|youtube\.com\/yts\/subscriptions|youtube\.com\/yts\/playlists|youtube\.com\/yts\/history|youtube\.com\/yts\/likes|youtube\.com\/yts\/dislikes|youtube\.com\/yts\/favorites|youtube\.com\/yts\/watch_later|youtube\.com\/yts\/subscription_center|youtube\.com\/yts\/browse|youtube\.com\/yts\/trending|youtube\.com\/yts\/music|youtube\.com\/yts\/gaming|youtube\.com\/yts\/news|youtube\.com\/yts\/live|youtube\.com\/yts\/sports|youtube\.com\/yts\/learning|youtube\.com\/yts\/fashion|youtube\.com\/yts\/beauty|youtube\.com\/yts\/autos|youtube\.com\/yts\/movies|youtube\.com\/yts\/tv|youtube\.com\/yts\/360|youtube\.com\/yts\/vr))/i,
        
        // Additional ad serving domains and patterns
        /(s\.ytimg\.com\/yts\/jsbin|s\.ytimg\.com\/yts\/swfbin|s\.ytimg\.com\/yts\/cssbin|s\.ytimg\.com\/yts\/imgbin|s\.ytimg\.com\/yts\/swf|s\.ytimg\.com\/yts\/js|s\.ytimg\.com\/yts\/css|s\.ytimg\.com\/yts\/img|s\.ytimg\.com\/yts\/v|s\.ytimg\.com\/yts\/s|s\.ytimg\.com\/yts\/videos|s\.ytimg\.com\/yts\/video|s\.ytimg\.com\/yts\/embed|s\.ytimg\.com\/yts\/watch|s\.ytimg\.com\/yts\/playlist|s\.ytimg\.com\/yts\/results|s\.ytimg\.com\/yts\/channel|s\.ytimg\.com\/yts\/user|s\.ytimg\.com\/yts\/feed|s\.ytimg\.com\/yts\/subscriptions|s\.ytimg\.com\/yts\/playlists|s\.ytimg\.com\/yts\/history|s\.ytimg\.com\/yts\/likes|s\.ytimg\.com\/yts\/dislikes|s\.ytimg\.com\/yts\/favorites|s\.ytimg\.com\/yts\/watch_later|s\.ytimg\.com\/yts\/subscription_center|s\.ytimg\.com\/yts\/browse|s\.ytimg\.com\/yts\/trending|s\.ytimg\.com\/yts\/music|s\.ytimg\.com\/yts\/gaming|s\.ytimg\.com\/yts\/news|s\.ytimg\.com\/yts\/live|s\.ytimg\.com\/yts\/sports|s\.ytimg\.com\/yts\/learning|s\.ytimg\.com\/yts\/fashion|s\.ytimg\.com\/yts\/beauty|s\.ytimg\.com\/yts\/autos|s\.ytimg\.com\/yts\/movies|s\.ytimg\.com\/yts\/tv|s\.ytimg\.com\/yts\/360|s\.ytimg\.com\/yts\/vr)/i,
        
        // More specific ad patterns
        /(youtube\.com\/(api\/stats\/ads|ptracking|pagead|get_midroll|ad_|ads?\/|log_event|log_interaction|log_visibility|s\/player\/[^\/]+\/player.*\.(js|html)|youtube\.com\/yts\/jsbin|youtube\.com\/yts\/swfbin|youtube\.com\/yts\/cssbin|youtube\.com\/yts\/imgbin|youtube\.com\/yts\/swf|youtube\.com\/yts\/js|youtube\.com\/yts\/css|youtube\.com\/yts\/img|youtube\.com\/yts\/v|youtube\.com\/yts\/s|youtube\.com\/yts\/videos|youtube\.com\/yts\/video|youtube\.com\/yts\/embed|youtube\.com\/yts\/watch|youtube\.com\/yts\/playlist|youtube\.com\/yts\/results|youtube\.com\/yts\/channel|youtube\.com\/yts\/user|youtube\.com\/yts\/feed|youtube\.com\/yts\/subscriptions|youtube\.com\/yts\/playlists|youtube\.com\/yts\/history|youtube\.com\/yts\/likes|youtube\.com\/yts\/dislikes|youtube\.com\/yts\/favorites|youtube\.com\/yts\/watch_later|youtube\.com\/yts\/subscription_center|youtube\.com\/yts\/browse|youtube\.com\/yts\/trending|youtube\.com\/yts\/music|youtube\.com\/yts\/gaming|youtube\.com\/yts\/news|youtube\.com\/yts\/live|youtube\.com\/yts\/sports|youtube\.com\/yts\/learning|youtube\.com\/yts\/fashion|youtube\.com\/yts\/beauty|youtube\.com\/yts\/autos|youtube\.com\/yts\/movies|youtube\.com\/yts\/tv|youtube\.com\/yts\/360|youtube\.com\/yts\/vr))/i
    ];

    const isYoutubeAd = youtubeAdPatterns.some(pattern => pattern.test(url));
    
    if (isYoutubeAd) {
        // Increment blocked YouTube ads counter
        chrome.storage.local.get(['youtubeAdsBlocked'], function(data) {
            const count = (data.youtubeAdsBlocked || 0) + 1;
            chrome.storage.local.set({ youtubeAdsBlocked: count });
            
            // Notify popup to update stats
            chrome.runtime.sendMessage({
                action: 'updateStats',
                type: 'youtubeAdBlock'
            });
        });
        
        return { cancel: true };
    }
    
    return { cancel: false };
}

// Child Lock Implementation
function updateChildLock(enabled) {
    if (enabled) {
        // Add listener for web requests to block adult content
        chrome.webRequest.onBeforeRequest.addListener(
            blockAdultContent,
            { urls: ["<all_urls>"] },
            ["blocking"]
        );
        
        // Enable safe search for search engines
        enableSafeSearch();
        
        // Notify content script to enable child lock
        chrome.tabs.query({}, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { 
                    action: 'updateChildLock',
                    enabled: true
                });
            });
        });
    } else {
        // Remove listeners when disabled
        chrome.webRequest.onBeforeRequest.removeListener(blockAdultContent);
        
        // Notify content script to disable child lock
        chrome.tabs.query({}, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { 
                    action: 'updateChildLock',
                    enabled: false
                });
            });
        });
    }
}

// Block adult content
function blockAdultContent(details) {
    const url = details.url.toLowerCase();
    
    // List of adult content patterns to block (simplified for example)
    const adultPatterns = [
        /porn/,
        /adult/,
        /sex/,
        /xxx/,
        /nude/,
        /naked/,
        /fuck/,
        /pussy/,
        /dick/,
        /ass/,
        /tits/,
        /hentai/,
        /incest/,
        /rape/,
        /bdsm/,
        /fetish/
    ];
    
    // Check if URL matches any adult pattern
    const isAdultContent = adultPatterns.some(pattern => pattern.test(url));
    
    if (isAdultContent) {
        return { cancel: true };
    }
    
    return { cancel: false };
}

// Enable safe search for popular search engines
function enableSafeSearch() {
    // Google SafeSearch
    chrome.cookies.set({
        url: 'https://www.google.com',
        name: 'PREF',
        value: 'f2=8000000', // This enables SafeSearch on Google
        domain: '.google.com',
        path: '/',
        secure: true,
        httpOnly: false,
        sameSite: 'no_restriction',
        expirationDate: (new Date().getTime() / 1000) + (10 * 365 * 24 * 60 * 60) // 10 years
    });
    
    // Bing SafeSearch
    chrome.cookies.set({
        url: 'https://www.bing.com',
        name: 'SRCHHPGUSR',
        value: 'ADLT=OFF',
        domain: '.bing.com',
        path: '/',
        secure: true,
        httpOnly: false,
        sameSite: 'no_restriction',
        expirationDate: (new Date().getTime() / 1000) + (10 * 365 * 24 * 60 * 60)
    });
    
    // Yahoo SafeSearch
    chrome.cookies.set({
        url: 'https://search.yahoo.com',
        name: 'B',
        value: 'f2=8000000',
        domain: '.yahoo.com',
        path: '/',
        secure: true,
        httpOnly: false,
        sameSite: 'no_restriction',
        expirationDate: (new Date().getTime() / 1000) + (10 * 365 * 24 * 60 * 60)
    });
}

// Site Blocker Implementation
let blockedSitesList = [];

function updateBlockedSites(sites) {
    console.log('Updating blocked sites:', sites);
    blockedSitesList = Array.isArray(sites) ? sites : [];
    
    // Remove any existing listeners to avoid duplicates
    chrome.webRequest.onBeforeRequest.removeListener(handleBlockedSites);
    
    if (blockedSitesList.length > 0) {
        console.log('Adding webRequest listener for blocked sites');
        // Add listener for all URLs with highest priority
        chrome.webRequest.onBeforeRequest.addListener(
            handleBlockedSites,
            { urls: ["<all_urls>"] },
            ["blocking"]
        );
    } else {
        console.log('No sites to block, listener removed');
    }
    
    // Save the updated blocked sites list
    chrome.storage.local.set({ blockedSites: blockedSitesList });
}

function handleBlockedSites(details) {
    // Skip if no blocked sites
    if (blockedSitesList.length === 0 || details.type === 'main_frame') {
        return { cancel: false };
    }
    
    try {
        const url = new URL(details.url);
        const hostname = url.hostname;
        const urlStr = url.toString().toLowerCase();
        
        // Check if the current URL matches any blocked site
        const isBlocked = blockedSitesList.some(site => {
            try {
                // Normalize the site URL
                let siteUrl = site.toLowerCase().trim();
                
                // If it's a full URL, check if it matches the beginning of the current URL
                if (siteUrl.includes('/') || siteUrl.startsWith('http')) {
                    // Remove protocol for comparison
                    if (siteUrl.startsWith('http://')) siteUrl = siteUrl.substring(7);
                    else if (siteUrl.startsWith('https://')) siteUrl = siteUrl.substring(8);
                    
                    // Remove www. prefix for comparison
                    const cleanSiteUrl = siteUrl.replace(/^www\./i, '');
                    const cleanCurrentUrl = urlStr.replace(/^https?:\/\//, '').replace(/^www\./i, '');
                    
                    return cleanCurrentUrl.startsWith(cleanSiteUrl) || 
                           cleanCurrentUrl.includes('.' + cleanSiteUrl);
                } else {
                    // It's just a domain
                    const siteHost = siteUrl.replace(/^www\./i, '');
                    const currentHost = hostname.replace(/^www\./i, '');
                    
                    return currentHost === siteHost || 
                           currentHost.endsWith('.' + siteHost) ||
                           currentHost === `www.${siteHost}`;
                }
            } catch (e) {
                console.error('Error checking blocked site:', e);
                return false;
            }
        });
        
        if (isBlocked) {
            console.log('Blocking site:', url.toString());
            return { redirectUrl: chrome.runtime.getURL('blocked.html?url=' + encodeURIComponent(url.toString())) };
        }
    } catch (e) {
        console.error('Error processing URL:', e);
    }
    
    return { cancel: false };
}

// Initialize blocked sites on load
chrome.storage.local.get(['blockedSites'], function(data) {
    if (data.blockedSites && data.blockedSites.length > 0) {
        console.log('Initial load of blocked sites:', data.blockedSites);
        updateBlockedSites(data.blockedSites);
    }
});

// Message handling for communication with popup and blocked page
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
    console.log('Received message:', request.action, request);
    
    switch (request.action) {
        case 'updateBlockedSites':
            if (request.sites) {
                updateBlockedSites(request.sites);
                // Save to storage
                chrome.storage.local.set({ blockedSites: request.sites });
                sendResponse({ success: true });
            } else {
                sendResponse({ success: false, error: 'No sites provided' });
            }
            break;
            
        case 'getBlockedSites':
            chrome.storage.local.get(['blockedSites'], function(result) {
                sendResponse({ 
                    success: true, 
                    sites: result.blockedSites || [] 
                });
            });
            return true; // Keep the message channel open for the async response
            
        case 'openOptionsPage':
            try {
                // Try to open the options page
                chrome.runtime.openOptionsPage(function() {
                    // If there's an error (like no options page), open the popup
                    if (chrome.runtime.lastError) {
                        chrome.tabs.create({
                            url: chrome.runtime.getURL('popup/popup.html#/more-tools')
                        });
                    }
                });
                sendResponse({ success: true });
            } catch (e) {
                console.error('Error opening options page:', e);
                sendResponse({ 
                    success: false, 
                    error: e.message 
                });
            }
            break;
            
        default:
            console.warn('Unknown action:', request.action);
            sendResponse({ success: false, error: 'Unknown action' });
    }
    
    // Return true to indicate we'll send a response asynchronously
    return true;
});

// Initialize blocked sites from storage on extension load
chrome.runtime.onInstalled.addListener(function() {
    chrome.storage.local.get(['blockedSites'], function(result) {
        if (result.blockedSites) {
            updateBlockedSites(result.blockedSites);
        }
    });
});

// Scam Alert Implementation
function updateScamAlert(enabled) {
    if (enabled) {
        // Add listener for web requests to detect potential scams
        chrome.webRequest.onBeforeRequest.addListener(
            detectScams,
            { urls: ["<all_urls>"] },
            ["blocking"]
        );
    } else {
        // Remove the scam detection listener
        chrome.webRequest.onBeforeRequest.removeListener(detectScams);
    }
}

// Detect potential scam/phishing sites (simplified for example)
function detectScams(details) {
    const url = details.url.toLowerCase();
    
    // Common phishing/scam patterns (simplified for example)
    const scamPatterns = [
        /phishing/,
        /scam/,
        /malware/,
        /virus/,
        /trojan/,
        /ransomware/,
        /spyware/,
        /adware/
    ];

    const isScam = scamPatterns.some(pattern => pattern.test(url));
    
    if (isScam) {
        // Increment detected scams counter
        chrome.storage.local.get(['scamsDetected'], function(data) {
            const count = (data.scamsDetected || 0) + 1;
            chrome.storage.local.set({ scamsDetected: count });
            
            // Notify popup to update stats
            chrome.runtime.sendMessage({
                action: 'updateStats',
                type: 'scamAlert'
            });
            
            // Show warning to user
            chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
                if (tabs[0]) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        action: 'showScamWarning',
                        url: url
                    });
                }
            });
        });
        
        return { cancel: true };
    }
    
    return { cancel: false };
}

// Page lock timer management
let pageLockTimer = null;
let pageLockAlarm = null;

function startPageLockTimer() {
    // Clear any existing timer
    clearPageLockTimer();
    
    // Set a new timer
    pageLockTimer = setTimeout(() => {
        // Send message to all tabs to show lock screen
        chrome.tabs.query({}, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { action: 'showLockScreen' });
            });
        });
    }, 60000); // 1 minute
    
    // Set up alarm for reliability
    chrome.alarms.create('pageLockTimer', { delayInMinutes: 1 });
}

function clearPageLockTimer() {
    if (pageLockTimer) {
        clearTimeout(pageLockTimer);
        pageLockTimer = null;
    }
    chrome.alarms.clear('pageLockTimer');
}

// Listen for alarm events
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'pageLockTimer') {
        chrome.tabs.query({}, (tabs) => {
            tabs.forEach(tab => {
                chrome.tabs.sendMessage(tab.id, { action: 'showLockScreen' });
            });
        });
    }
});

// Listen for user activity from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'userActivityDetected') {
        // Reset the timer when user activity is detected
        if (pageLockTimer) {
            startPageLockTimer();
        }
    }
});

// Listen for tab updates to check for adult content if child lock is enabled
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url) {
        chrome.storage.local.get(['childLockEnabled', 'blockAdultSites'], function(data) {
            if (data.childLockEnabled && data.blockAdultSites) {
                checkForAdultContent(tab);
            }
        });
    }
});

// Check for adult content (simplified example)
function checkForAdultContent(tab) {
    const url = tab.url.toLowerCase();
    
    // Simple check for adult content (in a real extension, this would be more sophisticated)
    const adultPatterns = [
        /porn/,
        /adult/,
        /xxx/,
        /sex/,
        /nude/,
        /naked/
    ];
    
    const hasAdultContent = adultPatterns.some(pattern => pattern.test(url));
    
    if (hasAdultContent) {
        // Block the page and show a warning
        chrome.tabs.update(tab.id, {
            url: chrome.runtime.getURL('blocked.html') + '?reason=adult'
        });
    }
}

// Initialize tools based on saved settings
chrome.storage.local.get([
    'adBlockerEnabled', 'youtubeAdBlockerEnabled', 'childLockEnabled',
    'blockedSites', 'scamAlertEnabled', 'pageLockEnabled', 'blockAdultSites', 'safeSearch'
], function(data) {
    if (data.adBlockerEnabled) updateAdBlocker(true);
    if (data.youtubeAdBlockerEnabled) updateYoutubeAdBlocker(true);
    if (data.scamAlertEnabled) updateScamAlert(true);
    if (data.childLockEnabled) updateChildLock(true);
    if (data.blockedSites && data.blockedSites.length > 0) {
        updateBlockedSites(data.blockedSites);
    }
    if (data.pageLockEnabled) {
        startPageLockTimer();
    }
    if (data.safeSearch) {
        enableSafeSearch();
    }
});

chrome.storage.local.get(['blockedSites'], function(data) {
    if (data.blockedSites && data.blockedSites.length > 0) {
        updateBlockedSites(data.blockedSites);
    }
});
