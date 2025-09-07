// Cross-Browser Compatibility Analyzer
class CompatibilityAnalyzer {
    constructor() {
        this.browserSupport = {
            chrome: { version: 120, features: new Set() },
            firefox: { version: 121, features: new Set() },
            safari: { version: 17, features: new Set() },
            edge: { version: 120, features: new Set() }
        };

        this.cssFeatures = [
            { name: 'CSS Grid', property: 'display: grid', support: { chrome: 57, firefox: 52, safari: 10, edge: 16 } },
            { name: 'CSS Flexbox', property: 'display: flex', support: { chrome: 29, firefox: 28, safari: 9, edge: 11 } },
            { name: 'CSS Variables', property: 'var(--custom)', support: { chrome: 49, firefox: 31, safari: 9.1, edge: 15 } },
            { name: 'CSS Grid Gap', property: 'gap', support: { chrome: 68, firefox: 61, safari: 12, edge: 79 } },
            { name: 'CSS Backdrop Filter', property: 'backdrop-filter', support: { chrome: 76, firefox: 103, safari: 9, edge: 79 } },
            { name: 'CSS Container Queries', property: '@container', support: { chrome: 105, firefox: 110, safari: 16, edge: 105 } },
            { name: 'CSS Subgrid', property: 'subgrid', support: { chrome: 117, firefox: 71, safari: 16, edge: 117 } },
            { name: 'CSS Aspect Ratio', property: 'aspect-ratio', support: { chrome: 88, firefox: 89, safari: 15, edge: 88 } },
            { name: 'CSS Scroll Snap', property: 'scroll-snap-type', support: { chrome: 69, firefox: 68, safari: 11, edge: 79 } },
            { name: 'CSS Logical Properties', property: 'margin-inline-start', support: { chrome: 69, firefox: 41, safari: 12.1, edge: 79 } }
        ];

        this.jsFeatures = [
            { name: 'ES6 Modules', api: 'import/export', support: { chrome: 61, firefox: 60, safari: 10.1, edge: 16 } },
            { name: 'Async/Await', api: 'async function', support: { chrome: 55, firefox: 52, safari: 10.1, edge: 14 } },
            { name: 'Fetch API', api: 'fetch()', support: { chrome: 42, firefox: 39, safari: 10.1, edge: 14 } },
            { name: 'Service Workers', api: 'navigator.serviceWorker', support: { chrome: 40, firefox: 44, safari: 11.1, edge: 17 } },
            { name: 'Web Components', api: 'customElements', support: { chrome: 54, firefox: 63, safari: 10.1, edge: 79 } },
            { name: 'WebAssembly', api: 'WebAssembly', support: { chrome: 57, firefox: 52, safari: 11, edge: 16 } },
            { name: 'Intersection Observer', api: 'IntersectionObserver', support: { chrome: 51, firefox: 55, safari: 12.1, edge: 15 } },
            { name: 'Payment Request API', api: 'PaymentRequest', support: { chrome: 61, firefox: 55, safari: 11.1, edge: 15 } },
            { name: 'Web Crypto API', api: 'crypto.subtle', support: { chrome: 37, firefox: 34, safari: 7, edge: 12 } },
            { name: 'WebRTC', api: 'RTCPeerConnection', support: { chrome: 23, firefox: 22, safari: 11, edge: 12 } }
        ];

        this.htmlFeatures = [
            { name: 'HTML5 Video', element: '<video>', support: { chrome: 3, firefox: 3.5, safari: 3.1, edge: 12 } },
            { name: 'HTML5 Audio', element: '<audio>', support: { chrome: 3, firefox: 3.5, safari: 3.1, edge: 12 } },
            { name: 'Canvas Element', element: '<canvas>', support: { chrome: 1, firefox: 1.5, safari: 2, edge: 12 } },
            { name: 'SVG Support', element: '<svg>', support: { chrome: 1, firefox: 1.5, safari: 3, edge: 12 } },
            { name: 'Input Type Date', element: '<input type="date">', support: { chrome: 20, firefox: 57, safari: 14.1, edge: 12 } },
            { name: 'Input Type Color', element: '<input type="color">', support: { chrome: 20, firefox: 29, safari: 12.1, edge: 14 } },
            { name: 'Details Element', element: '<details>', support: { chrome: 12, firefox: 49, safari: 6, edge: 79 } },
            { name: 'Dialog Element', element: '<dialog>', support: { chrome: 37, firefox: 98, safari: 15.4, edge: 79 } },
            { name: 'Picture Element', element: '<picture>', support: { chrome: 38, firefox: 38, safari: 9.1, edge: 13 } },
            { name: 'Web Components', element: '<custom-element>', support: { chrome: 54, firefox: 63, safari: 10.1, edge: 79 } }
        ];

        this.mobileFeatures = [
            { name: 'Touch Events', api: 'touchstart', support: { chrome: 22, firefox: 52, safari: 3.2, edge: 12 } },
            { name: 'Device Orientation', api: 'deviceorientation', support: { chrome: 7, firefox: 6, safari: 4.2, edge: 12 } },
            { name: 'Geolocation API', api: 'navigator.geolocation', support: { chrome: 5, firefox: 3.5, safari: 5, edge: 12 } },
            { name: 'Vibration API', api: 'navigator.vibrate', support: { chrome: 32, firefox: 16, safari: 0, edge: 79 } },
            { name: 'Battery API', api: 'navigator.battery', support: { chrome: 38, firefox: 43, safari: 0, edge: 79 } },
            { name: 'Screen Wake Lock', api: 'navigator.wakeLock', support: { chrome: 84, firefox: 0, safari: 0, edge: 84 } },
            { name: 'Web Share API', api: 'navigator.share', support: { chrome: 61, firefox: 0, safari: 12, edge: 79 } },
            { name: 'Media Queries Level 4', css: '@media (hover: hover)', support: { chrome: 41, firefox: 64, safari: 9, edge: 16 } }
        ];
    }

    analyzeCompatibility(pageData) {
        const results = {
            browserScores: {},
            cssIssues: [],
            jsIssues: [],
            htmlIssues: [],
            mobileIssues: [],
            recommendations: []
        };

        // Analyze CSS features
        this.analyzeCSSFeatures(pageData, results);
        
        // Analyze JavaScript features
        this.analyzeJSFeatures(pageData, results);
        
        // Analyze HTML features
        this.analyzeHTMLFeatures(pageData, results);
        
        // Analyze mobile compatibility
        this.analyzeMobileFeatures(pageData, results);
        
        // Calculate browser scores
        this.calculateBrowserScores(results);
        
        // Generate recommendations
        this.generateRecommendations(results);

        return results;
    }

    analyzeCSSFeatures(pageData, results) {
        const cssContent = pageData.styles?.join(' ') || '';
        
        this.cssFeatures.forEach(feature => {
            const isUsed = this.detectCSSFeature(cssContent, feature.property);
            if (isUsed) {
                Object.keys(feature.support).forEach(browser => {
                    const requiredVersion = feature.support[browser];
                    const currentVersion = this.browserSupport[browser].version;
                    
                    if (requiredVersion > currentVersion) {
                        results.cssIssues.push({
                            feature: feature.name,
                            property: feature.property,
                            browser: browser,
                            requiredVersion,
                            currentVersion,
                            severity: this.getSeverity(requiredVersion, currentVersion),
                            recommendation: `Update ${browser} to version ${requiredVersion} or higher`
                        });
                    }
                });
            }
        });
    }

    analyzeJSFeatures(pageData, results) {
        const jsContent = pageData.scripts?.join(' ') || '';
        
        this.jsFeatures.forEach(feature => {
            const isUsed = this.detectJSFeature(jsContent, feature.api);
            if (isUsed) {
                Object.keys(feature.support).forEach(browser => {
                    const requiredVersion = feature.support[browser];
                    const currentVersion = this.browserSupport[browser].version;
                    
                    if (requiredVersion > currentVersion) {
                        results.jsIssues.push({
                            feature: feature.name,
                            api: feature.api,
                            browser: browser,
                            requiredVersion,
                            currentVersion,
                            severity: this.getSeverity(requiredVersion, currentVersion),
                            recommendation: `Use polyfill for ${feature.name} or update ${browser}`
                        });
                    }
                });
            }
        });
    }

    analyzeHTMLFeatures(pageData, results) {
        const htmlContent = pageData.html || '';
        
        this.htmlFeatures.forEach(feature => {
            const isUsed = this.detectHTMLFeature(htmlContent, feature.element);
            if (isUsed) {
                Object.keys(feature.support).forEach(browser => {
                    const requiredVersion = feature.support[browser];
                    const currentVersion = this.browserSupport[browser].version;
                    
                    if (requiredVersion > currentVersion) {
                        results.htmlIssues.push({
                            feature: feature.name,
                            element: feature.element,
                            browser: browser,
                            requiredVersion,
                            currentVersion,
                            severity: this.getSeverity(requiredVersion, currentVersion),
                            recommendation: `Provide fallback for ${feature.name} in ${browser}`
                        });
                    }
                });
            }
        });
    }

    analyzeMobileFeatures(pageData, results) {
        const hasViewport = pageData.meta?.some(meta => 
            meta.name === 'viewport' && meta.content.includes('width=device-width')
        );
        
        if (!hasViewport) {
            results.mobileIssues.push({
                feature: 'Viewport Meta Tag',
                issue: 'Missing responsive viewport meta tag',
                severity: 'critical',
                recommendation: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">'
            });
        }

        // Check for touch-friendly design
        const hasTouch = pageData.styles?.some(style => 
            style.includes('touch-action') || style.includes('@media (hover: none)')
        );
        
        if (!hasTouch) {
            results.mobileIssues.push({
                feature: 'Touch Optimization',
                issue: 'No touch-specific optimizations detected',
                severity: 'warning',
                recommendation: 'Add touch-friendly styles and interactions'
            });
        }

        // Check mobile-specific features
        this.mobileFeatures.forEach(feature => {
            if (feature.api && pageData.scripts?.some(script => script.includes(feature.api))) {
                Object.keys(feature.support).forEach(browser => {
                    const requiredVersion = feature.support[browser];
                    if (requiredVersion === 0) {
                        results.mobileIssues.push({
                            feature: feature.name,
                            api: feature.api,
                            browser: browser,
                            issue: `${feature.name} not supported in ${browser}`,
                            severity: 'warning',
                            recommendation: `Provide alternative for ${feature.name} in ${browser}`
                        });
                    }
                });
            }
        });
    }

    detectCSSFeature(cssContent, property) {
        const cleanProperty = property.replace(/[():\-\s]/g, '');
        const cleanCSS = cssContent.replace(/[():\-\s]/g, '');
        return cleanCSS.includes(cleanProperty);
    }

    detectJSFeature(jsContent, api) {
        return jsContent.includes(api) || jsContent.includes(api.replace(/[()]/g, ''));
    }

    detectHTMLFeature(htmlContent, element) {
        return htmlContent.includes(element) || htmlContent.includes(element.replace(/[<>]/g, ''));
    }

    getSeverity(required, current) {
        const diff = required - current;
        if (diff > 20) return 'critical';
        if (diff > 10) return 'warning';
        return 'info';
    }

    calculateBrowserScores(results) {
        const browsers = ['chrome', 'firefox', 'safari', 'edge'];
        
        browsers.forEach(browser => {
            let totalIssues = 0;
            let criticalIssues = 0;
            
            // Count issues for each browser
            [...results.cssIssues, ...results.jsIssues, ...results.htmlIssues].forEach(issue => {
                if (issue.browser === browser) {
                    totalIssues++;
                    if (issue.severity === 'critical') criticalIssues++;
                }
            });

            results.mobileIssues.forEach(issue => {
                if (issue.browser === browser) {
                    totalIssues++;
                    if (issue.severity === 'critical') criticalIssues++;
                }
            });

            // Calculate score (0-100)
            let score = 100;
            score -= criticalIssues * 15;
            score -= (totalIssues - criticalIssues) * 5;
            
            results.browserScores[browser] = {
                score: Math.max(0, score),
                issues: totalIssues,
                criticalIssues: criticalIssues
            };
        });
    }

    generateRecommendations(results) {
        const allIssues = [...results.cssIssues, ...results.jsIssues, ...results.htmlIssues, ...results.mobileIssues];
        const criticalIssues = allIssues.filter(issue => issue.severity === 'critical');
        
        if (criticalIssues.length > 0) {
            results.recommendations.push({
                priority: 'high',
                title: 'Address Critical Compatibility Issues',
                description: `${criticalIssues.length} critical compatibility issues found that may break functionality in some browsers.`,
                action: 'Review and fix critical issues first'
            });
        }

        // Check for common patterns
        const safariIssues = allIssues.filter(issue => issue.browser === 'safari').length;
        if (safariIssues > 3) {
            results.recommendations.push({
                priority: 'medium',
                title: 'Safari Compatibility Concerns',
                description: `Multiple compatibility issues detected with Safari. Consider Safari-specific testing.`,
                action: 'Test website thoroughly in Safari and provide polyfills'
            });
        }

        const mobileIssues = results.mobileIssues.length;
        if (mobileIssues > 2) {
            results.recommendations.push({
                priority: 'medium',
                title: 'Mobile Optimization Needed',
                description: `${mobileIssues} mobile compatibility issues found.`,
                action: 'Implement responsive design and touch-friendly interactions'
            });
        }

        if (allIssues.length === 0) {
            results.recommendations.push({
                priority: 'low',
                title: 'Excellent Compatibility',
                description: 'No major compatibility issues detected. Website appears to work well across browsers.',
                action: 'Continue monitoring with regular compatibility checks'
            });
        }
    }
}

// Export for use in popup
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CompatibilityAnalyzer;
} else {
    window.CompatibilityAnalyzer = CompatibilityAnalyzer;
}