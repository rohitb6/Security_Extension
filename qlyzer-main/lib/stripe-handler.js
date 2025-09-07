// Stripe payment handler for Qlyzer extension

class StripeHandler {
    constructor() {
        this.stripe = null;
        this.elements = null;
        this.paymentElement = null;
        this.isInitialized = false;
        this.publicKey = 'pk_test_TGZjYWtkc2Zmc2Rmcw'; // Placeholder - will be replaced with real key
        this.amount = 999; // $9.99 in cents
    }

    async initialize() {
        try {
            if (this.isInitialized) return true;

            // Initialize Stripe
            this.stripe = Stripe(this.publicKey);
            
            // Create Elements instance with custom theme
            this.elements = this.stripe.elements({
                appearance: {
                    theme: 'night',
                    variables: {
                        colorPrimary: '#6B46C1',
                        colorBackground: '#1A1A2E',
                        colorText: '#E2E8F0',
                        colorDanger: '#EF4444',
                        fontFamily: 'Segoe UI, system-ui, sans-serif',
                        spacingUnit: '4px',
                        borderRadius: '8px',
                        colorIcon: '#94A3B8',
                        colorTextSecondary: '#64748B'
                    },
                    rules: {
                        '.Input': {
                            backgroundColor: '#16213E',
                            border: '1px solid #334155',
                            boxShadow: 'none'
                        },
                        '.Input:focus': {
                            border: '1px solid #6B46C1',
                            boxShadow: '0 0 0 1px #6B46C1'
                        },
                        '.Label': {
                            color: '#E2E8F0',
                            fontWeight: '500'
                        }
                    }
                }
            });

            this.isInitialized = true;
            return true;
        } catch (error) {
            console.error('Error initializing Stripe:', error);
            return false;
        }
    }

    async createPaymentIntent() {
        try {
            // In a real implementation, this would call your server
            // For extension purposes, we'll simulate the client secret generation
            const clientSecret = await this.simulatePaymentIntentCreation();
            return clientSecret;
        } catch (error) {
            console.error('Error creating payment intent:', error);
            throw error;
        }
    }

    async simulatePaymentIntentCreation() {
        // Simulate server-side payment intent creation
        // In a real implementation, you would call your backend API
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve('pi_demo_1234567890_secret_abcdefghijklmnop');
            }, 1000);
        });
    }

    async mountPaymentElement(containerSelector) {
        try {
            if (!this.isInitialized) {
                await this.initialize();
            }

            // Create payment element
            this.paymentElement = this.elements.create('payment', {
                layout: {
                    type: 'accordion',
                    defaultCollapsed: false,
                    radios: false,
                    spacedAccordionItems: true
                },
                fields: {
                    billingDetails: {
                        name: 'auto',
                        email: 'auto',
                        phone: 'never',
                        address: {
                            country: 'auto',
                            postalCode: 'auto'
                        }
                    }
                }
            });

            // Mount the element
            this.paymentElement.mount(containerSelector);

            // Add event listeners
            this.paymentElement.on('ready', () => {
                console.log('Payment element ready');
            });

            this.paymentElement.on('change', (event) => {
                this.handleElementChange(event);
            });

            return true;
        } catch (error) {
            console.error('Error mounting payment element:', error);
            return false;
        }
    }

    handleElementChange(event) {
        const purchaseButton = document.getElementById('purchase-btn');
        
        if (event.complete) {
            purchaseButton?.removeAttribute('disabled');
        } else if (event.error) {
            purchaseButton?.setAttribute('disabled', 'true');
            this.showError(event.error.message);
        }
    }

    async processPayment() {
        try {
            if (!this.stripe || !this.elements) {
                throw new Error('Stripe not initialized');
            }

            const purchaseButton = document.getElementById('purchase-btn');
            if (purchaseButton) {
                purchaseButton.disabled = true;
                purchaseButton.textContent = 'Processing...';
            }

            // Create payment intent
            const clientSecret = await this.createPaymentIntent();

            // Confirm payment
            const { error, paymentIntent } = await this.stripe.confirmPayment({
                elements: this.elements,
                clientSecret: clientSecret,
                confirmParams: {
                    return_url: chrome.runtime.getURL('popup/popup.html'),
                    payment_method_data: {
                        billing_details: {
                            name: 'Qlyzer Pro User'
                        }
                    }
                },
                redirect: 'if_required'
            });

            if (error) {
                throw error;
            }

            if (paymentIntent.status === 'succeeded') {
                await this.handleSuccessfulPayment(paymentIntent);
                return { success: true, paymentIntent };
            } else {
                throw new Error(`Payment status: ${paymentIntent.status}`);
            }

        } catch (error) {
            console.error('Payment processing error:', error);
            this.handlePaymentError(error);
            return { success: false, error: error.message };
        } finally {
            const purchaseButton = document.getElementById('purchase-btn');
            if (purchaseButton) {
                purchaseButton.disabled = false;
                purchaseButton.textContent = 'Purchase Pro';
            }
        }
    }

    async handleSuccessfulPayment(paymentIntent) {
        try {
            // Store pro status in Chrome storage
            const proData = {
                isPro: true,
                purchaseDate: new Date().toISOString(),
                paymentIntentId: paymentIntent.id,
                amount: paymentIntent.amount,
                currency: paymentIntent.currency,
                expiryDate: null // One-time purchase, no expiry
            };

            await chrome.storage.local.set({ qlyzer_pro: true, qlyzer_pro_data: proData });

            // Show success message
            this.showSuccess('Welcome to Qlyzer Pro! Your purchase was successful.');

            // Update UI
            this.updateUIForProUser();

            // Close modal after delay
            setTimeout(() => {
                const modal = document.getElementById('upgradeModal');
                if (modal) {
                    modal.style.display = 'none';
                }
            }, 2000);

        } catch (error) {
            console.error('Error handling successful payment:', error);
        }
    }

    handlePaymentError(error) {
        let message = 'Payment failed. Please try again.';
        
        if (error.type === 'card_error' || error.type === 'validation_error') {
            message = error.message;
        } else if (error.type === 'invalid_request_error') {
            message = 'Invalid payment request. Please contact support.';
        }

        this.showError(message);
    }

    showError(message) {
        // Create or update error display
        let errorElement = document.getElementById('stripe-error');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.id = 'stripe-error';
            errorElement.style.cssText = `
                color: #EF4444;
                background: rgba(239, 68, 68, 0.1);
                border: 1px solid #EF4444;
                border-radius: 6px;
                padding: 12px;
                margin-top: 12px;
                font-size: 14px;
                text-align: center;
            `;
            
            const stripeContainer = document.getElementById('stripe-elements');
            if (stripeContainer) {
                stripeContainer.appendChild(errorElement);
            }
        }
        
        errorElement.textContent = message;
        errorElement.style.display = 'block';

        // Hide error after 5 seconds
        setTimeout(() => {
            if (errorElement) {
                errorElement.style.display = 'none';
            }
        }, 5000);
    }

    showSuccess(message) {
        // Create success display
        const successElement = document.createElement('div');
        successElement.style.cssText = `
            color: #10B981;
            background: rgba(16, 185, 129, 0.1);
            border: 1px solid #10B981;
            border-radius: 6px;
            padding: 12px;
            margin-top: 12px;
            font-size: 14px;
            text-align: center;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        `;
        
        successElement.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        `;
        
        const stripeContainer = document.getElementById('stripe-elements');
        if (stripeContainer) {
            // Clear any existing messages
            const existingError = document.getElementById('stripe-error');
            if (existingError) {
                existingError.remove();
            }
            
            stripeContainer.appendChild(successElement);
        }
    }

    updateUIForProUser() {
        // Update pro badge
        const proBadge = document.getElementById('proBadge');
        if (proBadge) {
            proBadge.style.display = 'flex';
        }

        // Update port scan section
        const portScanPro = document.getElementById('portScanPro');
        const portResults = document.getElementById('portResults');
        
        if (portScanPro) {
            portScanPro.style.display = 'none';
        }
        
        if (portResults) {
            portResults.style.display = 'block';
        }

        // Trigger port scan if on network tab
        const networkTab = document.getElementById('network');
        if (networkTab && networkTab.classList.contains('active')) {
            // Trigger port scan
            if (window.runPortScan && typeof window.runPortScan === 'function') {
                window.runPortScan();
            }
        }
    }

    async checkProStatus() {
        try {
            const result = await chrome.storage.local.get(['qlyzer_pro', 'qlyzer_pro_data']);
            const isPro = result.qlyzer_pro || false;
            const proData = result.qlyzer_pro_data || null;

            return {
                isPro: isPro,
                data: proData
            };
        } catch (error) {
            console.error('Error checking pro status:', error);
            return { isPro: false, data: null };
        }
    }

    async resetProStatus() {
        try {
            await chrome.storage.local.remove(['qlyzer_pro', 'qlyzer_pro_data']);
            
            // Update UI to show non-pro state
            const proBadge = document.getElementById('proBadge');
            if (proBadge) {
                proBadge.style.display = 'none';
            }

            const portScanPro = document.getElementById('portScanPro');
            const portResults = document.getElementById('portResults');
            
            if (portScanPro) {
                portScanPro.style.display = 'block';
            }
            
            if (portResults) {
                portResults.style.display = 'none';
            }

            return true;
        } catch (error) {
            console.error('Error resetting pro status:', error);
            return false;
        }
    }

    cleanup() {
        if (this.paymentElement) {
            this.paymentElement.unmount();
            this.paymentElement = null;
        }
        
        // Remove any error messages
        const errorElement = document.getElementById('stripe-error');
        if (errorElement) {
            errorElement.remove();
        }
    }

    // Utility method to format currency
    formatCurrency(amount, currency = 'USD') {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2
        }).format(amount / 100);
    }

    // Method to handle subscription-based billing (if needed in future)
    async createSubscription() {
        // This would be implemented if subscription billing is needed
        // For now, Qlyzer uses one-time payments
        throw new Error('Subscription billing not implemented');
    }
}

// Export for use in popup
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StripeHandler;
} else {
    window.StripeHandler = StripeHandler;
}
