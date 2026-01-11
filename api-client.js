// API Client for server communication
class ProductAPI {
    constructor() {
        // Use relative URL to work with the same origin
        this.baseURL = window.location.origin + '/api';
    }

    // Get all products from server
    async getProducts() {
        try {
            const response = await fetch(`${this.baseURL}/products`);
            const data = await response.json();
            
            if (data.success) {
                return data.products;
            } else {
                throw new Error(data.error || 'Failed to fetch products');
            }
        } catch (error) {
            console.error('Error fetching products:', error);
            throw error;
        }
    }

    // Save all products (replace all)
    async saveAllProducts(products) {
        try {
            const response = await fetch(`${this.baseURL}/products`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ products })
            });
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error || 'Failed to save products');
            }
            
            return true;
        } catch (error) {
            console.error('Error saving products:', error);
            throw error;
        }
    }

    // Add a single product
    async addProduct(product) {
        try {
            const response = await fetch(`${this.baseURL}/products/add`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(product)
            });
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error || 'Failed to add product');
            }
            
            return true;
        } catch (error) {
            console.error('Error adding product:', error);
            throw error;
        }
    }

    // Update a product
    async updateProduct(id, product) {
        try {
            const response = await fetch(`${this.baseURL}/products/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(product)
            });
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error || 'Failed to update product');
            }
            
            return true;
        } catch (error) {
            console.error('Error updating product:', error);
            throw error;
        }
    }

    // Delete a product
    async deleteProduct(id) {
        try {
            const response = await fetch(`${this.baseURL}/products/${id}`, {
                method: 'DELETE'
            });
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error || 'Failed to delete product');
            }
            
            return true;
        } catch (error) {
            console.error('Error deleting product:', error);
            throw error;
        }
    }

    // Clear all products
    async clearAllProducts() {
        try {
            const response = await fetch(`${this.baseURL}/products`, {
                method: 'DELETE'
            });
            
            const data = await response.json();
            
            if (!data.success) {
                throw new Error(data.error || 'Failed to clear products');
            }
            
            return true;
        } catch (error) {
            console.error('Error clearing products:', error);
            throw error;
        }
    }

    // Check server health
    async checkHealth() {
        try {
            const response = await fetch(`${this.baseURL}/health`);
            const data = await response.json();
            return data.success;
        } catch (error) {
            console.error('Server health check failed:', error);
            return false;
        }
    }

    // Get site settings
    async getSettings() {
        try {
            const response = await fetch(`${this.baseURL}/settings`);
            const data = await response.json();
            if (data.success) {
                return data.settings;
            } else {
                throw new Error(data.error || 'Failed to fetch settings');
            }
        } catch (error) {
            console.error('Error fetching settings:', error);
            throw error;
        }
    }

    // Save site settings
    async saveSettings(settings) {
        try {
            const response = await fetch(`${this.baseURL}/settings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(settings)
            });
            const data = await response.json();
            if (!data.success) {
                throw new Error(data.error || 'Failed to save settings');
            }
            return true;
        } catch (error) {
            console.error('Error saving settings:', error);
            throw error;
        }
    }
}

// Create global instance
window.productAPI = new ProductAPI();
