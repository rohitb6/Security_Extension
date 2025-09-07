// Blocked Sites Manager - Handles dynamic rules for blocked sites

// Rule ID range for blocked sites (1001-2000)
const BLOCKED_SITES_RULE_IDS = {
    MIN: 1001,
    MAX: 2000,
    CURRENT: 1000
};

// Initialize the blocked sites manager
async function initBlockedSitesManager() {
    console.log('Initializing blocked sites manager');
    await clearAllBlockedSites();
    
    // Load initial blocked sites
    const data = await chrome.storage.local.get(['blockedSites']);
    if (data.blockedSites && data.blockedSites.length > 0) {
        console.log('Loading initial blocked sites:', data.blockedSites);
        await updateBlockedSitesRules(data.blockedSites);
    }
}

// Clear all dynamic rules for blocked sites
async function clearAllBlockedSites() {
    try {
        const rules = await chrome.declarativeNetRequest.getDynamicRules();
        const ruleIds = rules
            .map(rule => rule.id)
            .filter(id => id >= BLOCKED_SITES_RULE_IDS.MIN && id <= BLOCKED_SITES_RULE_IDS.MAX);
            
        if (ruleIds.length > 0) {
            console.log('Clearing existing blocked site rules');
            await chrome.declarativeNetRequest.updateDynamicRules({
                removeRuleIds: ruleIds
            });
        }
        
        BLOCKED_SITES_RULE_IDS.CURRENT = BLOCKED_SITES_RULE_IDS.MIN - 1;
        return true;
    } catch (error) {
        console.error('Error clearing blocked sites:', error);
        return false;
    }
}

// Update dynamic rules with the current list of blocked sites
async function updateBlockedSitesRules(sites) {
    if (!Array.isArray(sites) || sites.length === 0) {
        await clearAllBlockedSites();
        return [];
    }

    try {
        // First, clear all existing blocked site rules
        await clearAllBlockedSites();
        
        const rules = [];
        let currentId = BLOCKED_SITES_RULE_IDS.MIN;
        
        // Create rules for each blocked site
        for (const site of sites) {
            if (currentId > BLOCKED_SITES_RULE_IDS.MAX) {
                console.warn('Maximum number of blocked sites reached');
                break;
            }
            
            const normalizedUrl = normalizeUrl(site);
            if (!normalizedUrl) continue;
            
            rules.push({
                id: currentId++,
                priority: 1,
                action: { type: 'block' },
                condition: {
                    urlFilter: `*://${normalizedUrl}/*`,
                    resourceTypes: ['main_frame']
                }
            });
        }
        
        // Add the new rules
        if (rules.length > 0) {
            await chrome.declarativeNetRequest.updateDynamicRules({
                addRules: rules,
                removeRuleIds: []
            });
            console.log(`Added ${rules.length} blocked site rules`);
        }
        
        return rules;
    } catch (error) {
        console.error('Error updating blocked sites rules:', error);
        return [];
    }
}

// Normalize URL for matching
function normalizeUrl(url) {
    try {
        // Remove protocol and path
        const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
        let domain = urlObj.hostname;
        
        // Remove www. if present
        if (domain.startsWith('www.')) {
            domain = domain.substring(4);
        }
        
        return domain;
    } catch (e) {
        console.error('Error normalizing URL:', url, e);
        return null;
    }
}

// Listen for messages from popup or other parts of the extension
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'updateBlockedSites') {
        console.log('Updating blocked sites:', request.sites);
        updateBlockedSitesRules(request.sites)
            .then(() => sendResponse({ success: true }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true; // Will respond asynchronously
    }
});

// Initialize the blocked sites manager when the script loads
initBlockedSitesManager().catch(console.error);

// Export functions for other modules to use
window.blockedSitesManager = {
    init: initBlockedSitesManager,
    updateRules: updateBlockedSitesRules,
    clearAll: clearAllBlockedSites
};
