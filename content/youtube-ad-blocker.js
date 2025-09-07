// YouTube Ad Blocker Content Script
// This script runs in the context of YouTube pages to enhance ad blocking

(function() {
    'use strict';

    // Configuration
    const config = {
        // Selectors for ad-related elements
        selectors: {
            // Video ads
            videoAd: '.video-ads, .ytp-ad-module, .ytp-ad-player-overlay, .ytp-ad-text-overlay, .video-ad-container',
            
            // Banner ads
            bannerAd: '.masthead-ad-control, .ytd-banner-promo-renderer, .ytd-promoted-sparkles-web-renderer, .ytd-display-ad-renderer',
            
            // Sidebar ads
            sidebarAd: '.ytd-watch-next-secondary-results-renderer .ytd-item-section-renderer:has(.ytd-promoted-sparkles-web-renderer)',
            
            // Ad skip buttons
            skipButton: '.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button',
            
            // Ad containers
            adContainer: '.ytd-in-feed-ad-layout-renderer, .ytd-action-companion-ad-renderer, .ytd-promoted-sparkles-web-renderer',
            
            // Ad placeholders
            adPlaceholder: '.ytp-ad-player-overlay, .ytp-ad-text-overlay, .ytp-ad-skip-button-container',
            
            // Player ads
            playerAd: '.video-ads.ytp-ad-module, .ytp-ad-player-overlay, .ytp-ad-text-overlay'
        },
        
        // Mutation observer settings
        observerConfig: {
            childList: true,
            subtree: true,
            attributes: true,
            characterData: true
        },
        
        // Debug mode
        debug: false
    };

    // Log function for debugging
    function log(...args) {
        if (config.debug) {
            console.log('[YouTube Ad Blocker]', ...args);
        }
    }

    // Remove ad elements
    function removeAds() {
        // Remove video ads
        document.querySelectorAll(config.selectors.videoAd).forEach(ad => {
            log('Removing video ad:', ad);
            ad.remove();
        });

        // Remove banner ads
        document.querySelectorAll(config.selectors.bannerAd).forEach(ad => {
            log('Removing banner ad:', ad);
            ad.remove();
        });

        // Remove sidebar ads
        document.querySelectorAll(config.selectors.sidebarAd).forEach(ad => {
            log('Removing sidebar ad:', ad);
            ad.remove();
        });

        // Click skip buttons
        document.querySelectorAll(config.selectors.skipButton).forEach(button => {
            log('Clicking skip button:', button);
            button.click();
        });

        // Remove ad containers
        document.querySelectorAll(config.selectors.adContainer).forEach(container => {
            log('Removing ad container:', container);
            container.remove();
        });

        // Remove ad placeholders
        document.querySelectorAll(config.selectors.adPlaceholder).forEach(placeholder => {
            log('Removing ad placeholder:', placeholder);
            placeholder.remove();
        });

        // Remove player ads
        document.querySelectorAll(config.selectors.playerAd).forEach(ad => {
            log('Removing player ad:', ad);
            ad.remove();
        });
    }

    // Block ad-related requests
    function blockAdRequests() {
        // Block XMLHttpRequest ads
        const originalXHROpen = window.XMLHttpRequest.prototype.open;
        window.XMLHttpRequest.prototype.open = function(method, url) {
            if (url && (url.includes('/ptracking') || 
                        url.includes('/api/stats/ads') || 
                        url.includes('/pagead/') ||
                        url.includes('/get_midroll'))) {
                log('Blocked XHR request to:', url);
                return null;
            }
            return originalXHROpen.apply(this, arguments);
        };

        // Block fetch API ads
        const originalFetch = window.fetch;
        window.fetch = function(resource, init) {
            const url = (resource instanceof Request) ? resource.url : resource;
            if (url && (url.includes('/ptracking') || 
                        url.includes('/api/stats/ads') || 
                        url.includes('/pagead/') ||
                        url.includes('/get_midroll'))) {
                log('Blocked fetch request to:', url);
                return Promise.reject(new Error('Blocked by YouTube Ad Blocker'));
            }
            return originalFetch(resource, init);
        };
    }

    // Handle mutations in the DOM
    function handleMutations(mutations) {
        for (const mutation of mutations) {
            // Check for added nodes
            if (mutation.addedNodes && mutation.addedNodes.length > 0) {
                removeAds();
            }
            
            // Check for attribute changes that might indicate ads
            if (mutation.type === 'attributes' && 
                (mutation.attributeName === 'class' || mutation.attributeName === 'style')) {
                removeAds();
            }
        }
    }

    // Initialize the ad blocker
    function init() {
        log('Initializing YouTube Ad Blocker');
        
        // Initial ad removal
        removeAds();
        
        // Set up mutation observer to handle dynamic content
        const observer = new MutationObserver(handleMutations);
        observer.observe(document.documentElement, config.observerConfig);
        
        // Block ad-related requests
        blockAdRequests();
        
        // Set up interval as a fallback
        const interval = setInterval(removeAds, 1000);
        
        // Clean up when the page is unloaded
        window.addEventListener('unload', () => {
            clearInterval(interval);
            observer.disconnect();
        });
        
        log('YouTube Ad Blocker initialized');
    }

    // Start the ad blocker when the page is fully loaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
