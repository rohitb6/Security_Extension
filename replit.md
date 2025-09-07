# Qlyzer - Website Analysis & Security Auditor

## Overview

Qlyzer is a Chrome browser extension that provides comprehensive website analysis, security auditing, and technology detection capabilities. The extension analyzes websites in real-time, offering insights into security vulnerabilities, technology stacks, network information, and domain details. It features both free and premium tiers, with advanced features like port scanning available through Stripe-based subscription payments.

## User Preferences

Preferred communication style: Simple, everyday language.
Extension design preferences: Poppins font, luxury gradient colors (indigo to purple to pink), 600px width, comprehensive analysis features, fixed scrollbar issues
Payment model: One-time Pro purchase ($9.99) with no authentication required, stored in Chrome storage until extension deletion
Branding: App name "Qlyzer", developed with Qwegle (qwegle.com), modern luxury color scheme
Feature requirements: Auto-scan vulnerability detection, comprehensive OWASP security checks, XSS/SQL injection detection, detailed DNS records, report download functionality

## System Architecture

### Extension Architecture
The application follows the Chrome Extension Manifest V3 architecture with distinct components:

**Background Service Worker**: Handles web request interception, security header analysis, and message routing between components. Uses chrome.webRequest API to capture and analyze HTTP headers for security assessment.

**Content Script**: Injected into all web pages to gather DOM-based information including meta tags, scripts, links, images, and page structure. Runs at document idle to ensure complete page loading before analysis.

**Popup Interface**: Primary user interface built with HTML/CSS/JavaScript, featuring tabbed navigation for different analysis categories (Overview, Security, Technology, Network). Uses Chart.js for data visualization and FontAwesome for icons.

**Library System**: Modular analysis libraries handle specific functionality:
- `security-analyzer.js`: Performs comprehensive security audits including transport security, content security policy, and vulnerability detection
- `tech-detector.js`: Identifies frontend frameworks, backend technologies, and third-party services through pattern matching
- `domain-analyzer.js`: Handles DNS lookups, IP geolocation, and domain information gathering
- `stripe-handler.js`: Manages premium subscription payments and feature unlocking

### Data Flow Pattern
Analysis follows a request-response pattern where the popup requests data from content scripts and background workers. Results are processed through specialized analyzer classes that generate structured reports with scoring systems and recommendations.

### Security Model
The extension uses Chrome's permission system with minimal required permissions. Security analysis is performed client-side to avoid sending sensitive data to external servers. Headers and page data are stored temporarily in session storage for analysis purposes.

### Premium Feature System
Two-tier architecture with free and premium functionality. Premium features are unlocked through one-time $9.99 payment and stored in Chrome's local storage. Advanced vulnerability scanning, comprehensive OWASP security audits, detailed DNS analysis, and port scanning require Pro upgrade.

### Vulnerability Scanning System
Comprehensive security analysis including XSS detection, SQL injection checks, CSRF protection verification, OWASP Top 10 compliance testing, security header analysis, and sensitive data exposure detection. Auto-scan functionality triggers on website visits when enabled.

### Enhanced Network Analysis
Detailed DNS record display (A, AAAA, MX, TXT, CNAME, NS, SOA), geolocation data, ISP information, and comprehensive network infrastructure analysis.

### Cross-Browser Compatibility Tracker
Comprehensive compatibility analysis across Chrome, Firefox, Safari, and Edge browsers. Features include CSS feature detection, JavaScript API compatibility checking, HTML element support analysis, mobile optimization assessment, and detailed compatibility reports with recommendations for improving cross-browser support.

## External Dependencies

**Payment Processing**: Stripe API integration for subscription management and payment processing. Uses Stripe Elements for secure payment form handling with custom theming.

**Chart Visualization**: Chart.js library for rendering security scores, performance metrics, and analysis results in graphical format.

**Icon System**: FontAwesome CDN for consistent iconography throughout the interface.

**DNS Services**: Google DNS API for domain resolution and DNS record lookups.

**IP Information**: ipapi.co service for IP geolocation and network information.

**Domain Analysis**: whoisfreaks.com API for domain registration and ownership data.

**Browser APIs**: Extensive use of Chrome Extension APIs including storage, tabs, webRequest, scripting, and runtime for core functionality.

The architecture prioritizes modularity, security, and user experience while maintaining compatibility with Chrome's extension security model and providing both free and premium feature sets.