// blocked.js - Handles functionality for the blocked page

document.addEventListener('DOMContentLoaded', function() {
    // Get the blocked URL from the query parameter
    const params = new URLSearchParams(window.location.search);
    const blockedUrl = params.get('url');
    
    // Display the blocked URL
    const blockedUrlElement = document.getElementById('blockedUrl');
    if (blockedUrl) {
        try {
            const decodedUrl = decodeURIComponent(blockedUrl);
            const url = new URL(decodedUrl);
            // Display a cleaner version of the URL
            let displayUrl = url.hostname + url.pathname;
            if (url.search) {
                displayUrl += '?' + url.searchParams.toString().substring(0, 30) + (url.search.length > 30 ? '...' : '');
            }
            blockedUrlElement.textContent = displayUrl;
            blockedUrlElement.title = decodedUrl;
        } catch (e) {
            console.error('Error parsing URL:', e);
            blockedUrlElement.textContent = blockedUrl;
        }
    } else {
        blockedUrlElement.textContent = 'URL not available';
    }
    
    // Go back button
    document.getElementById('goBack').addEventListener('click', handleGoBack);
    
    // Go to options button
    document.getElementById('goToOptions').addEventListener('click', handleGoToOptions);
    
    // Add keyboard navigation support
    document.addEventListener('keydown', handleKeyDown);
});

function handleGoBack() {
    try {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            // If there's no history, go to a safe page
            window.location.href = 'https://www.google.com';
        }
    } catch (e) {
        console.error('Error going back:', e);
        window.location.href = 'https://www.google.com';
    }
}

function handleGoToOptions() {
    try {
        // Try to open the extension's options page
        chrome.runtime.sendMessage({ action: 'openOptionsPage' }, function(response) {
            // If there's an error or no response, open the popup directly
            if (chrome.runtime.lastError || !response || !response.success) {
                console.log('Could not open options page, trying fallback');
                chrome.tabs.create({
                    url: chrome.runtime.getURL('popup/popup.html#/more-tools')
                });
            }
        });
    } catch (e) {
        console.error('Error opening options:', e);
        // Fallback in case of any error
        window.open(chrome.runtime.getURL('popup/popup.html#/more-tools'), '_blank');
    }
}

function handleKeyDown(e) {
    // Escape key - go back
    if (e.key === 'Escape') {
        handleGoBack();
    }
    // Enter key - go to options if focused
    else if (e.key === 'Enter' && document.activeElement.id === 'goToOptions') {
        handleGoToOptions();
    }
}
