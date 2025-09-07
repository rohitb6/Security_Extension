// Options page JavaScript for Qlyzer extension

document.addEventListener('DOMContentLoaded', function() {
    // Tab switching functionality
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            // Remove active class from all buttons and contents
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Add active class to clicked button and corresponding content
            button.classList.add('active');
            const tabId = button.getAttribute('data-tab') + '-tab';
            document.getElementById(tabId).classList.add('active');
            
            // Save the active tab to storage
            chrome.storage.local.set({ activeTab: button.getAttribute('data-tab') });
        });
    });
    
    // Load saved tab state
    chrome.storage.local.get(['activeTab'], function(result) {
        const activeTab = result.activeTab || 'general';
        document.querySelector(`.tab-button[data-tab="${activeTab}"]`).click();
    });
    
    // Load saved settings
    loadSettings();
    
    // Blocked sites functionality
    const blockedSitesList = document.getElementById('blockedSitesList');
    const addBlockedSiteBtn = document.getElementById('addBlockedSite');
    const newBlockedSiteInput = document.getElementById('newBlockedSite');
    
    // Load blocked sites
    function loadBlockedSites() {
        chrome.storage.sync.get(['blockedSites'], function(result) {
            const blockedSites = result.blockedSites || [];
            renderBlockedSites(blockedSites);
        });
    }
    
    // Render blocked sites list
    function renderBlockedSites(sites) {
        blockedSitesList.innerHTML = '';
        
        if (sites.length === 0) {
            const emptyMessage = document.createElement('li');
            emptyMessage.textContent = 'No sites blocked';
            emptyMessage.style.padding = '15px';
            emptyMessage.style.textAlign = 'center';
            emptyMessage.style.color = 'var(--text-secondary)';
            blockedSitesList.appendChild(emptyMessage);
            return;
        }
        
        sites.forEach((site, index) => {
            const listItem = document.createElement('li');
            listItem.className = 'site-item';
            
            const siteText = document.createElement('span');
            siteText.textContent = site;
            
            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-site';
            removeBtn.innerHTML = '&times;';
            removeBtn.title = 'Remove';
            removeBtn.addEventListener('click', () => removeBlockedSite(index));
            
            listItem.appendChild(siteText);
            listItem.appendChild(removeBtn);
            blockedSitesList.appendChild(listItem);
        });
    }
    
    // Add a new blocked site
    function addBlockedSite() {
        const site = newBlockedSiteInput.value.trim();
        if (!site) return;
        
        chrome.storage.sync.get(['blockedSites'], function(result) {
            const blockedSites = result.blockedSites || [];
            
            if (!blockedSites.includes(site)) {
                blockedSites.push(site);
                
                chrome.storage.sync.set({ blockedSites }, function() {
                    showAlert(`Added ${site} to blocked sites`, 'success');
                    newBlockedSiteInput.value = '';
                    loadBlockedSites();
                    
                    // Notify content scripts about the change
                    chrome.runtime.sendMessage({
                        action: 'updateSettings',
                        settings: { blockedSites }
                    });
                });
            } else {
                showAlert('This site is already blocked', 'error');
            }
        });
    }
    
    // Remove a blocked site
    function removeBlockedSite(index) {
        chrome.storage.sync.get(['blockedSites'], function(result) {
            const blockedSites = result.blockedSites || [];
            const removedSite = blockedSites[index];
            
            blockedSites.splice(index, 1);
            
            chrome.storage.sync.set({ blockedSites }, function() {
                showAlert(`Removed ${removedSite} from blocked sites`, 'success');
                loadBlockedSites();
                
                // Notify content scripts about the change
                chrome.runtime.sendMessage({
                    action: 'updateSettings',
                    settings: { blockedSites }
                });
            });
        });
    }
    
    // Event listeners for blocked sites
    addBlockedSiteBtn.addEventListener('click', addBlockedSite);
    newBlockedSiteInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            addBlockedSite();
        }
    });
    
    // Load settings from storage
    function loadSettings() {
        // General settings
        chrome.storage.sync.get(
            ['enableAnalytics', 'autoUpdate', 'theme', 'blockTrackers', 'httpsOnly', 'clearOnExit'],
            function(result) {
                // Set checkbox states
                document.getElementById('enableAnalytics').checked = result.enableAnalytics !== false;
                document.getElementById('autoUpdate').checked = result.autoUpdate !== false;
                document.getElementById('blockTrackers').checked = result.blockTrackers !== false;
                document.getElementById('httpsOnly').checked = result.httpsOnly !== false;
                document.getElementById('clearOnExit').checked = result.clearOnExit || false;
                
                // Set theme
                if (result.theme) {
                    document.getElementById('theme').value = result.theme;
                }
            }
        );
        
        // Load blocked sites
        loadBlockedSites();
    }
    
    // Save settings
    function saveSettings() {
        const settings = {
            enableAnalytics: document.getElementById('enableAnalytics').checked,
            autoUpdate: document.getElementById('autoUpdate').checked,
            theme: document.getElementById('theme').value,
            blockTrackers: document.getElementById('blockTrackers').checked,
            httpsOnly: document.getElementById('httpsOnly').checked,
            clearOnExit: document.getElementById('clearOnExit').checked
        };
        
        chrome.storage.sync.set(settings, function() {
            showAlert('Settings saved successfully', 'success');
            
            // Notify content scripts about the change
            chrome.runtime.sendMessage({
                action: 'updateSettings',
                settings: settings
            });
            
            // Apply theme
            applyTheme(settings.theme);
        });
    }
    
    // Apply theme
    function applyTheme(theme) {
        if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.setAttribute('data-theme', 'light');
        }
    }
    
    // Show alert message
    function showAlert(message, type = 'success') {
        const alert = document.getElementById('saveAlert');
        alert.textContent = message;
        alert.className = `alert alert-${type}`;
        alert.style.display = 'block';
        
        setTimeout(() => {
            alert.style.display = 'none';
        }, 3000);
    }
    
    // Save settings when any setting changes
    const settingsInputs = document.querySelectorAll('input[type="checkbox"], select');
    settingsInputs.forEach(input => {
        input.addEventListener('change', saveSettings);
    });
    
    // Check for updates button
    document.getElementById('checkForUpdates').addEventListener('click', function() {
        showAlert('Checking for updates...', 'info');
        // In a real extension, you would check for updates here
        setTimeout(() => {
            showAlert('You are using the latest version', 'success');
        }, 1500);
    });
    
    // View changelog button
    document.getElementById('viewChangelog').addEventListener('click', function() {
        // In a real extension, you would open a changelog page
        showAlert('Opening changelog...', 'info');
    });
    
    // Help center link
    document.getElementById('helpCenter').addEventListener('click', function(e) {
        e.preventDefault();
        // In a real extension, you would open the help center
        showAlert('Opening help center...', 'info');
    });
    
    // Listen for system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
        chrome.storage.sync.get(['theme'], function(result) {
            if (result.theme === 'system') {
                applyTheme('system');
            }
        });
    });
});
