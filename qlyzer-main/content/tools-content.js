// Tools content script for Qlyzer extension

// Default settings
let settings = {
    adsBlockerEnabled: false,
    youtubeAdsBlockerEnabled: false,
    childLockEnabled: false,
    scamAlertEnabled: false,
    blockedSites: [],
    pageLockPasswordHash: null
};

// Load settings from storage
async function loadSettings() {
    try {
        const result = await chrome.storage.sync.get([
            'adsBlockerEnabled',
            'youtubeAdsBlockerEnabled',
            'childLockEnabled',
            'scamAlertEnabled',
            'blockedSites',
            'pageLockPasswordHash'
        ]);
        
        Object.assign(settings, {
            adsBlockerEnabled: result.adsBlockerEnabled || false,
            youtubeAdsBlockerEnabled: result.youtubeAdsBlockerEnabled || false,
            childLockEnabled: result.childLockEnabled || false,
            scamAlertEnabled: result.scamAlertEnabled || false,
            blockedSites: result.blockedSites || [],
            pageLockPasswordHash: result.pageLockPasswordHash || null
        });
        
        applySettings();
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Apply settings to the current page
function applySettings() {
    if (settings.adsBlockerEnabled) {
        blockAds();
    }
    
    if (settings.youtubeAdsBlockerEnabled && isYouTubePage()) {
        blockYouTubeAds();
    }
    
    if (settings.childLockEnabled) {
        checkAdultContent();
    }
    
    if (settings.scamAlertEnabled) {
        checkForScams();
    }
    
    checkBlockedSites();
}

// Check if current page is YouTube
function isYouTubePage() {
    return window.location.hostname.includes('youtube.com') || 
           window.location.hostname.includes('youtu.be');
}

// Block ads on the page
function blockAds() {
    // This is handled by declarativeNetRequest rules in manifest.json
    // Additional DOM-based ad blocking can be added here
    console.log('Ad blocking is enabled');
}

// Block YouTube ads
function blockYouTubeAds() {
    console.log('YouTube ad blocking is enabled');
    
    // Remove video ads
    const removeVideoAds = setInterval(() => {
        const videoAds = document.querySelectorAll('.video-ads.ytp-ad-module');
        videoAds.forEach(ad => ad.remove());
        
        const skipButton = document.querySelector('.ytp-ad-skip-button, .ytp-ad-skip-button-modern');
        if (skipButton) {
            skipButton.click();
        }
    }, 1000);
    
    // Clean up when the page changes
    window.addEventListener('yt-navigate-finish', () => {
        clearInterval(removeVideoAds);
    });
}

// Check for adult content
function checkAdultContent() {
    const adultKeywords = ['porn', 'adult', 'xxx', 'sex', 'nude', 'naked', 'nsfw'];
    const pageText = document.body.innerText.toLowerCase();
    
    if (adultKeywords.some(keyword => 
        pageText.includes(keyword) || 
        window.location.href.toLowerCase().includes(keyword)
    )) {
        // In a real implementation, you would redirect to a blocked page
        console.log('Adult content detected');
    }
}

// Check for potential scams
function checkForScams() {
    const scamKeywords = [
        'you\'ve won', 'congratulations', 'free prize', 'lottery winner',
        'bank account', 'password reset', 'verify your account',
        'suspicious activity', 'account suspended', 'urgent action required'
    ];
    
    const pageText = document.body.innerText.toLowerCase();
    const isPotentialScam = scamKeywords.some(keyword => 
        pageText.includes(keyword.toLowerCase())
    );
    
    if (isPotentialScam) {
        showScamWarning();
    }
}

// Show a warning for potential scams
function showScamWarning() {
    const warning = document.createElement('div');
    warning.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        background: #ffeb3b;
        color: #000;
        padding: 10px 15px;
        border-radius: 4px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        z-index: 10000;
        max-width: 300px;
        font-family: Arial, sans-serif;
        font-size: 14px;
    `;
    
    warning.innerHTML = `
        <strong>⚠️ Scam Warning</strong>
        <p>This page contains content that might be a scam or phishing attempt.</p>
        <button id="dismissScamWarning" style="
            background: #fff;
            border: 1px solid #ccc;
            border-radius: 3px;
            padding: 3px 8px;
            margin-top: 5px;
            cursor: pointer;
        ">Dismiss</button>
    `;
    
    document.body.appendChild(warning);
    
    document.getElementById('dismissScamWarning').addEventListener('click', () => {
        warning.remove();
    });
}

// Check if current site is in blocked list
function checkBlockedSites() {
    const currentUrl = window.location.href;
    
    if (settings.blockedSites.some(site => 
        currentUrl.includes(site) || 
        window.location.hostname.includes(site)
    )) {
        // In a real implementation, you would redirect to a blocked page
        console.log('Blocked site detected:', window.location.hostname);
        document.body.innerHTML = `
            <div style="
                text-align: center;
                padding: 50px;
                font-family: Arial, sans-serif;
            ">
                <h1>🚫 Access Blocked</h1>
                <p>This site has been blocked by Qlyzer.</p>
                <button id="goBack" style="
                    background: #4CAF50;
                    color: white;
                    border: none;
                    padding: 10px 20px;
                    text-align: center;
                    text-decoration: none;
                    display: inline-block;
                    font-size: 16px;
                    margin: 10px 2px;
                    cursor: pointer;
                    border-radius: 4px;
                ">Go Back</button>
            </div>
        `;
        
        document.getElementById('goBack').addEventListener('click', () => {
            window.history.back();
        });
    }
}

// Listen for messages from the background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'updateSettings') {
        Object.assign(settings, message.settings);
        applySettings();
    }
    return true;
});

// Initialize the content script
document.addEventListener('DOMContentLoaded', loadSettings);

// Also run after page fully loads
window.addEventListener('load', loadSettings);

// Handle dynamic content (for SPAs)
const observer = new MutationObserver(() => {
    if (settings.adsBlockerEnabled) blockAds();
    if (settings.youtubeAdsBlockerEnabled && isYouTubePage()) blockYouTubeAds();
    if (settings.scamAlertEnabled) checkForScams();
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});
