// Content script for Qlyzer extension
// This script runs on every page to gather information

(function() {
    'use strict';
    
    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'getPageData') {
            sendResponse(collectPageData());
        } else if (request.action === 'runSecurityScan') {
            sendResponse(runSecurityScan());
        } else if (request.action === 'detectTechnologies') {
            sendResponse(detectTechnologies());
        }
    });
    
    function collectPageData() {
        return {
            url: window.location.href,
            hostname: window.location.hostname,
            title: document.title,
            html: document.documentElement.outerHTML,
            meta: Array.from(document.querySelectorAll('meta')).map(meta => ({
                name: meta.getAttribute('name'),
                property: meta.getAttribute('property'),
                content: meta.getAttribute('content'),
                httpEquiv: meta.getAttribute('http-equiv')
            })),
            links: Array.from(document.querySelectorAll('a[href]')).map(link => ({
                href: link.href,
                text: link.textContent.trim(),
                rel: link.rel,
                target: link.target
            })),
            images: Array.from(document.querySelectorAll('img')).map(img => ({
                src: img.src,
                alt: img.alt,
                title: img.title,
                width: img.width,
                height: img.height
            })),
            scripts: Array.from(document.querySelectorAll('script')).map(script => ({
                src: script.src,
                inline: !script.src,
                content: script.src ? null : script.textContent,
                type: script.type,
                async: script.async,
                defer: script.defer
            })),
            stylesheets: Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(link => ({
                href: link.href,
                media: link.media,
                type: link.type
            })),
            forms: Array.from(document.querySelectorAll('form')).map(form => ({
                action: form.action,
                method: form.method,
                enctype: form.enctype,
                inputs: Array.from(form.querySelectorAll('input')).map(input => ({
                    type: input.type,
                    name: input.name,
                    required: input.required,
                    pattern: input.pattern
                }))
            })),
            headers: getResponseHeaders(),
            cookies: getCookies(),
            localStorage: getLocalStorage(),
            sessionStorage: getSessionStorage()
        };
    }
    
    function runSecurityScan() {
        const results = [];
        
        // Check for HTTPS
        results.push({
            category: 'transport',
            name: 'HTTPS Usage',
            status: window.location.protocol === 'https:' ? 'pass' : 'fail',
            message: window.location.protocol === 'https:' ? 'Site uses HTTPS' : 'Site does not use HTTPS',
            severity: window.location.protocol === 'https:' ? 'info' : 'high'
        });
        
        // Check for mixed content
        const mixedContent = checkMixedContent();
        results.push({
            category: 'transport',
            name: 'Mixed Content',
            status: mixedContent.length === 0 ? 'pass' : 'fail',
            message: mixedContent.length === 0 ? 'No mixed content detected' : `${mixedContent.length} mixed content resources found`,
            severity: mixedContent.length === 0 ? 'info' : 'medium',
            details: mixedContent
        });
        
        // Check for XSS protection
        const xssProtection = checkXSSProtection();
        results.push(xssProtection);
        
        // Check for CSRF protection
        const csrfProtection = checkCSRFProtection();
        results.push(csrfProtection);
        
        // Check for content security policy
        const csp = checkContentSecurityPolicy();
        results.push(csp);
        
        // Check for exposed sensitive data
        const sensitiveData = checkSensitiveData();
        results.push(sensitiveData);
        
        // Check form security
        const formSecurity = checkFormSecurity();
        results.push(...formSecurity);
        
        // Check for clickjacking protection
        const clickjacking = checkClickjackingProtection();
        results.push(clickjacking);
        
        return results;
    }
    
    function checkMixedContent() {
        const mixedContent = [];
        
        if (window.location.protocol === 'https:') {
            // Check scripts
            document.querySelectorAll('script[src]').forEach(script => {
                if (script.src.startsWith('http://')) {
                    mixedContent.push({ type: 'script', url: script.src });
                }
            });
            
            // Check stylesheets
            document.querySelectorAll('link[href]').forEach(link => {
                if (link.href.startsWith('http://')) {
                    mixedContent.push({ type: 'stylesheet', url: link.href });
                }
            });
            
            // Check images
            document.querySelectorAll('img[src]').forEach(img => {
                if (img.src.startsWith('http://')) {
                    mixedContent.push({ type: 'image', url: img.src });
                }
            });
        }
        
        return mixedContent;
    }
    
    function checkXSSProtection() {
        const xssHeader = getMetaByName('X-XSS-Protection') || getMetaByHttpEquiv('X-XSS-Protection');
        const hasProtection = xssHeader && xssHeader.content;
        
        return {
            category: 'xss',
            name: 'XSS Protection',
            status: hasProtection ? 'pass' : 'warning',
            message: hasProtection ? 'XSS protection header found' : 'No XSS protection header found',
            severity: hasProtection ? 'info' : 'medium'
        };
    }
    
    function checkCSRFProtection() {
        const forms = document.querySelectorAll('form');
        let hasCSRFProtection = false;
        
        forms.forEach(form => {
            const inputs = form.querySelectorAll('input[type="hidden"]');
            inputs.forEach(input => {
                if (input.name && (input.name.includes('csrf') || input.name.includes('token') || input.name === '_token')) {
                    hasCSRFProtection = true;
                }
            });
        });
        
        return {
            category: 'csrf',
            name: 'CSRF Protection',
            status: hasCSRFProtection ? 'pass' : 'warning',
            message: hasCSRFProtection ? 'CSRF protection tokens found' : 'No obvious CSRF protection found',
            severity: hasCSRFProtection ? 'info' : 'medium'
        };
    }
    
    function checkContentSecurityPolicy() {
        const cspMeta = getMetaByHttpEquiv('Content-Security-Policy');
        const hasCSP = cspMeta && cspMeta.content;
        
        return {
            category: 'csp',
            name: 'Content Security Policy',
            status: hasCSP ? 'pass' : 'warning',
            message: hasCSP ? 'CSP header found' : 'No CSP header found',
            severity: hasCSP ? 'info' : 'medium',
            details: hasCSP ? cspMeta.content : null
        };
    }
    
    function checkSensitiveData() {
        const html = document.documentElement.innerHTML.toLowerCase();
        const sensitivePatterns = [
            /password\s*[:=]\s*['"]\w+['"]/gi,
            /api[-_]?key\s*[:=]\s*['"]\w+['"]/gi,
            /secret\s*[:=]\s*['"]\w+['"]/gi,
            /token\s*[:=]\s*['"]\w+['"]/gi,
            /private[-_]?key/gi
        ];
        
        const findings = [];
        sensitivePatterns.forEach((pattern, index) => {
            const matches = html.match(pattern);
            if (matches) {
                findings.push(...matches);
            }
        });
        
        return {
            category: 'sensitive_data',
            name: 'Exposed Sensitive Data',
            status: findings.length === 0 ? 'pass' : 'fail',
            message: findings.length === 0 ? 'No obvious sensitive data exposed' : `${findings.length} potential sensitive data exposures found`,
            severity: findings.length === 0 ? 'info' : 'high',
            details: findings.slice(0, 5) // Limit to first 5 findings
        };
    }
    
    function checkFormSecurity() {
        const results = [];
        const forms = document.querySelectorAll('form');
        
        forms.forEach((form, index) => {
            const isHttps = window.location.protocol === 'https:';
            const hasPasswordField = form.querySelector('input[type="password"]');
            const isSecureSubmission = !form.action || form.action.startsWith('https://') || form.action.startsWith('/');
            
            if (hasPasswordField && !isHttps) {
                results.push({
                    category: 'form_security',
                    name: `Form ${index + 1} - Password over HTTP`,
                    status: 'fail',
                    message: 'Password field transmitted over insecure HTTP',
                    severity: 'high'
                });
            }
            
            if (hasPasswordField && !isSecureSubmission) {
                results.push({
                    category: 'form_security',
                    name: `Form ${index + 1} - Insecure Action`,
                    status: 'fail',
                    message: 'Form with password field submits to insecure URL',
                    severity: 'high'
                });
            }
            
            // Check for autocomplete on sensitive fields
            const sensitiveFields = form.querySelectorAll('input[type="password"], input[name*="credit"], input[name*="card"]');
            sensitiveFields.forEach(field => {
                if (field.autocomplete === 'on' || !field.hasAttribute('autocomplete')) {
                    results.push({
                        category: 'form_security',
                        name: `Form ${index + 1} - Autocomplete on Sensitive Field`,
                        status: 'warning',
                        message: 'Sensitive field allows autocomplete',
                        severity: 'medium'
                    });
                }
            });
        });
        
        return results;
    }
    
    function checkClickjackingProtection() {
        const frameOptions = getMetaByHttpEquiv('X-Frame-Options');
        const hasProtection = frameOptions && frameOptions.content;
        
        return {
            category: 'clickjacking',
            name: 'Clickjacking Protection',
            status: hasProtection ? 'pass' : 'warning',
            message: hasProtection ? 'X-Frame-Options header found' : 'No X-Frame-Options header found',
            severity: hasProtection ? 'info' : 'medium'
        };
    }
    
    function detectTechnologies() {
        const technologies = {
            'Frontend Frameworks': [],
            'Backend Technologies': [],
            'JavaScript Libraries': [],
            'CSS Frameworks': [],
            'Analytics': [],
            'CDN': [],
            'Web Servers': [],
            'Programming Languages': []
        };
        
        const html = document.documentElement.innerHTML.toLowerCase();
        const scripts = Array.from(document.querySelectorAll('script')).map(s => s.src || s.textContent).join(' ').toLowerCase();
        const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(s => s.href).join(' ').toLowerCase();
        
        // Frontend Frameworks
        if (window.React || html.includes('react') || scripts.includes('react')) {
            technologies['Frontend Frameworks'].push('React');
        }
        if (window.Vue || html.includes('vue') || scripts.includes('vue')) {
            technologies['Frontend Frameworks'].push('Vue.js');
        }
        if (window.angular || html.includes('angular') || scripts.includes('angular')) {
            technologies['Frontend Frameworks'].push('Angular');
        }
        if (html.includes('ng-') || scripts.includes('angularjs')) {
            technologies['Frontend Frameworks'].push('AngularJS');
        }
        if (window.Svelte || scripts.includes('svelte')) {
            technologies['Frontend Frameworks'].push('Svelte');
        }
        
        // JavaScript Libraries
        if (window.jQuery || window.$ || scripts.includes('jquery')) {
            technologies['JavaScript Libraries'].push('jQuery');
        }
        if (window._ || scripts.includes('lodash') || scripts.includes('underscore')) {
            technologies['JavaScript Libraries'].push('Lodash/Underscore');
        }
        if (window.moment || scripts.includes('moment')) {
            technologies['JavaScript Libraries'].push('Moment.js');
        }
        if (scripts.includes('chart.js') || window.Chart) {
            technologies['JavaScript Libraries'].push('Chart.js');
        }
        if (scripts.includes('d3') || window.d3) {
            technologies['JavaScript Libraries'].push('D3.js');
        }
        
        // CSS Frameworks
        if (styles.includes('bootstrap') || html.includes('bootstrap') || document.querySelector('.container, .row, .col-')) {
            technologies['CSS Frameworks'].push('Bootstrap');
        }
        if (styles.includes('tailwind') || html.includes('tailwind')) {
            technologies['CSS Frameworks'].push('Tailwind CSS');
        }
        if (styles.includes('bulma') || html.includes('bulma')) {
            technologies['CSS Frameworks'].push('Bulma');
        }
        if (styles.includes('foundation') || html.includes('foundation')) {
            technologies['CSS Frameworks'].push('Foundation');
        }
        
        // Analytics
        if (scripts.includes('google-analytics') || scripts.includes('gtag') || scripts.includes('ga.js')) {
            technologies['Analytics'].push('Google Analytics');
        }
        if (scripts.includes('facebook.net') || scripts.includes('fbevents')) {
            technologies['Analytics'].push('Facebook Pixel');
        }
        if (scripts.includes('hotjar')) {
            technologies['Analytics'].push('Hotjar');
        }
        if (scripts.includes('mixpanel')) {
            technologies['Analytics'].push('Mixpanel');
        }
        
        // CDN
        if (scripts.includes('cloudflare') || styles.includes('cloudflare')) {
            technologies['CDN'].push('Cloudflare');
        }
        if (scripts.includes('amazonaws') || styles.includes('amazonaws')) {
            technologies['CDN'].push('AWS CloudFront');
        }
        if (scripts.includes('jsdelivr') || styles.includes('jsdelivr')) {
            technologies['CDN'].push('jsDelivr');
        }
        if (scripts.includes('unpkg') || styles.includes('unpkg')) {
            technologies['CDN'].push('unpkg');
        }
        
        // Server detection from meta tags and headers
        const generator = getMetaByName('generator');
        if (generator) {
            if (generator.content.toLowerCase().includes('wordpress')) {
                technologies['Backend Technologies'].push('WordPress');
            }
            if (generator.content.toLowerCase().includes('drupal')) {
                technologies['Backend Technologies'].push('Drupal');
            }
            if (generator.content.toLowerCase().includes('joomla')) {
                technologies['Backend Technologies'].push('Joomla');
            }
        }
        
        // Programming language hints
        if (html.includes('.php') || html.includes('php')) {
            technologies['Programming Languages'].push('PHP');
        }
        if (html.includes('.asp') || html.includes('aspx')) {
            technologies['Programming Languages'].push('ASP.NET');
        }
        if (html.includes('jsp') || html.includes('java')) {
            technologies['Programming Languages'].push('Java');
        }
        if (scripts.includes('node') || html.includes('node.js')) {
            technologies['Programming Languages'].push('Node.js');
        }
        
        return technologies;
    }
    
    function getResponseHeaders() {
        // Note: Due to browser security restrictions, we can't access response headers from content script
        // This would need to be done in the background script using webRequest API
        return {};
    }
    
    function getCookies() {
        return document.cookie.split(';').map(cookie => {
            const [name, value] = cookie.trim().split('=');
            return { name, value };
        }).filter(cookie => cookie.name);
    }
    
    function getLocalStorage() {
        try {
            const items = {};
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                items[key] = localStorage.getItem(key);
            }
            return items;
        } catch (e) {
            return {};
        }
    }
    
    function getSessionStorage() {
        try {
            const items = {};
            for (let i = 0; i < sessionStorage.length; i++) {
                const key = sessionStorage.key(i);
                items[key] = sessionStorage.getItem(key);
            }
            return items;
        } catch (e) {
            return {};
        }
    }
    
    function getMetaByName(name) {
        return Array.from(document.querySelectorAll('meta')).find(meta => 
            meta.getAttribute('name') === name
        );
    }
    
    function getMetaByHttpEquiv(httpEquiv) {
        return Array.from(document.querySelectorAll('meta')).find(meta => 
            meta.getAttribute('http-equiv') === httpEquiv
        );
    }
    
})();
