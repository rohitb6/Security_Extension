// Content script for Child Lock functionality

// Block inappropriate content on the page
function blockInappropriateContent() {
    // Block images with inappropriate content
    const images = document.getElementsByTagName('img');
    for (let img of images) {
        if (isInappropriate(img.src) || isInappropriate(img.alt)) {
            img.style.visibility = 'hidden';
            img.style.position = 'absolute';
        }
    }
    
    // Block videos with inappropriate content
    const videos = document.getElementsByTagName('video');
    for (let video of videos) {
        if (isInappropriate(video.src) || isInappropriate(video.title)) {
            video.style.visibility = 'hidden';
            video.style.position = 'absolute';
            video.pause();
        }
    }
    
    // Block iframes with inappropriate content
    const iframes = document.getElementsByTagName('iframe');
    for (let iframe of iframes) {
        if (isInappropriate(iframe.src)) {
            iframe.style.visibility = 'hidden';
            iframe.style.position = 'absolute';
        }
    }
    
    // Block links to inappropriate content
    const links = document.getElementsByTagName('a');
    for (let link of links) {
        if (isInappropriate(link.href) || isInappropriate(link.textContent)) {
            link.style.visibility = 'hidden';
            link.style.position = 'absolute';
        }
    }
}

// Check if content is inappropriate
function isInappropriate(text) {
    if (!text) return false;
    
    const lowerText = text.toLowerCase();
    const inappropriatePatterns = [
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
    
    return inappropriatePatterns.some(pattern => pattern.test(lowerText));
}

// Show a message when content is blocked
function showBlockedMessage() {
    const blockedMessage = document.createElement('div');
    blockedMessage.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        background-color: #ffebee;
        color: #c62828;
        padding: 10px;
        text-align: center;
        font-family: Arial, sans-serif;
        font-size: 14px;
        z-index: 9999;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    `;
    blockedMessage.textContent = 'Qlyzer: This content has been blocked by Child Lock.';
    document.body.prepend(blockedMessage);
}

// Main function to handle child lock
function handleChildLock(enabled) {
    if (enabled) {
        // Initial content check
        blockInappropriateContent();
        
        // Set up a MutationObserver to monitor DOM changes
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.addedNodes.length) {
                    blockInappropriateContent();
                }
            });
        });
        
        // Start observing the document with the configured parameters
        observer.observe(document.body, { 
            childList: true, 
            subtree: true 
        });
        
        // Store the observer so we can disconnect it later
        window.qlyzerChildLockObserver = observer;
        
        // Show blocked message if needed
        if (isInappropriate(document.URL) || isInappropriate(document.title)) {
            showBlockedMessage();
            document.body.style.arginTop = '30px';
        }
    } else {
        // Disconnect the observer if it exists
        if (window.qlyzerChildLockObserver) {
            window.qlyzerChildLockObserver.disconnect();
            delete window.qlyzerChildLockObserver;
        }
        
        // Remove any blocked message
        const blockedMessages = document.querySelectorAll('[style*="background-color: #ffebee"]');
        blockedMessages.forEach(el => el.remove());
    }
}

// Listen for messages from the background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'updateChildLock') {
        handleChildLock(request.enabled);
    }
});

// Check initial state when the script loads
chrome.storage.local.get(['childLockEnabled'], function(data) {
    if (data.childLockEnabled) {
        handleChildLock(true);
    }
});
