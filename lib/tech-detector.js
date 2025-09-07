// Technology detection library for Qlyzer

class TechDetector {
    constructor() {
        this.technologies = this.initializeTechnologies();
    }

    initializeTechnologies() {
        return {
            'Frontend Frameworks': {
                'React': {
                    patterns: [
                        /react/i,
                        /\breact-dom\b/i,
                        /_react/i,
                        /data-reactroot/i
                    ],
                    headers: [],
                    scripts: [/react\.js/i, /react\.min\.js/i],
                    html: [/data-reactroot/i],
                    variables: ['React', '_react']
                },
                'Vue.js': {
                    patterns: [/vue\.js/i, /vue\.min\.js/i, /vue@/i],
                    headers: [],
                    scripts: [/vue\.js/i, /vue\.min\.js/i],
                    html: [/\bv-/i, /@click/i, /@submit/i],
                    variables: ['Vue']
                },
                'Angular': {
                    patterns: [/angular/i, /@angular/i],
                    headers: [],
                    scripts: [/angular\.js/i, /angular\.min\.js/i, /@angular/i],
                    html: [/ng-app/i, /ng-controller/i, /\[ng/i],
                    variables: ['angular']
                },
                'Svelte': {
                    patterns: [/svelte/i],
                    headers: [],
                    scripts: [/svelte/i],
                    html: [],
                    variables: ['svelte']
                },
                'Ember.js': {
                    patterns: [/ember/i],
                    headers: [],
                    scripts: [/ember\.js/i, /ember\.min\.js/i],
                    html: [/ember-/i],
                    variables: ['Ember']
                }
            },
            'JavaScript Libraries': {
                'jQuery': {
                    patterns: [/jquery/i, /\$\.fn\.jquery/i],
                    headers: [],
                    scripts: [/jquery/i],
                    html: [],
                    variables: ['jQuery', '$']
                },
                'Lodash': {
                    patterns: [/lodash/i, /_\.VERSION/i],
                    headers: [],
                    scripts: [/lodash/i],
                    html: [],
                    variables: ['_']
                },
                'Moment.js': {
                    patterns: [/moment\.js/i, /moment\.min\.js/i],
                    headers: [],
                    scripts: [/moment/i],
                    html: [],
                    variables: ['moment']
                },
                'Chart.js': {
                    patterns: [/chart\.js/i, /chartjs/i],
                    headers: [],
                    scripts: [/chart\.js/i, /chart\.min\.js/i],
                    html: [],
                    variables: ['Chart']
                },
                'D3.js': {
                    patterns: [/d3\.js/i, /d3\.min\.js/i, /d3\.v[0-9]/i],
                    headers: [],
                    scripts: [/d3\.js/i, /d3\.min\.js/i],
                    html: [],
                    variables: ['d3']
                }
            },
            'CSS Frameworks': {
                'Bootstrap': {
                    patterns: [/bootstrap/i],
                    headers: [],
                    scripts: [/bootstrap/i],
                    html: [/class="[^"]*\b(container|row|col-|btn-|form-|nav-)/i],
                    css: [/bootstrap/i]
                },
                'Tailwind CSS': {
                    patterns: [/tailwind/i],
                    headers: [],
                    scripts: [/tailwind/i],
                    html: [/class="[^"]*\b(flex|grid|bg-|text-|p-|m-|w-|h-)/i],
                    css: [/tailwind/i]
                },
                'Bulma': {
                    patterns: [/bulma/i],
                    headers: [],
                    scripts: [],
                    html: [/class="[^"]*\b(hero|section|container|column|button)/i],
                    css: [/bulma/i]
                },
                'Foundation': {
                    patterns: [/foundation/i],
                    headers: [],
                    scripts: [/foundation/i],
                    html: [/class="[^"]*\b(foundation|row|column|button)/i],
                    css: [/foundation/i]
                },
                'Semantic UI': {
                    patterns: [/semantic-ui/i, /semantic\.min\.css/i],
                    headers: [],
                    scripts: [/semantic/i],
                    html: [/class="[^"]*\bui\b/i],
                    css: [/semantic/i]
                }
            },
            'Content Management Systems': {
                'WordPress': {
                    patterns: [/wp-content/i, /wp-includes/i, /wordpress/i],
                    headers: [],
                    scripts: [/wp-/i],
                    html: [/wp-content/i, /wp-includes/i],
                    meta: ['generator', /wordpress/i]
                },
                'Drupal': {
                    patterns: [/drupal/i, /sites\/default/i],
                    headers: [],
                    scripts: [/drupal/i],
                    html: [/drupal/i, /sites\/default/i],
                    meta: ['generator', /drupal/i]
                },
                'Joomla': {
                    patterns: [/joomla/i, /\/components\//i],
                    headers: [],
                    scripts: [/joomla/i],
                    html: [/joomla/i, /\/components\//i],
                    meta: ['generator', /joomla/i]
                },
                'Shopify': {
                    patterns: [/shopify/i, /myshopify\.com/i],
                    headers: [],
                    scripts: [/shopify/i],
                    html: [/shopify/i],
                    meta: []
                }
            },
            'Analytics & Tracking': {
                'Google Analytics': {
                    patterns: [/google-analytics/i, /gtag/i, /ga\.js/i],
                    headers: [],
                    scripts: [/google-analytics/i, /gtag/i, /ga\.js/i],
                    html: [/google-analytics/i],
                    variables: ['ga', 'gtag', '_gaq']
                },
                'Facebook Pixel': {
                    patterns: [/facebook\.net/i, /fbevents/i],
                    headers: [],
                    scripts: [/facebook\.net/i, /fbevents/i],
                    html: [],
                    variables: ['fbq']
                },
                'Hotjar': {
                    patterns: [/hotjar/i],
                    headers: [],
                    scripts: [/hotjar/i],
                    html: [],
                    variables: ['hj']
                },
                'Mixpanel': {
                    patterns: [/mixpanel/i],
                    headers: [],
                    scripts: [/mixpanel/i],
                    html: [],
                    variables: ['mixpanel']
                }
            },
            'CDN & Hosting': {
                'Cloudflare': {
                    patterns: [/cloudflare/i, /cf-ray/i],
                    headers: ['cf-ray', 'server'],
                    scripts: [/cloudflare/i],
                    html: []
                },
                'AWS CloudFront': {
                    patterns: [/cloudfront/i, /amazonaws/i],
                    headers: ['via'],
                    scripts: [/amazonaws/i],
                    html: []
                },
                'jsDelivr': {
                    patterns: [/jsdelivr/i],
                    headers: [],
                    scripts: [/jsdelivr/i],
                    html: []
                },
                'unpkg': {
                    patterns: [/unpkg\.com/i],
                    headers: [],
                    scripts: [/unpkg\.com/i],
                    html: []
                }
            },
            'Web Servers': {
                'Nginx': {
                    patterns: [/nginx/i],
                    headers: ['server'],
                    scripts: [],
                    html: []
                },
                'Apache': {
                    patterns: [/apache/i],
                    headers: ['server'],
                    scripts: [],
                    html: []
                },
                'IIS': {
                    patterns: [/iis/i, /microsoft-iis/i],
                    headers: ['server'],
                    scripts: [],
                    html: []
                },
                'LiteSpeed': {
                    patterns: [/litespeed/i],
                    headers: ['server'],
                    scripts: [],
                    html: []
                }
            },
            'Programming Languages': {
                'PHP': {
                    patterns: [/\.php/i, /php/i, /phpsessid/i],
                    headers: ['x-powered-by'],
                    scripts: [],
                    html: [/\.php/i]
                },
                'ASP.NET': {
                    patterns: [/\.aspx?/i, /asp\.net/i],
                    headers: ['x-powered-by', 'x-aspnet-version'],
                    scripts: [],
                    html: [/\.aspx?/i, /webresource\.axd/i]
                },
                'Node.js': {
                    patterns: [/node\.js/i, /express/i],
                    headers: ['x-powered-by'],
                    scripts: [/node/i],
                    html: []
                },
                'Python': {
                    patterns: [/python/i, /django/i, /flask/i],
                    headers: ['server', 'x-powered-by'],
                    scripts: [],
                    html: []
                },
                'Ruby': {
                    patterns: [/ruby/i, /rails/i],
                    headers: ['x-powered-by'],
                    scripts: [],
                    html: []
                }
            },
            'E-commerce': {
                'WooCommerce': {
                    patterns: [/woocommerce/i, /wc-/i],
                    headers: [],
                    scripts: [/woocommerce/i],
                    html: [/woocommerce/i, /wc-/i]
                },
                'Magento': {
                    patterns: [/magento/i, /mage\//i],
                    headers: [],
                    scripts: [/magento/i],
                    html: [/magento/i, /mage\//i]
                },
                'Shopify': {
                    patterns: [/shopify/i, /myshopify\.com/i],
                    headers: [],
                    scripts: [/shopify/i],
                    html: [/shopify/i]
                }
            }
        };
    }

    async detectTechnologies(pageData, headers = {}) {
        const detectedTechs = {};
        
        for (const [category, technologies] of Object.entries(this.technologies)) {
            detectedTechs[category] = [];
            
            for (const [techName, techData] of Object.entries(technologies)) {
                if (await this.isTechnologyPresent(techName, techData, pageData, headers)) {
                    detectedTechs[category].push(techName);
                }
            }
        }
        
        // Remove empty categories
        Object.keys(detectedTechs).forEach(category => {
            if (detectedTechs[category].length === 0) {
                delete detectedTechs[category];
            }
        });
        
        return detectedTechs;
    }

    async isTechnologyPresent(techName, techData, pageData, headers) {
        const checks = [
            this.checkHeaders(techData, headers),
            this.checkScripts(techData, pageData.scripts || []),
            this.checkHTML(techData, pageData.html || ''),
            this.checkCSS(techData, pageData.stylesheets || []),
            this.checkMeta(techData, pageData.meta || []),
            this.checkVariables(techData, pageData),
            this.checkPatterns(techData, pageData, headers)
        ];
        
        return checks.some(check => check);
    }

    checkHeaders(techData, headers) {
        if (!techData.headers || techData.headers.length === 0) return false;
        
        return techData.headers.some(headerName => {
            const headerValue = headers[headerName.toLowerCase()] || '';
            return techData.patterns.some(pattern => pattern.test(headerValue));
        });
    }

    checkScripts(techData, scripts) {
        if (!techData.scripts || techData.scripts.length === 0) return false;
        
        const scriptSources = scripts.map(script => script.src || script.content || '').join(' ');
        return techData.scripts.some(pattern => pattern.test(scriptSources));
    }

    checkHTML(techData, html) {
        if (!techData.html || techData.html.length === 0) return false;
        
        return techData.html.some(pattern => pattern.test(html));
    }

    checkCSS(techData, stylesheets) {
        if (!techData.css || techData.css.length === 0) return false;
        
        const cssHrefs = stylesheets.map(sheet => sheet.href || '').join(' ');
        return techData.css.some(pattern => pattern.test(cssHrefs));
    }

    checkMeta(techData, metaTags) {
        if (!techData.meta || techData.meta.length === 0) return false;
        
        return techData.meta.some(([metaName, pattern]) => {
            const metaTag = metaTags.find(meta => meta.name === metaName || meta.property === metaName);
            return metaTag && pattern.test(metaTag.content || '');
        });
    }

    checkVariables(techData, pageData) {
        if (!techData.variables || techData.variables.length === 0) return false;
        
        // This would require checking global variables, which is limited in content scripts
        // For now, we'll check if variables are mentioned in scripts
        const scriptContent = (pageData.scripts || [])
            .filter(script => script.content)
            .map(script => script.content)
            .join(' ');
            
        return techData.variables.some(variable => {
            const regex = new RegExp(`\\b${variable}\\b`, 'i');
            return regex.test(scriptContent);
        });
    }

    checkPatterns(techData, pageData, headers) {
        if (!techData.patterns || techData.patterns.length === 0) return false;
        
        const allContent = [
            pageData.html || '',
            (pageData.scripts || []).map(s => s.src || s.content || '').join(' '),
            (pageData.stylesheets || []).map(s => s.href || '').join(' '),
            Object.values(headers).join(' ')
        ].join(' ');
        
        return techData.patterns.some(pattern => pattern.test(allContent));
    }

    getVersionInfo(techName, pageData, headers) {
        const versionPatterns = {
            'jQuery': [/jquery[\/\-](\d+\.[\d\.]+)/i, /\$\.fn\.jquery\s*=\s*["'](\d+\.[\d\.]+)["']/i],
            'Bootstrap': [/bootstrap[\/\-](\d+\.[\d\.]+)/i],
            'Angular': [/angular[\/\-](\d+\.[\d\.]+)/i, /@angular\/core@(\d+\.[\d\.]+)/i],
            'React': [/react[\/\-](\d+\.[\d\.]+)/i, /"react":\s*"(\d+\.[\d\.]+)"/i],
            'Vue.js': [/vue[\/\-](\d+\.[\d\.]+)/i, /Vue\.version\s*=\s*["'](\d+\.[\d\.]+)["']/i]
        };
        
        if (!versionPatterns[techName]) return null;
        
        const allContent = [
            pageData.html || '',
            (pageData.scripts || []).map(s => s.src || s.content || '').join(' '),
            (pageData.stylesheets || []).map(s => s.href || '').join(' ')
        ].join(' ');
        
        for (const pattern of versionPatterns[techName]) {
            const match = allContent.match(pattern);
            if (match && match[1]) {
                return match[1];
            }
        }
        
        return null;
    }

    generateTechReport(detectedTechs, pageData, headers) {
        const report = {
            summary: {
                totalTechnologies: 0,
                categories: Object.keys(detectedTechs).length,
                modernFrameworks: 0,
                securityFeatures: 0
            },
            technologies: {},
            recommendations: []
        };
        
        // Process each category
        Object.entries(detectedTechs).forEach(([category, technologies]) => {
            report.technologies[category] = technologies.map(tech => {
                const version = this.getVersionInfo(tech, pageData, headers);
                return {
                    name: tech,
                    version: version,
                    category: category
                };
            });
            
            report.summary.totalTechnologies += technologies.length;
            
            // Count modern frameworks
            if (category === 'Frontend Frameworks') {
                const modernFrameworks = ['React', 'Vue.js', 'Angular', 'Svelte'];
                report.summary.modernFrameworks += technologies.filter(tech => 
                    modernFrameworks.includes(tech)
                ).length;
            }
        });
        
        // Generate recommendations
        this.generateRecommendations(report, detectedTechs);
        
        return report;
    }

    generateRecommendations(report, detectedTechs) {
        // Check for outdated technologies
        if (detectedTechs['JavaScript Libraries'] && detectedTechs['JavaScript Libraries'].includes('jQuery')) {
            report.recommendations.push({
                type: 'modernization',
                priority: 'medium',
                message: 'Consider migrating from jQuery to modern JavaScript or a framework',
                category: 'Performance'
            });
        }
        
        // Check for missing security headers
        if (!detectedTechs['CDN & Hosting'] || detectedTechs['CDN & Hosting'].length === 0) {
            report.recommendations.push({
                type: 'performance',
                priority: 'medium',
                message: 'Consider using a CDN for better performance and security',
                category: 'Performance'
            });
        }
        
        // Check for multiple CSS frameworks
        if (detectedTechs['CSS Frameworks'] && detectedTechs['CSS Frameworks'].length > 1) {
            report.recommendations.push({
                type: 'optimization',
                priority: 'low',
                message: 'Multiple CSS frameworks detected. Consider consolidating to reduce bundle size',
                category: 'Performance'
            });
        }
        
        // Check for analytics
        if (!detectedTechs['Analytics & Tracking'] || detectedTechs['Analytics & Tracking'].length === 0) {
            report.recommendations.push({
                type: 'analytics',
                priority: 'low',
                message: 'No analytics tracking detected. Consider implementing web analytics',
                category: 'Business Intelligence'
            });
        }
    }
}

// Export for use in popup
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TechDetector;
} else {
    window.TechDetector = TechDetector;
}
