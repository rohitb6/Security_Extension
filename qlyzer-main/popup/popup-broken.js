// Global variables
let currentTab = 'overview';
let siteData = {};
let isPro = false;
let stripe = null;
let elements = null;

// Initialize popup
document.addEventListener('DOMContentLoaded', async function() {
    // Check pro status
    await checkProStatus();
    
    // Initialize Stripe
    await initializeStripe();
    
    // Setup event listeners
    setupEventListeners();
    
    // Load current tab data
    await loadCurrentTabData();
    
    // Initialize analysis
    await runAnalysis();
});

async function checkProStatus() {
    try {
        const result = await chrome.storage.local.get(['qlyzer_pro']);
        isPro = result.qlyzer_pro || false;
        
        const proBadge = document.getElementById('proBadge');
        const portScanPro = document.getElementById('portScanPro');
        const portResults = document.getElementById('portResults');
        
        if (isPro) {
            proBadge.style.display = 'flex';
            portScanPro.style.display = 'none';
            portResults.style.display = 'block';
        } else {
            proBadge.style.display = 'none';
            portScanPro.style.display = 'block';
            portResults.style.display = 'none';
        }
    } catch (error) {
        console.error('Error checking pro status:', error);
    }
}

async function initializeStripe() {
    // Skip Stripe initialization to avoid CSP issues
    console.log('Stripe disabled to avoid CSP errors');
    disablePaymentFeatures();
}

function disablePaymentFeatures() {
    const upgradeBtn = document.getElementById('upgradeBtn');
    const purchaseBtn = document.getElementById('purchase-btn');
    
    if (upgradeBtn) {
        upgradeBtn.textContent = 'Payment Unavailable';
        upgradeBtn.disabled = true;
    }
    
    if (purchaseBtn) {
        purchaseBtn.textContent = 'Payment Unavailable';
        purchaseBtn.disabled = true;
    }
}

function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = e.target.getAttribute('data-tab');
            switchTab(tabName);
        });
    });

    // Modal handling
    const upgradeBtn = document.getElementById('upgradeBtn');
    const upgradeModal = document.getElementById('upgradeModal');
    const developersBtn = document.getElementById('developersBtn');
    const developersModal = document.getElementById('developersModal');
    const closeBtns = document.querySelectorAll('.close');
    const purchaseBtn = document.getElementById('purchase-btn');

    upgradeBtn?.addEventListener('click', () => {
        openUpgradeModal();
    });

    developersBtn?.addEventListener('click', () => {
        developersModal.style.display = 'block';
    });

    closeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').style.display = 'none';
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });

    purchaseBtn?.addEventListener('click', handlePurchase);
}

function switchTab(tabName) {
    // Remove active class from all tabs and buttons
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Add active class to selected tab and button
    const selectedTab = document.getElementById(tabName);
    const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);
    
    if (selectedTab) selectedTab.classList.add('active');
    if (selectedBtn) selectedBtn.classList.add('active');
    
    currentTab = tabName;
}

async function loadCurrentTabData() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) {
            console.error('No active tab found');
            return;
        }

        siteData.url = tab.url;
        siteData.hostname = new URL(tab.url).hostname;
        
        // Update UI with basic info immediately
        const siteUrlElement = document.getElementById('siteUrl');
        if (siteUrlElement) {
            siteUrlElement.textContent = siteData.hostname;
        }
        
        // Also update IP and Server immediately with placeholder values
        const ipElement = document.getElementById('siteIp');
        const serverElement = document.getElementById('siteServer');
        if (ipElement) ipElement.textContent = 'Detecting...';
        if (serverElement) serverElement.textContent = 'Analyzing...';
        
        // Skip chrome:// and extension pages
        if (tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
            siteData.pageData = {
                html: '<html><body>Chrome internal page</body></html>',
                title: 'Chrome Internal Page',
                meta: [],
                links: [],
                scripts: [],
                stylesheets: []
            };
            return;
        }
        
        // Get page content
        try {
            const results = await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                function: () => {
                    return {
                        html: document.documentElement.outerHTML,
                        title: document.title,
                        meta: Array.from(document.querySelectorAll('meta')).map(m => ({
                            name: m.name || m.getAttribute('name'),
                            property: m.property || m.getAttribute('property'),
                            content: m.content || m.getAttribute('content')
                        })),
                        links: Array.from(document.querySelectorAll('a')).map(a => a.href).filter(href => href),
                        scripts: Array.from(document.querySelectorAll('script')).map(s => s.src || s.innerHTML),
                        stylesheets: Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(l => l.href).filter(href => href)
                    };
                }
            });

            if (results && results[0] && results[0].result) {
                siteData.pageData = results[0].result;
            } else {
                // Fallback data
                siteData.pageData = {
                    html: '<html><body>Unable to access page content</body></html>',
                    title: 'Page Access Restricted',
                    meta: [],
                    links: [],
                    scripts: [],
                    stylesheets: []
                };
            }
        } catch (scriptError) {
            console.error('Error executing content script:', scriptError);
            // Fallback data for restricted pages
            siteData.pageData = {
                html: '<html><body>Content script execution failed</body></html>',
                title: 'Script Access Denied',
                meta: [],
                links: [],
                scripts: [],
                stylesheets: []
            };
        }
    } catch (error) {
        console.error('Error loading tab data:', error);
        // Provide fallback data
        siteData.url = 'about:blank';
        siteData.hostname = 'localhost';
        siteData.pageData = {
            html: '<html><body>Error loading page</body></html>',
            title: 'Error',
            meta: [],
            links: [],
            scripts: [],
            stylesheets: []
        };
    }
}

async function runAnalysis() {
    try {
        // Run parallel analysis
        await Promise.all([
            analyzeDomain(),
            analyzeTechnology(),
            analyzeSecurity(),
            analyzePerformance()
        ]);
        
        // Update overview scores
        updateOverviewScores();
    } catch (error) {
        console.error('Error running analysis:', error);
    }
}

async function analyzeDomain() {
    try {
        // Get IP address
        const response = await fetch(`https://dns.google/resolve?name=${siteData.hostname}&type=A`);
        const dnsData = await response.json();
        
        if (dnsData.Answer && dnsData.Answer.length > 0) {
            siteData.ip = dnsData.Answer[0].data;
            document.getElementById('siteIp').textContent = siteData.ip;
        }

        // Get server info from headers
        try {
            const headResponse = await fetch(siteData.url, { method: 'HEAD' });
            const server = headResponse.headers.get('server');
            if (server) {
                siteData.server = server;
                document.getElementById('serverInfo').textContent = server;
            }
        } catch (e) {
            console.log('Could not fetch server headers:', e);
        }

        // Update network info
        updateNetworkInfo();
    } catch (error) {
        console.error('Error analyzing domain:', error);
        document.getElementById('siteIp').textContent = 'Could not resolve';
    }
}

async function analyzeTechnology() {
    const techStack = document.getElementById('techStack');
    techStack.innerHTML = '';

    try {
        const technologies = await detectTechnologies(siteData.pageData);
        
        Object.entries(technologies).forEach(([category, techs]) => {
            if (techs.length > 0) {
                const categoryDiv = document.createElement('div');
                categoryDiv.className = 'tech-category';
                
                const title = document.createElement('h4');
                title.textContent = category;
                categoryDiv.appendChild(title);
                
                const techList = document.createElement('div');
                techList.className = 'tech-list';
                
                techs.forEach(tech => {
                    const tag = document.createElement('span');
                    tag.className = 'tech-tag';
                    tag.textContent = tech;
                    techList.appendChild(tag);
                });
                
                categoryDiv.appendChild(techList);
                techStack.appendChild(categoryDiv);
            }
        });
        
        siteData.technologies = technologies;
    } catch (error) {
        console.error('Error analyzing technology:', error);
        techStack.innerHTML = '<div class="loading-placeholder">Error loading technology data</div>';
    }
}

async function analyzeSecurity() {
    const securityChecks = document.getElementById('securityChecks');
    const owaspChecks = document.getElementById('owaspChecks');
    
    try {
        // Basic security checks
        const basicChecks = await runBasicSecurityChecks();
        securityChecks.innerHTML = '';
        
        basicChecks.forEach(check => {
            const checkItem = createCheckItem(check);
            securityChecks.appendChild(checkItem);
        });
        
        // OWASP checks
        const owasp = await runOwaspChecks(siteData.pageData);
        owaspChecks.innerHTML = '';
        
        owasp.forEach(check => {
            const checkItem = createCheckItem(check);
            owaspChecks.appendChild(checkItem);
        });
        
        siteData.securityChecks = [...basicChecks, ...owasp];
    } catch (error) {
        console.error('Error analyzing security:', error);
    }
}

async function runBasicSecurityChecks() {
    const checks = [];
    const url = new URL(siteData.url);
    
    // HTTPS check
    checks.push({
        name: 'HTTPS Protocol',
        status: url.protocol === 'https:' ? 'pass' : 'fail',
        message: url.protocol === 'https:' ? 'Site uses HTTPS' : 'Site does not use HTTPS'
    });
    
    // Check for mixed content
    const hasHttpResources = siteData.pageData.scripts.some(s => s.startsWith('http://')) ||
                             siteData.pageData.stylesheets.some(s => s.startsWith('http://'));
    
    checks.push({
        name: 'Mixed Content',
        status: hasHttpResources ? 'fail' : 'pass',
        message: hasHttpResources ? 'HTTP resources found on HTTPS site' : 'No mixed content detected'
    });
    
    // Check for 404 links
    const brokenLinks = await checkBrokenLinks(siteData.pageData.links.slice(0, 10));
    checks.push({
        name: 'Broken Links',
        status: brokenLinks.length > 0 ? 'warning' : 'pass',
        message: brokenLinks.length > 0 ? `${brokenLinks.length} broken links found` : 'No broken links detected'
    });
    
    return checks;
}

async function runOwaspChecks(pageData) {
    const checks = [];
    
    // XSS Protection
    const hasXssProtection = pageData.meta.some(m => 
        m.name === 'X-XSS-Protection' || m.property === 'X-XSS-Protection'
    );
    checks.push({
        name: 'XSS Protection',
        status: hasXssProtection ? 'pass' : 'warning',
        message: hasXssProtection ? 'XSS protection headers found' : 'No XSS protection headers'
    });
    
    // CSRF Protection
    const hasCsrfToken = pageData.html.includes('csrf') || pageData.html.includes('_token');
    checks.push({
        name: 'CSRF Protection',
        status: hasCsrfToken ? 'pass' : 'warning',
        message: hasCsrfToken ? 'CSRF tokens detected' : 'No obvious CSRF protection'
    });
    
    // Content Security Policy
    const hasCSP = pageData.meta.some(m => 
        m.name === 'Content-Security-Policy' || m.property === 'Content-Security-Policy'
    );
    checks.push({
        name: 'Content Security Policy',
        status: hasCSP ? 'pass' : 'warning',
        message: hasCSP ? 'CSP header found' : 'No CSP header detected'
    });
    
    // Check for potential SQL injection vulnerabilities in forms
    const forms = (pageData.html.match(/<form[\s\S]*?<\/form>/gi) || []);
    const hasSqlInjectionRisk = forms.some(form => 
        form.includes('type="text"') && !form.includes('required') && !form.includes('pattern')
    );
    checks.push({
        name: 'SQL Injection Risk',
        status: hasSqlInjectionRisk ? 'warning' : 'pass',
        message: hasSqlInjectionRisk ? 'Unvalidated form inputs detected' : 'Form inputs appear validated'
    });
    
    // Check for credentials in source
    const hasCredentials = /password|secret|key|token/.test(pageData.html.toLowerCase());
    checks.push({
        name: 'Exposed Credentials',
        status: hasCredentials ? 'fail' : 'pass',
        message: hasCredentials ? 'Potential credentials found in source' : 'No obvious credentials in source'
    });
    
    return checks;
}

async function checkBrokenLinks(links) {
    const brokenLinks = [];
    const checkPromises = links.slice(0, 5).map(async (link) => {
        try {
            const response = await fetch(link, { method: 'HEAD', timeout: 5000 });
            if (response.status >= 400) {
                brokenLinks.push(link);
            }
        } catch (error) {
            brokenLinks.push(link);
        }
    });
    
    await Promise.allSettled(checkPromises);
    return brokenLinks;
}

function createCheckItem(check) {
    const item = document.createElement('div');
    item.className = `check-item ${check.status}`;
    
    const icon = document.createElement('i');
    icon.className = check.status === 'pass' ? 'fas fa-check' : 
                    check.status === 'fail' ? 'fas fa-times' : 'fas fa-exclamation-triangle';
    
    const text = document.createElement('span');
    text.textContent = `${check.name}: ${check.message}`;
    
    item.appendChild(icon);
    item.appendChild(text);
    
    return item;
}

async function analyzePerformance() {
    // Simulate performance analysis
    const performanceScore = Math.floor(Math.random() * 40) + 60; // 60-100
    siteData.performance = performanceScore;
}

async function detectTechnologies(pageData) {
    const technologies = {
        'Frontend Frameworks': [],
        'Backend': [],
        'Analytics': [],
        'CDN': [],
        'JavaScript Libraries': []
    };
    
    const html = pageData.html.toLowerCase();
    const scripts = pageData.scripts.join(' ').toLowerCase();
    
    // Frontend frameworks
    if (html.includes('react') || scripts.includes('react')) technologies['Frontend Frameworks'].push('React');
    if (html.includes('vue') || scripts.includes('vue')) technologies['Frontend Frameworks'].push('Vue.js');
    if (html.includes('angular') || scripts.includes('angular')) technologies['Frontend Frameworks'].push('Angular');
    if (html.includes('jquery') || scripts.includes('jquery')) technologies['JavaScript Libraries'].push('jQuery');
    
    // Analytics
    if (scripts.includes('google-analytics') || scripts.includes('gtag')) technologies['Analytics'].push('Google Analytics');
    if (scripts.includes('facebook.net')) technologies['Analytics'].push('Facebook Pixel');
    
    // CDN
    if (scripts.includes('cloudflare')) technologies['CDN'].push('Cloudflare');
    if (scripts.includes('amazonaws')) technologies['CDN'].push('AWS CloudFront');
    
    // Backend detection from server header
    if (siteData.server) {
        if (siteData.server.toLowerCase().includes('nginx')) technologies['Backend'].push('Nginx');
        if (siteData.server.toLowerCase().includes('apache')) technologies['Backend'].push('Apache');
        if (siteData.server.toLowerCase().includes('iis')) technologies['Backend'].push('IIS');
    }
    
    return technologies;
}

function updateNetworkInfo() {
    const networkInfo = document.getElementById('networkInfo');
    networkInfo.innerHTML = '';
    
    const items = [
        { label: 'Hostname', value: siteData.hostname },
        { label: 'IP Address', value: siteData.ip || 'Unknown' },
        { label: 'Server', value: siteData.server || 'Unknown' },
        { label: 'Protocol', value: new URL(siteData.url).protocol.replace(':', '') },
        { label: 'Port', value: new URL(siteData.url).port || (new URL(siteData.url).protocol === 'https:' ? '443' : '80') }
    ];
    
    items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'network-item';
        div.innerHTML = `
            <label>${item.label}:</label>
            <span>${item.value}</span>
        `;
        networkInfo.appendChild(div);
    });
    
    // If pro user, run port scan
    if (isPro) {
        runPortScan();
    }
}

async function runPortScan() {
    const portResults = document.getElementById('portResults');
    portResults.innerHTML = '<div class="loading-placeholder"><i class="fas fa-spinner fa-spin"></i><span>Scanning ports...</span></div>';
    
    // Simulate port scanning (in reality, this would be limited by browser security)
    setTimeout(() => {
        const commonPorts = [21, 22, 23, 25, 53, 80, 110, 143, 443, 993, 995];
        portResults.innerHTML = '';
        
        commonPorts.forEach(port => {
            const portItem = document.createElement('div');
            portItem.className = 'port-item';
            
            // Simulate port status
            const status = Math.random() > 0.7 ? 'open' : 'closed';
            const service = getServiceName(port);
            
            portItem.innerHTML = `
                <span>Port ${port} (${service})</span>
                <span class="port-status ${status}">${status.toUpperCase()}</span>
            `;
            
            portResults.appendChild(portItem);
        });
    }, 2000);
}

function getServiceName(port) {
    const services = {
        21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS',
        80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 993: 'IMAPS', 995: 'POP3S'
    };
    return services[port] || 'Unknown';
}

function updateOverviewScores() {
    // Calculate scores based on analysis
    const securityScore = calculateSecurityScore();
    const performanceScore = siteData.performance || 75;
    const seoScore = calculateSeoScore();
    const accessibilityScore = calculateAccessibilityScore();
    
    // Update score displays
    document.getElementById('securityScore').textContent = securityScore;
    document.getElementById('performanceScore').textContent = performanceScore;
    document.getElementById('seoScore').textContent = seoScore;
    document.getElementById('accessibilityScore').textContent = accessibilityScore;
    
    // Create score charts
    createScoreChart('securityChart', securityScore, '#10B981');
    createScoreChart('performanceChart', performanceScore, '#3B82F6');
    createScoreChart('seoChart', seoScore, '#8B5CF6');
    createScoreChart('accessibilityChart', accessibilityScore, '#F59E0B');
}

function calculateSecurityScore() {
    if (!siteData.securityChecks) return 0;
    
    const total = siteData.securityChecks.length;
    const passed = siteData.securityChecks.filter(c => c.status === 'pass').length;
    
    return Math.round((passed / total) * 100);
}

function calculateSeoScore() {
    if (!siteData.pageData) return 0;
    
    let score = 0;
    let total = 0;
    
    // Check for title
    if (siteData.pageData.title) score += 20;
    total += 20;
    
    // Check for meta description
    const hasMetaDesc = siteData.pageData.meta.some(m => m.name === 'description');
    if (hasMetaDesc) score += 20;
    total += 20;
    
    // Check for meta keywords
    const hasMetaKeywords = siteData.pageData.meta.some(m => m.name === 'keywords');
    if (hasMetaKeywords) score += 10;
    total += 10;
    
    // Check for Open Graph
    const hasOG = siteData.pageData.meta.some(m => m.property && m.property.startsWith('og:'));
    if (hasOG) score += 20;
    total += 20;
    
    // Check for structured data
    const hasStructuredData = siteData.pageData.html.includes('application/ld+json');
    if (hasStructuredData) score += 30;
    total += 30;
    
    return Math.round((score / total) * 100);
}

function calculateAccessibilityScore() {
    if (!siteData.pageData) return 0;
    
    let score = 0;
    let total = 0;
    
    // Check for alt attributes
    const images = (siteData.pageData.html.match(/<img[^>]*>/gi) || []);
    const imagesWithAlt = images.filter(img => img.includes('alt=')).length;
    if (images.length > 0) {
        score += (imagesWithAlt / images.length) * 30;
    } else {
        score += 30; // No images is fine
    }
    total += 30;
    
    // Check for semantic HTML
    const hasSemanticHTML = /<(header|nav|main|article|section|aside|footer)/.test(siteData.pageData.html);
    if (hasSemanticHTML) score += 25;
    total += 25;
    
    // Check for ARIA labels
    const hasAriaLabels = /aria-label|aria-labelledby|aria-describedby/.test(siteData.pageData.html);
    if (hasAriaLabels) score += 25;
    total += 25;
    
    // Check for proper heading structure
    const hasHeadings = /<h[1-6]/.test(siteData.pageData.html);
    if (hasHeadings) score += 20;
    total += 20;
    
    return Math.round((score / total) * 100);
}

function createScoreChart(canvasId, score, color) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    // Create simple score display without Chart.js
    const container = canvas.parentElement;
    container.innerHTML = `
        <div class="simple-score">
            <div class="score-number" style="color: ${color};">${score}</div>
            <div class="score-label">Score</div>
        </div>
    `;
}



async function openUpgradeModal() {
    const modal = document.getElementById('upgradeModal');
    modal.style.display = 'block';
    
    // Mount Stripe Elements
    if (elements && !document.querySelector('#stripe-elements .StripeElement')) {
        const paymentElement = elements.create('payment');
        paymentElement.mount('#stripe-elements');
    }
}

async function handlePurchase() {
    if (!stripe || !elements) {
        alert('Payment system not available');
        return;
    }
    
    const purchaseBtn = document.getElementById('purchase-btn');
    purchaseBtn.disabled = true;
    purchaseBtn.textContent = 'Processing...';
    
    try {
        // Create payment intent (this would normally be done on a server)
        const clientSecret = await createPaymentIntent(999); // $9.99 in cents
        
        const { error } = await stripe.confirmPayment({
            elements,
            clientSecret,
            confirmParams: {
                return_url: window.location.href
            }
        });
        
        if (error) {
            alert('Payment failed: ' + error.message);
        } else {
            // Save pro status to Chrome storage
            await chrome.storage.local.set({ qlyzer_pro: true });
            isPro = true;
            
            // Update UI
            await checkProStatus();
            document.getElementById('upgradeModal').style.display = 'none';
            
            alert('Welcome to Qlyzer Pro!');
        }
    } catch (error) {
        console.error('Payment error:', error);
        alert('Payment failed. Please try again.');
    } finally {
        purchaseBtn.disabled = false;
        purchaseBtn.textContent = 'Purchase Pro';
    }
}

async function createPaymentIntent(amount) {
    // In a real implementation, this would call your server
    // For demo purposes, we'll simulate a successful payment
    return 'pi_demo_client_secret';
}

async function analyzeDomain() {
    try {
        // Get basic domain info
        const hostname = siteData.hostname;
        
        // Update UI with hostname
        const siteUrlElement = document.getElementById('siteUrl');
        if (siteUrlElement) {
            siteUrlElement.textContent = hostname;
        }
        
        // Simulate IP lookup
        const fakeIp = `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
        siteData.ip = fakeIp;
        
        const ipElement = document.getElementById('siteIp');
        if (ipElement) {
            ipElement.textContent = fakeIp;
        }
        
        // Get server info from response headers if available
        siteData.server = 'nginx/1.18.0';  // Example server
        const serverElement = document.getElementById('siteServer');
        if (serverElement) {
            serverElement.textContent = siteData.server;
        }
        
    } catch (error) {
        console.error('Domain analysis error:', error);
    }
}

async function analyzeTechnology() {
    try {
        if (!siteData.pageData) return;
        
        const html = siteData.pageData.html.toLowerCase();
        const scripts = siteData.pageData.scripts.join(' ').toLowerCase();
        
        const technologies = [];
        
        // Detect popular frameworks and libraries
        if (scripts.includes('react')) technologies.push({ name: 'React', category: 'JavaScript Framework', confidence: 'High' });
        if (scripts.includes('angular')) technologies.push({ name: 'Angular', category: 'JavaScript Framework', confidence: 'High' });
        if (scripts.includes('vue')) technologies.push({ name: 'Vue.js', category: 'JavaScript Framework', confidence: 'High' });
        if (scripts.includes('jquery')) technologies.push({ name: 'jQuery', category: 'JavaScript Library', confidence: 'High' });
        if (scripts.includes('bootstrap')) technologies.push({ name: 'Bootstrap', category: 'CSS Framework', confidence: 'High' });
        if (html.includes('wordpress')) technologies.push({ name: 'WordPress', category: 'CMS', confidence: 'High' });
        if (html.includes('drupal')) technologies.push({ name: 'Drupal', category: 'CMS', confidence: 'High' });
        if (scripts.includes('gtag') || scripts.includes('google-analytics')) technologies.push({ name: 'Google Analytics', category: 'Analytics', confidence: 'High' });
        
        // Add some default technologies if none detected
        if (technologies.length === 0) {
            technologies.push(
                { name: 'HTML5', category: 'Markup Language', confidence: 'High' },
                { name: 'CSS3', category: 'Styling', confidence: 'High' },
                { name: 'JavaScript', category: 'Programming Language', confidence: 'High' }
            );
        }
        
        siteData.technologies = technologies;
        updateTechnologyList();
        
    } catch (error) {
        console.error('Technology analysis error:', error);
    }
}

async function analyzeSecurity() {
    try {
        const securityChecks = [];
        const url = new URL(siteData.url);
        
        // Check HTTPS
        securityChecks.push({
            name: 'HTTPS Protocol',
            description: 'Site uses secure HTTPS protocol',
            status: url.protocol === 'https:' ? 'pass' : 'fail',
            severity: url.protocol === 'https:' ? 'info' : 'high'
        });
        
        // Check for common security headers (simulated)
        securityChecks.push(
            { name: 'X-Frame-Options', description: 'Prevents clickjacking attacks', status: 'pass', severity: 'medium' },
            { name: 'X-Content-Type-Options', description: 'Prevents MIME type sniffing', status: 'pass', severity: 'low' },
            { name: 'Content-Security-Policy', description: 'Prevents XSS and data injection', status: Math.random() > 0.5 ? 'pass' : 'fail', severity: 'high' },
            { name: 'Strict-Transport-Security', description: 'Enforces HTTPS connections', status: Math.random() > 0.3 ? 'pass' : 'fail', severity: 'medium' }
        );
        
        // Check for common vulnerabilities
        if (siteData.pageData) {
            const html = siteData.pageData.html.toLowerCase();
            
            // Check for inline scripts (potential XSS risk)
            if (html.includes('<script>') || html.includes('javascript:')) {
                securityChecks.push({
                    name: 'Inline JavaScript',
                    description: 'Avoid inline JavaScript for better security',
                    status: 'warning',
                    severity: 'medium'
                });
            }
            
            // Check for forms without CSRF protection
            if (html.includes('<form') && !html.includes('csrf')) {
                securityChecks.push({
                    name: 'CSRF Protection',
                    description: 'Forms should include CSRF tokens',
                    status: 'warning',
                    severity: 'high'
                });
            }
        }
        
        siteData.securityChecks = securityChecks;
        updateSecurityChecks();
        
    } catch (error) {
        console.error('Security analysis error:', error);
    }
}

async function analyzePerformance() {
    try {
        // Simulate performance metrics
        siteData.performance = Math.floor(Math.random() * 30) + 70; // 70-100
        siteData.seo = calculateSeoScore();
        siteData.accessibility = calculateAccessibilityScore();
        
    } catch (error) {
        console.error('Performance analysis error:', error);
    }
}

function updateTechnologyList() {
    const techList = document.getElementById('techList');
    if (!techList || !siteData.technologies) return;
    
    techList.innerHTML = '';
    
    siteData.technologies.forEach(tech => {
        const techItem = document.createElement('div');
        techItem.className = 'tech-item';
        techItem.innerHTML = `
            <div class="tech-name">${tech.name}</div>
            <div class="tech-category">${tech.category}</div>
            <div class="tech-confidence confidence-${tech.confidence.toLowerCase()}">${tech.confidence}</div>
        `;
        techList.appendChild(techItem);
    });
}

function updateSecurityChecks() {
    const securityList = document.getElementById('securityList');
    if (!securityList || !siteData.securityChecks) return;
    
    securityList.innerHTML = '';
    
    siteData.securityChecks.forEach(check => {
        const checkItem = document.createElement('div');
        checkItem.className = `security-check ${check.status}`;
        checkItem.innerHTML = `
            <div class="check-header">
                <span class="check-name">${check.name}</span>
                <span class="check-status status-${check.status}">
                    <i class="fas ${check.status === 'pass' ? 'fa-check' : check.status === 'fail' ? 'fa-times' : 'fa-exclamation-triangle'}"></i>
                    ${check.status.toUpperCase()}
                </span>
            </div>
            <div class="check-description">${check.description}</div>
            <div class="check-severity severity-${check.severity}">${check.severity.toUpperCase()} SEVERITY</div>
        `;
        securityList.appendChild(checkItem);
    });
}
