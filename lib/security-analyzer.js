// Security analysis library for Qlyzer

class SecurityAnalyzer {
    constructor() {
        this.vulnerabilities = [];
        this.securityScore = 0;
    }

    async analyzeWebsite(pageData, headers = {}) {
        this.vulnerabilities = [];
        
        // Run all security checks
        await Promise.all([
            this.checkTransportSecurity(pageData, headers),
            this.checkContentSecurity(pageData, headers),
            this.checkInputValidation(pageData),
            this.checkSessionSecurity(pageData, headers),
            this.checkErrorHandling(pageData),
            this.checkInformationDisclosure(pageData, headers),
            this.checkAccessControl(pageData),
            this.checkCryptography(pageData, headers)
        ]);

        this.calculateSecurityScore();
        return {
            score: this.securityScore,
            vulnerabilities: this.vulnerabilities,
            recommendations: this.generateRecommendations()
        };
    }

    async checkTransportSecurity(pageData, headers) {
        const url = new URL(pageData.url);
        
        // HTTPS check
        if (url.protocol !== 'https:') {
            this.addVulnerability({
                category: 'Transport Security',
                type: 'Insecure Transport',
                severity: 'high',
                description: 'Website does not use HTTPS',
                impact: 'Data transmission is not encrypted',
                recommendation: 'Implement HTTPS with a valid SSL certificate'
            });
        }

        // HSTS check
        if (!headers['strict-transport-security']) {
            this.addVulnerability({
                category: 'Transport Security',
                type: 'Missing HSTS',
                severity: 'medium',
                description: 'No HTTP Strict Transport Security header',
                impact: 'Vulnerable to protocol downgrade attacks',
                recommendation: 'Add Strict-Transport-Security header'
            });
        }

        // Mixed content check
        const mixedContent = this.findMixedContent(pageData);
        if (mixedContent.length > 0) {
            this.addVulnerability({
                category: 'Transport Security',
                type: 'Mixed Content',
                severity: 'medium',
                description: `${mixedContent.length} resources loaded over HTTP`,
                impact: 'Partial encryption, vulnerable to interception',
                recommendation: 'Ensure all resources are loaded over HTTPS',
                details: mixedContent
            });
        }

        // Weak SSL/TLS check (basic)
        if (headers['server'] && headers['server'].includes('TLS/1.0')) {
            this.addVulnerability({
                category: 'Transport Security',
                type: 'Weak TLS Version',
                severity: 'medium',
                description: 'Using outdated TLS version',
                impact: 'Vulnerable to known TLS attacks',
                recommendation: 'Upgrade to TLS 1.2 or higher'
            });
        }
    }

    async checkContentSecurity(pageData, headers) {
        // Content Security Policy
        if (!headers['content-security-policy']) {
            this.addVulnerability({
                category: 'Content Security',
                type: 'Missing CSP',
                severity: 'medium',
                description: 'No Content Security Policy header',
                impact: 'Vulnerable to XSS and code injection attacks',
                recommendation: 'Implement a strict Content Security Policy'
            });
        }

        // X-Frame-Options / Clickjacking protection
        if (!headers['x-frame-options'] && !headers['content-security-policy']?.includes('frame-ancestors')) {
            this.addVulnerability({
                category: 'Content Security',
                type: 'Clickjacking Vulnerability',
                severity: 'medium',
                description: 'No clickjacking protection',
                impact: 'Page can be embedded in frames for clickjacking attacks',
                recommendation: 'Add X-Frame-Options header or CSP frame-ancestors directive'
            });
        }

        // X-Content-Type-Options
        if (!headers['x-content-type-options']) {
            this.addVulnerability({
                category: 'Content Security',
                type: 'MIME Sniffing',
                severity: 'low',
                description: 'No X-Content-Type-Options header',
                impact: 'Browser may perform dangerous MIME type sniffing',
                recommendation: 'Add X-Content-Type-Options: nosniff header'
            });
        }

        // Referrer Policy
        if (!headers['referrer-policy']) {
            this.addVulnerability({
                category: 'Content Security',
                type: 'Information Disclosure',
                severity: 'low',
                description: 'No Referrer Policy set',
                impact: 'Referrer information may leak to third parties',
                recommendation: 'Set appropriate Referrer-Policy header'
            });
        }

        // XSS Protection
        this.checkXSSVulnerabilities(pageData);
    }

    checkXSSVulnerabilities(pageData) {
        const html = pageData.html.toLowerCase();
        const scripts = pageData.scripts || [];
        
        // Check for inline JavaScript
        const inlineScripts = scripts.filter(script => script.inline && script.content);
        if (inlineScripts.length > 0) {
            // Look for potentially dangerous patterns
            inlineScripts.forEach(script => {
                if (script.content.includes('eval(') || 
                    script.content.includes('innerHTML') ||
                    script.content.includes('document.write')) {
                    this.addVulnerability({
                        category: 'XSS',
                        type: 'Dangerous JavaScript',
                        severity: 'medium',
                        description: 'Potentially dangerous JavaScript functions used',
                        impact: 'May be vulnerable to XSS if user input is not properly sanitized',
                        recommendation: 'Avoid eval(), innerHTML, and document.write. Use safer alternatives'
                    });
                }
            });
        }

        // Check for user input reflection (basic heuristic)
        if (html.includes('?') && html.includes('<script>')) {
            this.addVulnerability({
                category: 'XSS',
                type: 'Potential Reflected XSS',
                severity: 'high',
                description: 'Page appears to reflect user input',
                impact: 'May be vulnerable to reflected XSS attacks',
                recommendation: 'Implement proper input validation and output encoding'
            });
        }
    }

    async checkInputValidation(pageData) {
        const forms = pageData.forms || [];
        
        forms.forEach((form, index) => {
            // Check for forms without CSRF protection
            const hasCSRFToken = form.inputs.some(input => 
                input.name && (input.name.includes('csrf') || input.name.includes('token') || input.name === '_token')
            );

            if (!hasCSRFToken && (form.method.toLowerCase() === 'post' || !form.method)) {
                this.addVulnerability({
                    category: 'Input Validation',
                    type: 'Missing CSRF Protection',
                    severity: 'medium',
                    description: `Form ${index + 1} lacks CSRF protection`,
                    impact: 'Vulnerable to Cross-Site Request Forgery attacks',
                    recommendation: 'Add CSRF tokens to all state-changing forms'
                });
            }

            // Check for unvalidated inputs
            const unvalidatedInputs = form.inputs.filter(input => 
                input.type === 'text' && !input.required && !input.pattern
            );

            if (unvalidatedInputs.length > 0) {
                this.addVulnerability({
                    category: 'Input Validation',
                    type: 'Unvalidated Input Fields',
                    severity: 'medium',
                    description: `Form ${index + 1} has unvalidated input fields`,
                    impact: 'May be vulnerable to injection attacks',
                    recommendation: 'Add proper validation attributes and server-side validation'
                });
            }

            // Check for password fields over HTTP
            const hasPasswordField = form.inputs.some(input => input.type === 'password');
            if (hasPasswordField && !pageData.url.startsWith('https://')) {
                this.addVulnerability({
                    category: 'Input Validation',
                    type: 'Password Over HTTP',
                    severity: 'high',
                    description: 'Password field transmitted over insecure connection',
                    impact: 'Passwords can be intercepted in transit',
                    recommendation: 'Use HTTPS for all forms containing sensitive data'
                });
            }
        });
    }

    async checkSessionSecurity(pageData, headers) {
        // Cookie security
        const cookies = pageData.cookies || [];
        
        cookies.forEach(cookie => {
            if (!cookie.name) return;
            
            // Check for HttpOnly flag
            if (!cookie.value.includes('HttpOnly') && 
                (cookie.name.toLowerCase().includes('session') || cookie.name.toLowerCase().includes('auth'))) {
                this.addVulnerability({
                    category: 'Session Security',
                    type: 'Missing HttpOnly Flag',
                    severity: 'medium',
                    description: `Cookie ${cookie.name} lacks HttpOnly flag`,
                    impact: 'Cookie accessible via JavaScript, vulnerable to XSS',
                    recommendation: 'Set HttpOnly flag on session cookies'
                });
            }

            // Check for Secure flag
            if (!cookie.value.includes('Secure') && pageData.url.startsWith('https://')) {
                this.addVulnerability({
                    category: 'Session Security',
                    type: 'Missing Secure Flag',
                    severity: 'medium',
                    description: `Cookie ${cookie.name} lacks Secure flag`,
                    impact: 'Cookie may be transmitted over HTTP',
                    recommendation: 'Set Secure flag on all cookies for HTTPS sites'
                });
            }

            // Check for SameSite attribute
            if (!cookie.value.includes('SameSite')) {
                this.addVulnerability({
                    category: 'Session Security',
                    type: 'Missing SameSite Attribute',
                    severity: 'low',
                    description: `Cookie ${cookie.name} lacks SameSite attribute`,
                    impact: 'Vulnerable to CSRF attacks',
                    recommendation: 'Set appropriate SameSite attribute on cookies'
                });
            }
        });
    }

    async checkErrorHandling(pageData) {
        const html = pageData.html.toLowerCase();
        
        // Check for error information disclosure
        const errorPatterns = [
            /mysql.*error/gi,
            /postgresql.*error/gi,
            /oracle.*error/gi,
            /sql.*error/gi,
            /stack trace/gi,
            /exception/gi,
            /debug.*info/gi
        ];

        errorPatterns.forEach(pattern => {
            if (pattern.test(html)) {
                this.addVulnerability({
                    category: 'Error Handling',
                    type: 'Information Disclosure',
                    severity: 'medium',
                    description: 'Detailed error messages exposed',
                    impact: 'May reveal sensitive system information',
                    recommendation: 'Implement generic error messages for users'
                });
            }
        });
    }

    async checkInformationDisclosure(pageData, headers) {
        const html = pageData.html.toLowerCase();
        
        // Check for exposed sensitive data
        const sensitivePatterns = [
            { pattern: /api[-_]?key\s*[:=]\s*['"][^'"]+['"]/gi, type: 'API Key' },
            { pattern: /password\s*[:=]\s*['"][^'"]+['"]/gi, type: 'Password' },
            { pattern: /secret\s*[:=]\s*['"][^'"]+['"]/gi, type: 'Secret' },
            { pattern: /token\s*[:=]\s*['"][^'"]+['"]/gi, type: 'Token' },
            { pattern: /private[-_]?key/gi, type: 'Private Key' }
        ];

        sensitivePatterns.forEach(({ pattern, type }) => {
            const matches = html.match(pattern);
            if (matches && matches.length > 0) {
                this.addVulnerability({
                    category: 'Information Disclosure',
                    type: `Exposed ${type}`,
                    severity: 'high',
                    description: `${type} found in page source`,
                    impact: 'Sensitive credentials exposed to attackers',
                    recommendation: `Remove ${type} from client-side code`,
                    details: matches.slice(0, 3) // Limit to first 3 matches
                });
            }
        });

        // Check server information disclosure
        if (headers['server']) {
            this.addVulnerability({
                category: 'Information Disclosure',
                type: 'Server Information',
                severity: 'low',
                description: 'Server information disclosed in headers',
                impact: 'Provides information for targeted attacks',
                recommendation: 'Remove or obfuscate server header information'
            });
        }

        // Check for comments with sensitive information
        const commentMatches = html.match(/<!--[\s\S]*?-->/gi) || [];
        commentMatches.forEach(comment => {
            if (comment.includes('password') || comment.includes('todo') || comment.includes('hack')) {
                this.addVulnerability({
                    category: 'Information Disclosure',
                    type: 'Sensitive Comments',
                    severity: 'low',
                    description: 'HTML comments contain sensitive information',
                    impact: 'May reveal development information',
                    recommendation: 'Remove sensitive comments from production code'
                });
            }
        });
    }

    async checkAccessControl(pageData) {
        // This is a basic check - comprehensive access control testing requires authentication
        const links = pageData.links || [];
        
        // Check for admin/sensitive paths
        const sensitivePaths = ['/admin', '/administrator', '/wp-admin', '/phpmyadmin', '/config', '/backup'];
        
        links.forEach(link => {
            sensitivePaths.forEach(path => {
                if (link.href && link.href.includes(path)) {
                    this.addVulnerability({
                        category: 'Access Control',
                        type: 'Exposed Administrative Interface',
                        severity: 'medium',
                        description: 'Links to administrative interfaces found',
                        impact: 'Administrative interfaces may be accessible to unauthorized users',
                        recommendation: 'Restrict access to administrative interfaces'
                    });
                }
            });
        });
    }

    async checkCryptography(pageData, headers) {
        // Basic cryptography checks
        
        // Check for weak hashing algorithms mentioned in source
        const html = pageData.html.toLowerCase();
        const weakAlgorithms = ['md5', 'sha1', 'des', 'rc4'];
        
        weakAlgorithms.forEach(algorithm => {
            if (html.includes(algorithm)) {
                this.addVulnerability({
                    category: 'Cryptography',
                    type: 'Weak Cryptographic Algorithm',
                    severity: 'medium',
                    description: `Weak algorithm ${algorithm.toUpperCase()} referenced`,
                    impact: 'Vulnerable to cryptographic attacks',
                    recommendation: 'Use strong cryptographic algorithms (SHA-256, AES, etc.)'
                });
            }
        });
    }

    findMixedContent(pageData) {
        const mixedContent = [];
        
        if (pageData.url.startsWith('https://')) {
            // Check scripts
            pageData.scripts?.forEach(script => {
                if (script.src && script.src.startsWith('http://')) {
                    mixedContent.push({ type: 'script', url: script.src });
                }
            });
            
            // Check stylesheets
            pageData.stylesheets?.forEach(stylesheet => {
                if (stylesheet.href && stylesheet.href.startsWith('http://')) {
                    mixedContent.push({ type: 'stylesheet', url: stylesheet.href });
                }
            });
            
            // Check images
            pageData.images?.forEach(image => {
                if (image.src && image.src.startsWith('http://')) {
                    mixedContent.push({ type: 'image', url: image.src });
                }
            });
        }
        
        return mixedContent;
    }

    addVulnerability(vulnerability) {
        this.vulnerabilities.push({
            ...vulnerability,
            id: Date.now() + Math.random(),
            timestamp: new Date().toISOString()
        });
    }

    calculateSecurityScore() {
        if (this.vulnerabilities.length === 0) {
            this.securityScore = 100;
            return;
        }

        let totalPenalty = 0;
        this.vulnerabilities.forEach(vuln => {
            switch (vuln.severity) {
                case 'high':
                    totalPenalty += 20;
                    break;
                case 'medium':
                    totalPenalty += 10;
                    break;
                case 'low':
                    totalPenalty += 5;
                    break;
            }
        });

        this.securityScore = Math.max(0, 100 - totalPenalty);
    }

    generateRecommendations() {
        const recommendations = [];
        const categories = {};
        
        // Group vulnerabilities by category
        this.vulnerabilities.forEach(vuln => {
            if (!categories[vuln.category]) {
                categories[vuln.category] = [];
            }
            categories[vuln.category].push(vuln);
        });

        // Generate category-specific recommendations
        Object.entries(categories).forEach(([category, vulns]) => {
            const highSeverity = vulns.filter(v => v.severity === 'high');
            if (highSeverity.length > 0) {
                recommendations.push({
                    priority: 'high',
                    category,
                    message: `Address ${highSeverity.length} high-severity ${category.toLowerCase()} issues immediately`,
                    actions: highSeverity.map(v => v.recommendation)
                });
            }
        });

        return recommendations;
    }
}

// Export for use in popup
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SecurityAnalyzer;
} else {
    window.SecurityAnalyzer = SecurityAnalyzer;
}
