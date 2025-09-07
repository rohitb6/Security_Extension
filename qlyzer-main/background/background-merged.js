// Consolidated background script for Qlyzer extension

// ===== Core Functionality =====
chrome.runtime.onInstalled.addListener(() => {
    console.log('Qlyzer extension installed');
    
    // Initialize default settings if they don't exist
    chrome.storage.sync.get([
        'adsBlockerEnabled',
        'youtubeAdsBlockerEnabled',
        'childLockEnabled',
        'scamAlertEnabled',
        'blockedSites',
        'pageLockPasswordHash'
    ], (result) => {
        const defaults = {
            adsBlockerEnabled: true,
            youtubeAdsBlockerEnabled: true,
            childLockEnabled: false,
            scamAlertEnabled: true,
            blockedSites: [],
            pageLockPasswordHash: null
        };
        
        const settings = {};
        Object.keys(defaults).forEach(key => {
            if (result[key] === undefined) {
                settings[key] = defaults[key];
            }
        });
        
        if (Object.keys(settings).length > 0) {
            chrome.storage.sync.set(settings);
        }
    });
});

// ===== Message Handling =====
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    // Handle settings updates
    if (message.action === 'updateContentScripts') {
        updateContentScripts(message.settings);
        return true;
    }
    
    // Handle blocked site checks
    if (message.action === 'checkBlockedSite') {
        checkBlockedSite(message.url, sendResponse);
        return true; // Required for async sendResponse
    }
    
    // Handle security header requests
    if (message.action === 'getSecurityHeaders') {
        getSecurityHeaders(message.tabId, sendResponse);
        return true;
    }
    
    // Handle DNS lookups
    if (message.action === 'performDnsLookup') {
        performDnsLookup(message.hostname).then(sendResponse);
        return true;
    }
    
    // Handle SSL certificate checks
    if (message.action === 'checkSslCertificate') {
        checkSslCertificate(message.hostname).then(sendResponse);
        return true;
    }
    
    // Handle port scanning
    if (message.action === 'scanPorts') {
        scanPorts(message.hostname, message.ports).then(sendResponse);
        return true;
    }
    
    // Handle performance analysis
    if (message.action === 'analyzePerformance') {
        analyzePerformance(message.url).then(sendResponse);
        return true;
    }
    
    return true;
});

// ===== Core Functions =====

// Update all tabs with new settings
async function updateContentScripts(settings) {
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
        reason: isAdultContent ? 'adult-content' : (isBlocked ? 'blocked-site' : null)
    });
}

// Simple adult content detection
function isAdultContentUrl(url) {
    const adultKeywords = ['porn', 'adult', 'xxx', 'sex', 'nude', 'nsfw'];
    return adultKeywords.some(keyword => url.toLowerCase().includes(keyword));
}

// Get security headers for a tab
async function getSecurityHeaders(tabId, sendResponse) {
    try {
        const result = await chrome.storage.session.get([`headers_${tabId}`]);
        const headers = result[`headers_${tabId}`] || {};
        sendResponse(headers);
    } catch (error) {
        console.error('Error getting security headers:', error);
        sendResponse({});
    }
}

// Perform DNS lookup
async function performDnsLookup(hostname) {
    try {
        // In a real extension, you would use the dns API or make a request to a DNS service
        // This is a simplified version that just returns the hostname
        return { hostname, addresses: [hostname] };
    } catch (error) {
        console.error('DNS lookup error:', error);
        return { hostname, error: 'DNS lookup failed' };
    }
}

// Check SSL certificate
async function checkSslCertificate(hostname) {
    try {
        // In a real extension, you would check the certificate details
        // This is a simplified version
        return {
            hostname,
            valid: true,
            issuer: 'Qlyzer Security',
            validFrom: new Date().toISOString(),
            validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        };
    } catch (error) {
        console.error('SSL check error:', error);
        return { hostname, valid: false, error: 'SSL check failed' };
    }
}

// Scan ports
async function scanPorts(hostname, ports = [21, 22, 23, 25, 53, 80, 110, 143, 443, 993, 995]) {
    // In a real extension, you would implement actual port scanning
    // This is a simplified version that simulates port scanning
    const results = [];
    
    for (const port of ports) {
        results.push({
            port,
            service: getServiceName(port),
            status: Math.random() > 0.8 ? 'open' : 'closed' // Simulate some open ports
        });
    }
    
    return { hostname, results };
}

// Get service name from port number
function getServiceName(port) {
    const services = {
        21: 'FTP',
        22: 'SSH',
        23: 'Telnet',
        25: 'SMTP',
        53: 'DNS',
        80: 'HTTP',
        110: 'POP3',
        143: 'IMAP',
        443: 'HTTPS',
        993: 'IMAPS',
        995: 'POP3S'
    };
    
    return services[port] || 'Unknown';
}

// Analyze website performance
async function analyzePerformance(url) {
    try {
        // In a real extension, you would use the Performance API or a service
        // This is a simplified version
        return {
            url,
            loadTime: Math.floor(Math.random() * 3000) + 1000, // 1-4 seconds
            pageSize: Math.floor(Math.random() * 2000) + 500, // 0.5-2.5 MB
            requests: Math.floor(Math.random() * 100) + 20, // 20-120 requests
            score: Math.floor(Math.random() * 30) + 70 // 70-100 score
        };
    } catch (error) {
        console.error('Performance analysis error:', error);
        return { url, error: 'Performance analysis failed' };
    }
}

// ===== Event Listeners =====

// Listen for web requests to analyze headers
chrome.webRequest.onHeadersReceived.addListener(
    (details) => {
        if (details.tabId < 0) return; // Skip non-tab requests
        
        // Store security headers for analysis
        const headers = {};
        details.responseHeaders.forEach(header => {
            headers[header.name.toLowerCase()] = header.value;
        });
        
        // Store headers in session storage for popup access
        chrome.storage.session.set({
            [`headers_${details.tabId}`]: headers
        });
    },
    { urls: ['<all_urls>'] },
    ['responseHeaders']
);

// Listen for tab updates to check for blocked sites
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    if (changeInfo.status === 'loading' && tab.url) {
        const result = await chrome.storage.sync.get(['blockedSites', 'childLockEnabled']);
        const blockedSites = result.blockedSites || [];
        const childLockEnabled = result.childLockEnabled || false;
        
        // Check if the URL matches any blocked site or contains adult content
        const url = tab.url.toLowerCase();
        const isBlocked = blockedSites.some(site => url.includes(site.toLowerCase()));
        const isAdultContent = childLockEnabled && isAdultContentUrl(url);
        
        if (isBlocked || isAdultContent) {
            const blockedUrl = chrome.runtime.getURL('blocked.html') + 
                `?url=${encodeURIComponent(tab.url)}&reason=${isAdultContent ? 'adult-content' : 'blocked-site'}`;
            
            await chrome.tabs.update(tabId, { url: blockedUrl });
        }
    }
});

// Clean up session storage when tabs are removed
chrome.tabs.onRemoved.addListener((tabId) => {
    chrome.storage.session.remove([`headers_${tabId}`]);
});

// Initialize the extension
console.log('Qlyzer background script initialized');
