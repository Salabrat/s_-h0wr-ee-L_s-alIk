// IndexedDB module for storing products with large media files
class ProductDatabase {
    constructor() {
        this.dbName = 'ProductsDB';
        this.dbVersion = 1;
        this.storeName = 'products';
        this.db = null;
    }

    // Initialize the database
    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => {
                reject(new Error('Failed to open database'));
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Create object store if it doesn't exist
                if (!db.objectStoreNames.contains(this.storeName)) {
                    const objectStore = db.createObjectStore(this.storeName, { keyPath: 'id' });
                    objectStore.createIndex('category', 'category', { unique: false });
                    objectStore.createIndex('tag', 'tag', { unique: false });
                }
            };
        });
    }

    // Get all products
    async getAllProducts() {
        if (!this.db) await this.init();
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readonly');
            const objectStore = transaction.objectStore(this.storeName);
            const request = objectStore.getAll();

            request.onsuccess = () => {
                resolve(request.result || []);
            };

            request.onerror = () => {
                reject(new Error('Failed to get products'));
            };
        });
    }

    // Save all products (replace all)
    async saveAllProducts(products) {
        if (!this.db) await this.init();
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const objectStore = transaction.objectStore(this.storeName);

            // Clear existing products
            const clearRequest = objectStore.clear();
            
            clearRequest.onsuccess = () => {
                // Add all products
                let addedCount = 0;
                
                if (products.length === 0) {
                    resolve();
                    return;
                }

                products.forEach(product => {
                    const addRequest = objectStore.add(product);
                    
                    addRequest.onsuccess = () => {
                        addedCount++;
                        if (addedCount === products.length) {
                            resolve();
                        }
                    };
                    
                    addRequest.onerror = () => {
                        reject(new Error('Failed to add product'));
                    };
                });
            };

            clearRequest.onerror = () => {
                reject(new Error('Failed to clear products'));
            };

            transaction.onerror = () => {
                reject(new Error('Transaction failed'));
            };
        });
    }

    // Add a single product
    async addProduct(product) {
        if (!this.db) await this.init();
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const objectStore = transaction.objectStore(this.storeName);
            const request = objectStore.add(product);

            request.onsuccess = () => {
                resolve();
            };

            request.onerror = () => {
                reject(new Error('Failed to add product'));
            };
        });
    }

    // Update a product
    async updateProduct(product) {
        if (!this.db) await this.init();
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const objectStore = transaction.objectStore(this.storeName);
            const request = objectStore.put(product);

            request.onsuccess = () => {
                resolve();
            };

            request.onerror = () => {
                reject(new Error('Failed to update product'));
            };
        });
    }

    // Delete a product
    async deleteProduct(id) {
        if (!this.db) await this.init();
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const objectStore = transaction.objectStore(this.storeName);
            const request = objectStore.delete(id);

            request.onsuccess = () => {
                resolve();
            };

            request.onerror = () => {
                reject(new Error('Failed to delete product'));
            };
        });
    }

    // Clear all products
    async clearAllProducts() {
        if (!this.db) await this.init();
        
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([this.storeName], 'readwrite');
            const objectStore = transaction.objectStore(this.storeName);
            const request = objectStore.clear();

            request.onsuccess = () => {
                resolve();
            };

            request.onerror = () => {
                reject(new Error('Failed to clear products'));
            };
        });
    }

    // Get database size info
    async getDatabaseInfo() {
        if (!this.db) await this.init();
        
        try {
            // Get estimate of storage usage
            if (navigator.storage && navigator.storage.estimate) {
                const estimate = await navigator.storage.estimate();
                return {
                    usage: estimate.usage || 0,
                    quota: estimate.quota || 0,
                    percentUsed: ((estimate.usage || 0) / (estimate.quota || 1)) * 100
                };
            }
            return null;
        } catch (error) {
            console.error('Failed to get storage info:', error);
            return null;
        }
    }

    // Migrate from localStorage to IndexedDB
    async migrateFromLocalStorage() {
        try {
            const localData = localStorage.getItem('products');
            if (localData) {
                const products = JSON.parse(localData);
                if (products && products.length > 0) {
                    await this.saveAllProducts(products);
                    // Keep localStorage as backup for now
                    console.log('Migrated', products.length, 'products to IndexedDB');
                }
            }
        } catch (error) {
            console.error('Migration failed:', error);
        }
    }
}

// Create global instance
window.productDB = new ProductDatabase();
