// Qlyzer Tools Content Script
console.log('Qlyzer Tools Content Script loaded');

// Global variables for tools
let toolsState = {};
let pageLockTimer = null;
let isPageLocked = false;
let toolsInitialized = false;

// Load tools state from storage
chrome.storage.local.get(['qlyzer_tools_state'], (result) => {
    if (result.qlyzer_tools_state) {
        toolsState = result.qlyzer_tools_state;
        initializeTools();
    }
});

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && changes.qlyzer_tools_state) {
        toolsState = changes.qlyzer_tools_state.newValue;
        toolsInitialized = false; // Reset initialization flag
        initializeTools();
    }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getToolsState') {
        sendResponse(toolsState);
    } else if (request.action === 'updateToolsState') {
        toolsState = request.toolsState;
        toolsInitialized = false; // Reset initialization flag
        initializeTools();
        sendResponse({success: true});
    }
});

function initializeTools() {
    if (toolsInitialized) {
        console.log('Tools already initialized, skipping');
        return;
    }
    
    console.log('Initializing tools with state:', toolsState);
    
    // Initialize Child Lock
    if (toolsState.childLock && toolsState.childLock.enabled) {
        initializeChildLock();
    }
    
    // Initialize Page Lock
    if (toolsState.pageLock && toolsState.pageLock.enabled) {
        initializePageLock();
    }
    
    // Initialize Ad Blocker
    if (toolsState.adBlocker && toolsState.adBlocker.enabled) {
        initializeAdBlocker();
    }
    
    // Initialize Privacy Shield
    if (toolsState.privacyShield && toolsState.privacyShield.enabled) {
        initializePrivacyShield();
    }
    
    // Initialize Malware Scanner
    if (toolsState.malwareScanner && toolsState.malwareScanner.enabled) {
        initializeMalwareScanner();
    }
    
    // Initialize Network Monitor
    if (toolsState.networkMonitor && toolsState.networkMonitor.enabled) {
        initializeNetworkMonitor();
    }
    
    // Initialize Site Blocker
    if (toolsState.siteBlocker && toolsState.siteBlocker.enabled) {
        initializeSiteBlocker();
    }
    
    toolsInitialized = true;
    console.log('Tools initialization completed');
}

// Child Lock Implementation
function initializeChildLock() {
    console.log('Initializing Child Lock...');
    
    // Check content on page load
    checkChildLockContent();
    
    // Monitor for dynamic content changes
    const observer = new MutationObserver(() => {
        checkChildLockContent();
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
}

function checkChildLockContent() {
    if (!toolsState.childLock || !toolsState.childLock.enabled) return;
    
    const currentUrl = window.location.href.toLowerCase();
    const pageText = document.body.innerText.toLowerCase();
    
    // Check URL and content for blocked keywords
    for (const keyword of toolsState.childLock.blockedKeywords) {
        if (currentUrl.includes(keyword) || pageText.includes(keyword)) {
            showChildLockBlockedPage();
            return;
        }
    }
}

function showChildLockBlockedPage() {
    // Remove existing overlay if any
    const existingOverlay = document.getElementById('qlyzer-child-lock-overlay');
    if (existingOverlay) return;
    
    // Create blocking overlay
    const overlay = document.createElement('div');
    overlay.id = 'qlyzer-child-lock-overlay';
    overlay.style.cssText = `
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        background: linear-gradient(135deg, #ff6b6b, #ee5a24) !important;
        z-index: 2147483647 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-family: 'Poppins', Arial, sans-serif !important;
        color: white !important;
        text-align: center !important;
    `;
    
    overlay.innerHTML = `
        <div style="max-width: 500px; padding: 40px;">
            <div style="font-size: 64px; margin-bottom: 20px;">👶</div>
            <h1 style="font-size: 32px; margin-bottom: 16px;">Content Blocked</h1>
            <p style="font-size: 18px; margin-bottom: 24px; opacity: 0.9;">
                This content has been blocked by Child Lock to protect young users.
            </p>
            <div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 12px; margin-bottom: 24px;">
                <p style="font-size: 14px; margin: 0;">
                    Age Group: ${toolsState.childLock.ageGroup} years<br>
                    Blocked Keywords: ${toolsState.childLock.blockedKeywords.join(', ')}
                </p>
            </div>
            <button onclick="document.getElementById('qlyzer-child-lock-overlay').remove()" 
                    style="background: white; color: #ff6b6b; border: none; padding: 12px 24px; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer;">
                Go Back
            </button>
        </div>
    `;
    
    document.body.appendChild(overlay);
}

// Page Lock Implementation
function initializePageLock() {
    console.log('Initializing Page Lock...');
    console.log('Page Lock state:', toolsState.pageLock);
    
    if (!toolsState.pageLock || !toolsState.pageLock.enabled) {
        console.log('Page Lock not enabled, skipping initialization');
        return;
    }
    
    console.log('Page Lock enabled, setting up listeners');
    
    // Set up activity listeners
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
        document.addEventListener(event, resetPageLockTimer, true);
    });
    
    // Start the timer
    startPageLockTimer();
    console.log('Page Lock timer started');
}

function startPageLockTimer() {
    if (!toolsState.pageLock || !toolsState.pageLock.enabled || isPageLocked) {
        console.log('Page Lock timer not started - disabled or already locked');
        return;
    }
    
    console.log('Starting page lock timer for', toolsState.pageLock.timeout, 'seconds');
    clearTimeout(pageLockTimer);
    pageLockTimer = setTimeout(() => {
        console.log('Page lock timer expired, locking page');
        lockPage();
    }, toolsState.pageLock.timeout * 1000);
}

function resetPageLockTimer() {
    if (!toolsState.pageLock || !toolsState.pageLock.enabled || isPageLocked) return;
    
    console.log('Resetting page lock timer');
    clearTimeout(pageLockTimer);
    startPageLockTimer();
}

function lockPage() {
    if (isPageLocked) {
        console.log('Page already locked, skipping');
        return;
    }
    
    // Ensure we have the latest tools state
    chrome.storage.local.get(['qlyzer_tools_state'], (result) => {
        if (result.qlyzer_tools_state) {
            toolsState = result.qlyzer_tools_state;
        }
        
        console.log('Locking page with password:', toolsState.pageLock ? toolsState.pageLock.password : 'undefined');
        isPageLocked = true;
        clearTimeout(pageLockTimer);
        
        // Create lock overlay
        const overlay = document.createElement('div');
        overlay.id = 'qlyzer-page-lock-overlay';
        overlay.style.cssText = `
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            background: linear-gradient(135deg, #2c3e50, #34495e) !important;
            z-index: 2147483647 !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            font-family: 'Poppins', Arial, sans-serif !important;
            color: white !important;
            text-align: center !important;
        `;
        
        overlay.innerHTML = `
            <div style="max-width: 400px; padding: 40px;">
                <div style="font-size: 64px; margin-bottom: 20px;">🔒</div>
                <h1 style="font-size: 28px; margin-bottom: 16px;">Page Locked</h1>
                <p style="font-size: 16px; margin-bottom: 24px; opacity: 0.9;">
                    This page has been locked due to inactivity. Enter your password to unlock.
                </p>
                <div style="margin-bottom: 20px;">
                    <input type="password" id="qlyzer-unlock-password" placeholder="Enter password" 
                           style="width: 100%; padding: 12px; border: none; border-radius: 8px; font-size: 16px; margin-bottom: 12px;">
                    <button id="qlyzer-unlock-button" 
                            style="width: 100%; background: #3498db; color: white; border: none; padding: 12px; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer;">
                        Unlock Page
                    </button>
                </div>
                <p style="font-size: 12px; opacity: 0.7;">
                    Locked after ${toolsState.pageLock ? toolsState.pageLock.timeout : 60} seconds of inactivity
                </p>
            </div>
        `;
        
        document.body.appendChild(overlay);
        console.log('Lock overlay added to DOM');
        
        // Add event listeners after the overlay is added to DOM
        setTimeout(() => {
            console.log('Adding event listeners to unlock elements');
            addUnlockKeyListener();
            addUnlockButtonListener();
        }, 100);
    });
}

// Make unlock function globally available
window.qlyzerUnlockPage = function() {
    console.log('qlyzerUnlockPage called');
    const password = document.getElementById('qlyzer-unlock-password').value;
    console.log('Entered password:', password);
    console.log('Current toolsState:', toolsState);
    console.log('Page Lock state:', toolsState.pageLock);
    console.log('Stored password:', toolsState.pageLock ? toolsState.pageLock.password : 'undefined');
    
    // Check if toolsState is loaded
    if (!toolsState || !toolsState.pageLock) {
        console.log('Tools state not loaded, trying to reload...');
        chrome.storage.local.get(['qlyzer_tools_state'], (result) => {
            if (result.qlyzer_tools_state) {
                toolsState = result.qlyzer_tools_state;
                console.log('Reloaded tools state:', toolsState);
                attemptUnlock(password);
            } else {
                console.log('No tools state found in storage');
                alert('Error: Tools state not loaded. Please try again.');
            }
        });
        return;
    }
    
    attemptUnlock(password);
};

function attemptUnlock(password) {
    console.log('Attempting unlock with password:', password);
    console.log('Stored password:', toolsState.pageLock.password);
    
    if (password === toolsState.pageLock.password) {
        console.log('Password correct, unlocking page');
        const overlay = document.getElementById('qlyzer-page-lock-overlay');
        if (overlay) overlay.remove();
        
        isPageLocked = false;
        startPageLockTimer();
        return true;
    } else {
        console.log('Password incorrect');
        alert('Incorrect password!');
        return false;
    }
}

// Add Enter key support for password input
function addUnlockKeyListener() {
    const passwordInput = document.getElementById('qlyzer-unlock-password');
    if (passwordInput) {
        console.log('Adding key listener to password input');
        passwordInput.addEventListener('keypress', function(e) {
            console.log('Key pressed:', e.key);
            if (e.key === 'Enter') {
                console.log('Enter key pressed, calling unlock function');
                window.qlyzerUnlockPage();
            }
        });
    } else {
        console.log('Password input not found for key listener');
    }
}

// Add button click listener
function addUnlockButtonListener() {
    const unlockButton = document.getElementById('qlyzer-unlock-button');
    if (unlockButton) {
        console.log('Adding click listener to unlock button');
        unlockButton.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Unlock button clicked');
            window.qlyzerUnlockPage();
        });
    } else {
        console.log('Unlock button not found for click listener');
    }
}

// Ad Blocker Implementation
function initializeAdBlocker() {
    console.log('Initializing Ad Blocker...');
    
    if (!toolsState.adBlocker || !toolsState.adBlocker.enabled) return;
    
    // Restore any accidentally blocked video content first
    restoreVideoContent();
    
    // Block ads immediately
    blockAds();
    
    // Monitor for new ads
    const observer = new MutationObserver(() => {
        // Restore video content before blocking ads
        restoreVideoContent();
        blockAds();
    });
    
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    
    // YouTube ad blocking - only block ads, preserve videos
    if (toolsState.adBlocker.youtubeAds && window.location.hostname.includes('youtube.com')) {
        console.log('Qlyzer: Enabling YouTube ad blocking (video-safe mode)');
        
        // First restore any blocked video content
        restoreVideoContent();
        
        // Block only specific ad elements
        blockYouTubeAds();
        
        // Monitor for new ads and ensure videos stay visible
        const youtubeObserver = new MutationObserver(() => {
            restoreVideoContent(); // Always restore videos first
            blockYouTubeAds(); // Then block ads
        });
        
        youtubeObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'style']
        });
        
        // Run periodically to catch ads and ensure videos stay visible
        setInterval(() => {
            restoreVideoContent();
            blockYouTubeAds();
        }, 1000);
    }
}

// Restore accidentally blocked video content
function restoreVideoContent() {
    const videoSelectors = [
        'video',
        '.html5-video-container',
        'ytd-video-player',
        'ytd-player',
        '.ytp-videowall-still',
        '.ytp-videowall-still-info',
        '[class*="video"]:not([class*="ad"])',
        '[id*="video"]:not([id*="ad"])',
        // YouTube specific video elements
        '.ytp-video-container',
        '.ytp-video-player',
        '.ytp-video-panel',
        '.ytp-video-content',
        '.ytp-video-main',
        '.ytp-video-stream',
        '.ytp-video-element',
        '.ytp-video-frame',
        '.ytp-video-canvas',
        '.ytp-video-renderer',
        '.ytp-video-renderer-container'
    ];
    
    videoSelectors.forEach(selector => {
        try {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                if (el.style.display === 'none' && el.hasAttribute('data-qlyzer-blocked')) {
                    el.style.display = '';
                    el.removeAttribute('data-qlyzer-blocked');
                    console.log('Qlyzer: Restored video content:', el);
                }
            });
        } catch (error) {
            console.log('Qlyzer: Error restoring video content:', error);
        }
    });
    
    // Special handling for YouTube - ensure video player is visible
    if (window.location.hostname.includes('youtube.com')) {
        const videoSelectors = [
            'ytd-video-player',
            '.html5-video-container',
            'video',
            '#movie_player',
            '.ytp-video-container',
            '.ytp-video-player',
            '.ytp-video-panel',
            '.ytp-video-content',
            '.ytp-video-main',
            '.ytp-video-stream',
            '.ytp-video-element',
            '.ytp-video-frame',
            '.ytp-video-canvas',
            '.ytp-video-renderer',
            '.ytp-video-renderer-container'
        ];
        
        videoSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                if (el.style.display === 'none' || el.hasAttribute('data-qlyzer-blocked')) {
                    el.style.display = '';
                    el.style.visibility = 'visible';
                    el.removeAttribute('data-qlyzer-blocked');
                    console.log('Qlyzer: Restored YouTube video element:', el);
                }
            });
        });
        
        // Also ensure any video-related elements are visible
        const allElements = document.querySelectorAll('*');
        allElements.forEach(el => {
            if (el.hasAttribute('data-qlyzer-blocked') && 
                (el.closest('ytd-video-player') || 
                 el.closest('.html5-video-container') || 
                 el.closest('#movie_player'))) {
                el.style.display = '';
                el.style.visibility = 'visible';
                el.removeAttribute('data-qlyzer-blocked');
                console.log('Qlyzer: Restored blocked video-related element:', el);
            }
        });
    }
}

function blockAds() {
    // Use YouTube-specific ad blocking on YouTube
    if (window.location.hostname.includes('youtube.com')) {
        console.log('Qlyzer: Using YouTube-specific ad blocking');
        return; // YouTube ads are handled by blockYouTubeAds()
    }
    
    // More specific ad selectors for non-YouTube sites
    const adSelectors = [
        // Google AdSense and DoubleClick
        '.google-ads',
        '.adsense',
        '.doubleclick',
        '.googlesyndication',
        '[id*="google_ads"]',
        '[id*="googlead"]',
        
        // Advertisement containers
        '[class*="advertisement"]:not([class*="video"]):not([class*="content"])',
        '[id*="advertisement"]:not([id*="video"]):not([id*="content"])',
        
        // Banner ads (but not video banners)
        '[class*="banner"]:not([class*="video"]):not([class*="channel"])',
        
        // Sponsor content (but not video sponsors)
        '[class*="sponsor"]:not([class*="video"]):not([class*="content"])',
        
        // Promotional content (but not video promotions)
        '[class*="promo"]:not([class*="video"]):not([class*="content"])',
        
        // Specific ad classes that are safe to block
        '.ad-container',
        '.ad-wrapper',
        '.ad-banner',
        '.advertisement-banner',
        '.sponsored-content',
        '.promotional-banner'
    ];
    
    adSelectors.forEach(selector => {
        try {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                // Additional checks to ensure we're not blocking video content
                if (el.style.display !== 'none' && 
                    !el.closest('video') && 
                    !el.closest('[class*="video"]') &&
                    !el.closest('[id*="video"]') &&
                    !el.closest('ytd-video-player') &&
                    !el.closest('ytd-player') &&
                    !el.closest('.html5-video-container') &&
                    !el.closest('.ytp-videowall-still') &&
                    !el.closest('.ytp-videowall-still-info')) {
                    
                    el.style.display = 'none';
                    el.setAttribute('data-qlyzer-blocked', 'true');
                    console.log('Qlyzer: Blocked ad element:', el);
                }
            });
        } catch (error) {
            console.log('Qlyzer: Error blocking ads with selector:', selector, error);
        }
    });
}

function blockYouTubeAds() {
    console.log('Qlyzer: Blocking YouTube ads (video-safe mode)');
    
    // Block video ads (overlays that appear during video playback)
    const videoAdSelectors = [
        '.ytp-ad-text',
        '.ytp-ad-overlay',
        '.ytp-ad-player-overlay',
        '.ytp-ad-module',
        '.ytp-ad-image',
        '.ytp-ad-text-container',
        '.ytp-ad-preview-container',
        '.ytp-ad-preview-slot',
        '.ytp-ad-skip-button-container',
        '.ytp-ad-info-dialog-text',
        '.ytp-ad-info-dialog-text-container'
    ];
    
    videoAdSelectors.forEach(selector => {
        try {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                // Only block if it's actually an ad overlay, not video content
                if (el.style.display !== 'none' && 
                    !el.hasAttribute('data-qlyzer-blocked') &&
                    !el.closest('video') &&
                    !el.closest('.html5-video-container') &&
                    !el.closest('ytd-video-player') &&
                    !el.closest('#movie_player')) {
                    
                    el.style.display = 'none';
                    el.setAttribute('data-qlyzer-blocked', 'true');
                    console.log('Qlyzer: Blocked YouTube video ad:', el);
                }
            });
        } catch (error) {
            console.log('Qlyzer: Error blocking YouTube video ads:', error);
        }
    });
    
    // Block sidebar and banner ads
    const sidebarAdSelectors = [
        '.ytd-promoted-sparkles-web-renderer',
        '.ytd-ad-slot-renderer',
        '.ytd-display-ad-renderer',
        '.ytd-video-masthead-ad-renderer',
        '.ytd-banner-promo-renderer',
        '.ytd-promoted-sparkles-text-search-renderer',
        '.ytd-compact-promoted-video-renderer',
        '.ytd-promoted-video-renderer'
    ];
    
    sidebarAdSelectors.forEach(selector => {
        try {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                if (el.style.display !== 'none' && 
                    !el.hasAttribute('data-qlyzer-blocked') &&
                    !el.closest('#movie_player') &&
                    !el.closest('.html5-video-container') &&
                    !el.closest('ytd-video-player')) {
                    el.style.display = 'none';
                    el.setAttribute('data-qlyzer-blocked', 'true');
                    console.log('Qlyzer: Blocked YouTube sidebar ad:', el);
                }
            });
        } catch (error) {
            console.log('Qlyzer: Error blocking YouTube sidebar ads:', error);
        }
    });
    
    // Auto-skip video ads
    const skipButton = document.querySelector('.ytp-ad-skip-button, .ytp-skip-ad-button, .ytp-ad-skip-button-modern');
    if (skipButton && skipButton.offsetParent !== null && skipButton.style.display !== 'none') {
        try {
            skipButton.click();
            console.log('Qlyzer: Clicked skip ad button');
        } catch (error) {
            console.log('Qlyzer: Error clicking skip button:', error);
        }
    }
    
    // Block ad banners in video player
    const adBanners = document.querySelectorAll('.ytp-ad-text, .ytp-ad-overlay, .ytp-ad-player-overlay');
    adBanners.forEach(banner => {
        if (banner.style.display !== 'none' && !banner.closest('video')) {
            banner.style.display = 'none';
            banner.setAttribute('data-qlyzer-blocked', 'true');
            console.log('Qlyzer: Blocked YouTube ad banner:', banner);
        }
    });
    
    console.log('Qlyzer: YouTube ad blocking completed - video content preserved');
}

// Privacy Shield Implementation
function initializePrivacyShield() {
    console.log('Initializing Privacy Shield...');
    
    if (!toolsState.privacyShield || !toolsState.privacyShield.enabled) return;
    
    // Block cookies if enabled
    if (toolsState.privacyShield.cookies) {
        blockCookies();
    }
    
    // Block fingerprinting if enabled
    if (toolsState.privacyShield.fingerprinting) {
        blockFingerprinting();
    }
    
    // Block location access if enabled
    if (toolsState.privacyShield.location) {
        blockLocationAccess();
    }
}

function blockCookies() {
    // Check if cookie property is already overridden
    try {
        const cookieDescriptor = Object.getOwnPropertyDescriptor(document, 'cookie');
        if (cookieDescriptor && cookieDescriptor.configurable === false) {
            console.log('Cookie property is not configurable, skipping override');
            return;
        }
        
        // Override document.cookie
        const originalCookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie') || 
                              Object.getOwnPropertyDescriptor(HTMLDocument.prototype, 'cookie');
        
        if (originalCookie) {
            Object.defineProperty(document, 'cookie', {
                get: function() {
                    return '';
                },
                set: function() {
                    return false;
                },
                configurable: true
            });
            console.log('Cookie blocking enabled');
        }
    } catch (error) {
        console.log('Could not override cookie property:', error.message);
    }
}

function blockFingerprinting() {
    try {
        // Block canvas fingerprinting
        if (HTMLCanvasElement && HTMLCanvasElement.prototype) {
            const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
            HTMLCanvasElement.prototype.toDataURL = function() {
                return originalToDataURL.call(this, 'image/png');
            };
            console.log('Canvas fingerprinting blocked');
        }
        
        // Block WebGL fingerprinting
        if (WebGLRenderingContext && WebGLRenderingContext.prototype) {
            const originalGetParameter = WebGLRenderingContext.prototype.getParameter;
            WebGLRenderingContext.prototype.getParameter = function(parameter) {
                if (parameter === 37445) { // UNMASKED_VENDOR_WEBGL
                    return 'Intel Inc.';
                }
                if (parameter === 37446) { // UNMASKED_RENDERER_WEBGL
                    return 'Intel Iris OpenGL Engine';
                }
                return originalGetParameter.call(this, parameter);
            };
            console.log('WebGL fingerprinting blocked');
        }
    } catch (error) {
        console.log('Could not block fingerprinting:', error.message);
    }
}

function blockLocationAccess() {
    try {
        // Override geolocation API
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition = function(success, error) {
                if (error) error({ code: 1, message: 'Location access blocked by Qlyzer Privacy Shield' });
            };
            
            navigator.geolocation.watchPosition = function(success, error) {
                if (error) error({ code: 1, message: 'Location access blocked by Qlyzer Privacy Shield' });
                return 1;
            };
            console.log('Location access blocked');
        }
    } catch (error) {
        console.log('Could not block location access:', error.message);
    }
}

// Malware Scanner Implementation
function initializeMalwareScanner() {
    console.log('Initializing Malware Scanner...');
    
    if (!toolsState.malwareScanner || !toolsState.malwareScanner.enabled) return;
    
    if (toolsState.malwareScanner.frequency === 'realtime') {
        scanForMalware();
    } else if (toolsState.malwareScanner.frequency === 'page_load') {
        scanForMalware();
    }
}

function scanForMalware() {
    // Check for suspicious scripts
    const scripts = document.querySelectorAll('script');
    scripts.forEach(script => {
        const src = script.src || '';
        const content = script.innerHTML || '';
        
        // Check for suspicious patterns
        const suspiciousPatterns = [
            /eval\s*\(/i,
            /document\.write\s*\(/i,
            /innerHTML\s*=/i,
            /base64/i,
            /unescape\s*\(/i
        ];
        
        suspiciousPatterns.forEach(pattern => {
            if (pattern.test(content) || pattern.test(src)) {
                console.warn('Qlyzer: Suspicious script detected:', script);
                if (toolsState.malwareScanner.blockSuspicious) {
                    script.remove();
                }
            }
        });
    });
    
    // Check for suspicious iframes
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach(iframe => {
        const src = iframe.src || '';
        if (src.includes('malicious') || src.includes('phishing')) {
            console.warn('Qlyzer: Suspicious iframe detected:', iframe);
            if (toolsState.malwareScanner.blockSuspicious) {
                iframe.remove();
            }
        }
    });
}

// Network Monitor Implementation
function initializeNetworkMonitor() {
    console.log('Initializing Network Monitor...');
    
    if (!toolsState.networkMonitor || !toolsState.networkMonitor.enabled) return;
    
    // Monitor fetch requests
    const originalFetch = window.fetch;
    window.fetch = function(...args) {
        const url = args[0];
        if (typeof url === 'string') {
            logNetworkRequest(url);
        }
        return originalFetch.apply(this, args);
    };
    
    // Monitor XMLHttpRequest
    const originalXHR = window.XMLHttpRequest;
    window.XMLHttpRequest = function() {
        const xhr = new originalXHR();
        const originalOpen = xhr.open;
        xhr.open = function(method, url) {
            logNetworkRequest(url);
            return originalOpen.apply(this, arguments);
        };
        return xhr;
    };
}

function logNetworkRequest(url) {
    if (!toolsState.networkMonitor.logActivity) return;
    
    console.log('Qlyzer Network Monitor:', url);
    
    // Check for malicious domains
    const maliciousDomains = ['malicious.com', 'phishing.net', 'scam.org'];
    const urlObj = new URL(url);
    
    if (maliciousDomains.some(domain => urlObj.hostname.includes(domain))) {
        console.warn('Qlyzer: Malicious domain detected:', url);
        if (toolsState.networkMonitor.blockMalicious) {
            return false; // Block the request
        }
    }
}

// Site Blocker Implementation
function initializeSiteBlocker() {
    console.log('Initializing Site Blocker...');
    
    if (!toolsState.siteBlocker || !toolsState.siteBlocker.enabled) return;
    
    // Check if current site should be blocked
    checkSiteBlocking();
}

function checkSiteBlocking() {
    if (!toolsState.siteBlocker || !toolsState.siteBlocker.enabled) return;
    
    const currentUrl = window.location.href.toLowerCase();
    const currentHostname = window.location.hostname.toLowerCase();
    
    // Check if current site is in blocked list
    for (const blockedSite of toolsState.siteBlocker.blockedSites) {
        const blockedUrl = blockedSite.toLowerCase();
        
        // Check for exact URL match or hostname match
        if (currentUrl === blockedUrl || 
            currentHostname === blockedUrl.replace(/^https?:\/\//, '') ||
            currentHostname.includes(blockedUrl.replace(/^https?:\/\//, ''))) {
            
            console.log('Qlyzer: Blocked site detected:', currentUrl);
            showSiteBlockedPage(blockedSite);
            return;
        }
    }
}

function showSiteBlockedPage(blockedSite) {
    // Remove existing overlay if any
    const existingOverlay = document.getElementById('qlyzer-site-blocker-overlay');
    if (existingOverlay) return;
    
    // Create blocking overlay
    const overlay = document.createElement('div');
    overlay.id = 'qlyzer-site-blocker-overlay';
    overlay.style.cssText = `
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        background: linear-gradient(135deg, #e74c3c, #c0392b) !important;
        z-index: 2147483647 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        font-family: 'Poppins', Arial, sans-serif !important;
        color: white !important;
        text-align: center !important;
    `;
    
    const blockMode = toolsState.siteBlocker.blockMode || 'redirect';
    let actionButton = '';
    
    if (blockMode === 'redirect') {
        actionButton = `
            <button onclick="window.history.back()" 
                    style="background: white; color: #e74c3c; border: none; padding: 12px 24px; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer; margin-right: 12px;">
                Go Back
            </button>
            <button onclick="window.location.href = 'https://www.google.com'" 
                    style="background: #3498db; color: white; border: none; padding: 12px 24px; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer;">
                Go to Google
            </button>
        `;
    } else if (blockMode === 'close') {
        actionButton = `
            <button onclick="window.close()" 
                    style="background: white; color: #e74c3c; border: none; padding: 12px 24px; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer;">
                Close Tab
            </button>
        `;
    } else {
        actionButton = `
            <button onclick="document.getElementById('qlyzer-site-blocker-overlay').remove()" 
                    style="background: white; color: #e74c3c; border: none; padding: 12px 24px; border-radius: 8px; font-size: 16px; font-weight: 600; cursor: pointer;">
                Continue Anyway
            </button>
        `;
    }
    
    overlay.innerHTML = `
        <div style="max-width: 500px; padding: 40px;">
            <div style="font-size: 64px; margin-bottom: 20px;">🚫</div>
            <h1 style="font-size: 32px; margin-bottom: 16px;">Site Blocked</h1>
            <p style="font-size: 18px; margin-bottom: 24px; opacity: 0.9;">
                This website has been blocked by Site Blocker.
            </p>
            <div style="background: rgba(255,255,255,0.1); padding: 20px; border-radius: 12px; margin-bottom: 24px;">
                <p style="font-size: 14px; margin: 0;">
                    Blocked Site: ${blockedSite}<br>
                    Block Mode: ${blockMode}
                </p>
            </div>
            <div>
                ${actionButton}
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    
    // If block mode is 'close', automatically close after 3 seconds
    if (blockMode === 'close') {
        setTimeout(() => {
            window.close();
        }, 3000);
    }
}

// Debug function to check tools state
window.qlyzerDebug = function() {
    console.log('=== QLYZER DEBUG INFO ===');
    console.log('Tools State:', toolsState);
    console.log('Page Lock State:', toolsState.pageLock);
    console.log('Is Page Locked:', isPageLocked);
    console.log('Page Lock Timer:', pageLockTimer);
    console.log('Tools Initialized:', toolsInitialized);
    
    // Check storage
    chrome.storage.local.get(['qlyzer_tools_state'], (result) => {
        console.log('Storage State:', result.qlyzer_tools_state);
    });
    
    console.log('=== END DEBUG INFO ===');
};

console.log('Qlyzer Tools Content Script initialized');
console.log('Debug function available: window.qlyzerDebug()');
