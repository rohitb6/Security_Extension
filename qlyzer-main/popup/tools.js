// Tools functionality for Qlyzer extension

// DOM Elements
const adsBlockerToggle = document.getElementById('adsBlockerToggle');
const youtubeAdsBlockerToggle = document.getElementById('youtubeAdsBlockerToggle');
const childLockToggle = document.getElementById('childLockToggle');
const scamAlertToggle = document.getElementById('scamAlertToggle');
const siteBlockerConfig = document.getElementById('siteBlockerConfig');
const pageLockConfig = document.getElementById('pageLockConfig');
const siteBlockerModal = document.getElementById('siteBlockerModal');
const pageLockModal = document.getElementById('pageLockModal');
const closeButtons = document.querySelectorAll('.close');
const siteToBlock = document.getElementById('siteToBlock');
const addBlockedSiteBtn = document.getElementById('addBlockedSite');
const blockedSitesList = document.getElementById('blockedSitesList');
const pageLockPassword = document.getElementById('pageLockPassword');
const confirmPageLockPassword = document.getElementById('confirmPageLockPassword');
const savePageLockSettings = document.getElementById('savePageLockSettings');

// Load saved settings
document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    loadBlockedSites();
    setupEventListeners();
});

function setupEventListeners() {
    // Toggle switches
    if (adsBlockerToggle) adsBlockerToggle.addEventListener('change', saveSettings);
    if (youtubeAdsBlockerToggle) youtubeAdsBlockerToggle.addEventListener('change', saveSettings);
    if (childLockToggle) childLockToggle.addEventListener('change', saveSettings);
    if (scamAlertToggle) scamAlertToggle.addEventListener('change', saveSettings);
    
    // Modal buttons
    if (siteBlockerConfig) siteBlockerConfig.addEventListener('click', () => showModal('siteBlockerModal'));
    if (pageLockConfig) pageLockConfig.addEventListener('click', () => showModal('pageLockModal'));
    
    // Close buttons
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            const modal = button.closest('.modal');
            if (modal) hideModal(modal.id);
        });
    });
    
    // Site blocker functionality
    if (addBlockedSiteBtn) addBlockedSiteBtn.addEventListener('click', addBlockedSite);
    if (siteToBlock) siteToBlock.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addBlockedSite();
    });
    
    // Page lock settings
    if (savePageLockSettings) savePageLockSettings.addEventListener('click', savePageLockSettingsHandler);
}

// Modal functions
function showModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function hideModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// Close modal when clicking outside
window.addEventListener('click', (event) => {
    if (event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
});

// Settings management
async function loadSettings() {
    const settings = await chrome.storage.sync.get([
        'adsBlockerEnabled',
        'youtubeAdsBlockerEnabled',
        'childLockEnabled',
        'scamAlertEnabled',
        'pageLockPasswordHash'
    ]);
    
    if (adsBlockerToggle) adsBlockerToggle.checked = settings.adsBlockerEnabled || false;
    if (youtubeAdsBlockerToggle) youtubeAdsBlockerToggle.checked = settings.youtubeAdsBlockerEnabled || false;
    if (childLockToggle) childLockToggle.checked = settings.childLockEnabled || false;
    if (scamAlertToggle) scamAlertToggle.checked = settings.scamAlertEnabled || false;
}

async function saveSettings() {
    const settings = {
        adsBlockerEnabled: adsBlockerToggle ? adsBlockerToggle.checked : false,
        youtubeAdsBlockerEnabled: youtubeAdsBlockerToggle ? youtubeAdsBlockerToggle.checked : false,
        childLockEnabled: childLockToggle ? childLockToggle.checked : false,
        scamAlertEnabled: scamAlertToggle ? scamAlertToggle.checked : false
    };
    
    await chrome.storage.sync.set(settings);
    
    // Send message to background script to update content scripts
    chrome.runtime.sendMessage({
        action: 'updateContentScripts',
        settings: settings
    });
}

// Site blocker functionality
async function loadBlockedSites() {
    const result = await chrome.storage.sync.get('blockedSites');
    const blockedSites = result.blockedSites || [];
    
    if (blockedSitesList) {
        blockedSitesList.innerHTML = '';
        blockedSites.forEach(site => {
            const siteItem = document.createElement('div');
            siteItem.className = 'blocked-site-item';
            siteItem.innerHTML = `
                <span>${site}</span>
                <button class="remove-site" data-site="${site}">×</button>
            `;
            blockedSitesList.appendChild(siteItem);
        });
        
        // Add event listeners to remove buttons
        document.querySelectorAll('.remove-site').forEach(button => {
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                removeBlockedSite(button.dataset.site);
            });
        });
    }
}

async function addBlockedSite() {
    const site = siteToBlock.value.trim();
    if (!site) return;
    
    const result = await chrome.storage.sync.get('blockedSites');
    const blockedSites = result.blockedSites || [];
    
    if (!blockedSites.includes(site)) {
        blockedSites.push(site);
        await chrome.storage.sync.set({ blockedSites });
        siteToBlock.value = '';
        loadBlockedSites();
    }
}

async function removeBlockedSite(site) {
    const result = await chrome.storage.sync.get('blockedSites');
    let blockedSites = result.blockedSites || [];
    
    blockedSites = blockedSites.filter(s => s !== site);
    await chrome.storage.sync.set({ blockedSites });
    loadBlockedSites();
}

// Page lock functionality
async function savePageLockSettingsHandler() {
    const password = pageLockPassword.value.trim();
    const confirmPassword = confirmPageLockPassword.value.trim();
    
    if (!password || password !== confirmPassword) {
        alert('Passwords do not match or are empty');
        return;
    }
    
    // In a real implementation, you would hash the password before storing it
    const passwordHash = await hashPassword(password);
    await chrome.storage.sync.set({ pageLockPasswordHash: passwordHash });
    
    alert('Page lock settings saved successfully');
    hideModal('pageLockModal');
    
    // Clear password fields
    pageLockPassword.value = '';
    confirmPageLockPassword.value = '';
}

// Simple password hashing (in a real app, use a proper hashing library)
async function hashPassword(password) {
    const msgBuffer = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Initialize the tools
initTools();

function initTools() {
    console.log('Qlyzer Tools initialized');
    
    // Check if we're on a page that should be blocked
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
            checkIfSiteShouldBeBlocked(tabs[0].url);
        }
    });
}

async function checkIfSiteShouldBeBlocked(url) {
    const result = await chrome.storage.sync.get(['blockedSites', 'childLockEnabled']);
    const blockedSites = result.blockedSites || [];
    const childLockEnabled = result.childLockEnabled || false;
    
    // Check if current URL matches any blocked site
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
    
    if (isBlocked || (childLockEnabled && isAdultContent(url))) {
        // In a real implementation, you would redirect to a block page
        console.log('Blocking access to:', url);
        // chrome.tabs.update({ url: chrome.runtime.getURL('blocked.html') });
    }
}

// Simple adult content detection (in a real app, use a more sophisticated solution)
function isAdultContent(url) {
    const adultKeywords = ['porn', 'adult', 'xxx', 'sex', 'nude', 'naked', 'nsfw'];
    return adultKeywords.some(keyword => url.toLowerCase().includes(keyword));
}
