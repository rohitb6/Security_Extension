// Domain analysis library for Qlyzer

class DomainAnalyzer {
    constructor() {
        this.apiEndpoints = {
            dns: 'https://dns.google/resolve',
            ipInfo: 'https://ipapi.co',
            whois: 'https://api.whoisfreaks.com/v1.0/whois'
        };
    }

    async analyzeDomain(hostname) {
        try {
            const results = await Promise.allSettled([
                this.getDnsRecords(hostname),
                this.getIpInformation(hostname),
                this.getDomainInfo(hostname),
                this.getGeoLocation(hostname),
                this.checkDomainSecurity(hostname)
            ]);

            return {
                hostname: hostname,
                dns: results[0].status === 'fulfilled' ? results[0].value : { error: results[0].reason },
                ip: results[1].status === 'fulfilled' ? results[1].value : { error: results[1].reason },
                domain: results[2].status === 'fulfilled' ? results[2].value : { error: results[2].reason },
                geo: results[3].status === 'fulfilled' ? results[3].value : { error: results[3].reason },
                security: results[4].status === 'fulfilled' ? results[4].value : { error: results[4].reason },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            console.error('Error analyzing domain:', error);
            return { error: error.message };
        }
    }

    async getDnsRecords(hostname) {
        const recordTypes = ['A', 'AAAA', 'MX', 'TXT', 'NS', 'CNAME', 'SOA'];
        const records = {};

        for (const type of recordTypes) {
            try {
                const response = await fetch(`${this.apiEndpoints.dns}?name=${hostname}&type=${type}`);
                const data = await response.json();
                
                if (data.Answer && data.Answer.length > 0) {
                    records[type] = data.Answer.map(record => ({
                        name: record.name,
                        type: record.type,
                        data: record.data,
                        ttl: record.TTL
                    }));
                } else {
                    records[type] = [];
                }
            } catch (error) {
                console.error(`Error fetching ${type} record:`, error);
                records[type] = { error: error.message };
            }
        }

        return records;
    }

    async getIpInformation(hostname) {
        try {
            // First get the IP address
            const dnsResponse = await fetch(`${this.apiEndpoints.dns}?name=${hostname}&type=A`);
            const dnsData = await dnsResponse.json();
            
            if (!dnsData.Answer || dnsData.Answer.length === 0) {
                return { error: 'Could not resolve IP address' };
            }

            const ipAddress = dnsData.Answer[0].data;
            
            // Get detailed IP information
            const ipResponse = await fetch(`${this.apiEndpoints.ipInfo}/${ipAddress}/json/`);
            const ipData = await ipResponse.json();

            return {
                ip: ipAddress,
                version: this.getIpVersion(ipAddress),
                country: ipData.country_name || 'Unknown',
                countryCode: ipData.country_code || 'Unknown',
                region: ipData.region || 'Unknown',
                city: ipData.city || 'Unknown',
                postal: ipData.postal || 'Unknown',
                latitude: ipData.latitude || null,
                longitude: ipData.longitude || null,
                timezone: ipData.timezone || 'Unknown',
                isp: ipData.org || 'Unknown',
                asn: ipData.asn || 'Unknown',
                network: ipData.network || 'Unknown'
            };
        } catch (error) {
            console.error('Error getting IP information:', error);
            return { error: error.message };
        }
    }

    async getDomainInfo(hostname) {
        try {
            // Extract the root domain for WHOIS lookup
            const rootDomain = this.extractRootDomain(hostname);
            
            // Basic domain information that can be gathered without WHOIS
            const domainInfo = {
                domain: hostname,
                rootDomain: rootDomain,
                subdomain: hostname !== rootDomain ? hostname.replace(`.${rootDomain}`, '') : null,
                tld: rootDomain.split('.').pop(),
                isSubdomain: hostname !== rootDomain,
                domainAge: null, // Would require WHOIS data
                registrar: null, // Would require WHOIS data
                nameservers: [],
                status: 'active' // Assuming active if resolvable
            };

            // Get nameservers from DNS
            try {
                const nsResponse = await fetch(`${this.apiEndpoints.dns}?name=${rootDomain}&type=NS`);
                const nsData = await nsResponse.json();
                
                if (nsData.Answer) {
                    domainInfo.nameservers = nsData.Answer.map(record => record.data);
                }
            } catch (error) {
                console.error('Error getting nameservers:', error);
            }

            return domainInfo;
        } catch (error) {
            console.error('Error getting domain info:', error);
            return { error: error.message };
        }
    }

    async getGeoLocation(hostname) {
        try {
            const dnsResponse = await fetch(`${this.apiEndpoints.dns}?name=${hostname}&type=A`);
            const dnsData = await dnsResponse.json();
            
            if (!dnsData.Answer || dnsData.Answer.length === 0) {
                return { error: 'Could not resolve IP for geolocation' };
            }

            const ipAddress = dnsData.Answer[0].data;
            const geoResponse = await fetch(`${this.apiEndpoints.ipInfo}/${ipAddress}/json/`);
            const geoData = await geoResponse.json();

            return {
                ip: ipAddress,
                country: geoData.country_name || 'Unknown',
                countryCode: geoData.country_code || 'Unknown',
                region: geoData.region || 'Unknown',
                city: geoData.city || 'Unknown',
                coordinates: {
                    latitude: geoData.latitude || null,
                    longitude: geoData.longitude || null
                },
                timezone: geoData.timezone || 'Unknown',
                isp: geoData.org || 'Unknown'
            };
        } catch (error) {
            console.error('Error getting geolocation:', error);
            return { error: error.message };
        }
    }

    async checkDomainSecurity(hostname) {
        const securityChecks = {
            dnssec: false,
            spf: false,
            dmarc: false,
            dkim: false,
            caa: false,
            securityHeaders: {},
            sslStatus: null
        };

        try {
            // Check for SPF record
            const spfResponse = await fetch(`${this.apiEndpoints.dns}?name=${hostname}&type=TXT`);
            const spfData = await spfResponse.json();
            
            if (spfData.Answer) {
                securityChecks.spf = spfData.Answer.some(record => 
                    record.data.includes('v=spf1')
                );
            }

            // Check for DMARC record
            const dmarcResponse = await fetch(`${this.apiEndpoints.dns}?name=_dmarc.${hostname}&type=TXT`);
            const dmarcData = await dmarcResponse.json();
            
            if (dmarcData.Answer) {
                securityChecks.dmarc = dmarcData.Answer.some(record => 
                    record.data.includes('v=DMARC1')
                );
            }

            // Check for CAA record
            const caaResponse = await fetch(`${this.apiEndpoints.dns}?name=${hostname}&type=CAA`);
            const caaData = await caaResponse.json();
            
            securityChecks.caa = caaData.Answer && caaData.Answer.length > 0;

            // Check SSL status
            try {
                const sslResponse = await fetch(`https://${hostname}`, { method: 'HEAD' });
                securityChecks.sslStatus = {
                    isSecure: sslResponse.url.startsWith('https://'),
                    protocol: sslResponse.url.split(':')[0],
                    status: sslResponse.status
                };
            } catch (error) {
                securityChecks.sslStatus = {
                    isSecure: false,
                    error: 'SSL connection failed'
                };
            }

        } catch (error) {
            console.error('Error checking domain security:', error);
        }

        return securityChecks;
    }

    async performPortScan(hostname, ports = [21, 22, 23, 25, 53, 80, 110, 143, 443, 993, 995]) {
        const results = [];
        
        // Note: Actual port scanning is limited by browser security
        // This provides what information we can gather
        
        for (const port of ports) {
            const result = {
                port: port,
                service: this.getServiceName(port),
                status: 'unknown',
                banner: null,
                responseTime: null
            };

            try {
                if (port === 80) {
                    const startTime = performance.now();
                    const response = await fetch(`http://${hostname}:${port}`, {
                        method: 'HEAD',
                        mode: 'no-cors',
                        signal: AbortSignal.timeout(5000)
                    });
                    const endTime = performance.now();
                    
                    result.status = 'open';
                    result.responseTime = endTime - startTime;
                    result.banner = response.headers.get('server') || 'HTTP service';
                } else if (port === 443) {
                    const startTime = performance.now();
                    const response = await fetch(`https://${hostname}:${port}`, {
                        method: 'HEAD',
                        mode: 'no-cors',
                        signal: AbortSignal.timeout(5000)
                    });
                    const endTime = performance.now();
                    
                    result.status = 'open';
                    result.responseTime = endTime - startTime;
                    result.banner = response.headers.get('server') || 'HTTPS service';
                } else {
                    // For other ports, we can't directly test from browser
                    // Provide educated guess based on common configurations
                    result.status = this.estimatePortStatus(port, hostname);
                }
            } catch (error) {
                result.status = 'closed';
                result.error = error.message;
            }

            results.push(result);
        }

        return results;
    }

    getServiceName(port) {
        const services = {
            21: 'FTP',
            22: 'SSH',
            23: 'Telnet',
            25: 'SMTP',
            53: 'DNS',
            80: 'HTTP',
            110: 'POP3',
            143: 'IMAP',
            443: 'HTTPS',
            993: 'IMAPS',
            995: 'POP3S',
            3389: 'RDP',
            5432: 'PostgreSQL',
            3306: 'MySQL',
            1433: 'MSSQL',
            6379: 'Redis',
            8080: 'HTTP-Alt',
            8443: 'HTTPS-Alt'
        };
        return services[port] || 'Unknown';
    }

    estimatePortStatus(port, hostname) {
        // This is a heuristic-based approach since we can't actually scan ports
        const commonOpenPorts = [80, 443];
        const commonClosedPorts = [21, 22, 23];
        
        if (commonOpenPorts.includes(port)) return 'likely-open';
        if (commonClosedPorts.includes(port)) return 'likely-closed';
        
        return 'unknown';
    }

    getIpVersion(ip) {
        if (ip.includes(':')) return 'IPv6';
        if (ip.includes('.')) return 'IPv4';
        return 'Unknown';
    }

    extractRootDomain(hostname) {
        // Simple root domain extraction
        const parts = hostname.split('.');
        if (parts.length <= 2) return hostname;
        
        // Handle common TLDs
        const commonTlds = ['co.uk', 'com.au', 'co.jp', 'co.nz', 'co.za'];
        const lastTwoParts = parts.slice(-2).join('.');
        
        if (commonTlds.includes(lastTwoParts)) {
            return parts.slice(-3).join('.');
        }
        
        return parts.slice(-2).join('.');
    }

    async getSubdomainInfo(hostname) {
        const subdomains = [];
        const commonSubdomains = [
            'www', 'mail', 'ftp', 'admin', 'blog', 'shop', 'api', 'dev', 'test', 'staging'
        ];

        for (const subdomain of commonSubdomains) {
            const fullDomain = `${subdomain}.${hostname}`;
            try {
                const response = await fetch(`${this.apiEndpoints.dns}?name=${fullDomain}&type=A`);
                const data = await response.json();
                
                if (data.Answer && data.Answer.length > 0) {
                    subdomains.push({
                        subdomain: subdomain,
                        fullDomain: fullDomain,
                        ip: data.Answer[0].data,
                        active: true
                    });
                }
            } catch (error) {
                // Subdomain doesn't exist or error occurred
            }
        }

        return subdomains;
    }

    async generateDomainReport(hostname) {
        try {
            const analysis = await this.analyzeDomain(hostname);
            const subdomains = await this.getSubdomainInfo(hostname);
            
            const report = {
                hostname: hostname,
                timestamp: new Date().toISOString(),
                summary: {
                    ip: analysis.ip?.ip || 'Unknown',
                    country: analysis.geo?.country || 'Unknown',
                    isp: analysis.ip?.isp || 'Unknown',
                    dnsRecordCount: this.countDnsRecords(analysis.dns),
                    subdomainCount: subdomains.length,
                    securityScore: this.calculateSecurityScore(analysis.security)
                },
                details: analysis,
                subdomains: subdomains,
                recommendations: this.generateRecommendations(analysis)
            };

            return report;
        } catch (error) {
            console.error('Error generating domain report:', error);
            return { error: error.message };
        }
    }

    countDnsRecords(dnsRecords) {
        if (!dnsRecords || typeof dnsRecords !== 'object') return 0;
        
        let count = 0;
        Object.values(dnsRecords).forEach(records => {
            if (Array.isArray(records)) {
                count += records.length;
            }
        });
        
        return count;
    }

    calculateSecurityScore(securityChecks) {
        if (!securityChecks || typeof securityChecks !== 'object') return 0;
        
        let score = 0;
        let totalChecks = 0;
        
        if (securityChecks.spf) score += 20;
        totalChecks += 20;
        
        if (securityChecks.dmarc) score += 20;
        totalChecks += 20;
        
        if (securityChecks.caa) score += 15;
        totalChecks += 15;
        
        if (securityChecks.sslStatus?.isSecure) score += 25;
        totalChecks += 25;
        
        if (securityChecks.dnssec) score += 20;
        totalChecks += 20;
        
        return totalChecks > 0 ? Math.round((score / totalChecks) * 100) : 0;
    }

    generateRecommendations(analysis) {
        const recommendations = [];
        
        if (!analysis.security?.spf) {
            recommendations.push({
                type: 'security',
                priority: 'high',
                title: 'Add SPF Record',
                description: 'Implement SPF record to prevent email spoofing',
                impact: 'Email security'
            });
        }
        
        if (!analysis.security?.dmarc) {
            recommendations.push({
                type: 'security',
                priority: 'high',
                title: 'Add DMARC Policy',
                description: 'Implement DMARC policy for email authentication',
                impact: 'Email security'
            });
        }
        
        if (!analysis.security?.sslStatus?.isSecure) {
            recommendations.push({
                type: 'security',
                priority: 'critical',
                title: 'Enable HTTPS',
                description: 'Implement SSL/TLS certificate for secure connections',
                impact: 'Data protection'
            });
        }
        
        if (!analysis.security?.caa) {
            recommendations.push({
                type: 'security',
                priority: 'medium',
                title: 'Add CAA Record',
                description: 'Implement CAA record to control certificate issuance',
                impact: 'Certificate security'
            });
        }
        
        return recommendations;
    }
}

// Export for use in popup
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DomainAnalyzer;
} else {
    window.DomainAnalyzer = DomainAnalyzer;
}
