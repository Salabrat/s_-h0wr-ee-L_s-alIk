// Admin Panel JavaScript
class ProductManager {
    constructor() {
        this.products = [];
        this.db = window.productDB;
        this.api = window.productAPI;
        this.useServer = true; // Flag to use server or local storage
        this.initAsync();
    }

    async initAsync() {
        try {
            // Check if server is available
            const serverAvailable = await this.api.checkHealth();
            this.useServer = serverAvailable;
            
            if (serverAvailable) {
                console.log('Server is available, using server storage');
            } else {
                console.log('Server not available, using local storage');
                // Ensure database is initialized for local storage
                await this.db.init();
            }
            
            await this.loadProducts();
            this.setupEventListeners();
            this.renderProducts();
            this.loadSettings(); // Load site settings
        } catch (error) {
            console.error('Failed to initialize:', error);
            // Fallback to localStorage only mode
            this.useServer = false;
            await this.db.init();
            this.setupEventListeners();
            this.renderProducts();
        }
    }

    init() {
        // Keep for compatibility, actual init is in initAsync
    }

    setupEventListeners() {
        // Form submit
        const form = document.getElementById('product-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await this.addProduct();
            } catch (error) {
                console.error('Error adding product:', error);
                this.showNotification('Ошибка при добавлении продукта: ' + error.message, 'danger');
            }
        });

        // Clear form
        document.getElementById('clear-form').addEventListener('click', () => {
            form.reset();
            document.getElementById('image-preview').innerHTML = '';
            document.getElementById('video-preview').innerHTML = '';
            document.getElementById('additional-images-preview').innerHTML = '';
        });

        // Image/Video preview for product cover
        document.getElementById('product-image').addEventListener('change', (e) => {
            this.handleMediaPreview(e, 'image-preview');
        });

        document.getElementById('edit-product-image').addEventListener('change', (e) => {
            this.handleMediaPreview(e, 'edit-image-preview');
        });

        // Video preview
        document.getElementById('product-video').addEventListener('change', (e) => {
            this.handleVideoPreview(e, 'video-preview');
        });

        document.getElementById('edit-product-video').addEventListener('change', (e) => {
            this.handleVideoPreview(e, 'edit-video-preview');
        });

        // Additional images preview
        document.getElementById('product-additional-images').addEventListener('change', (e) => {
            this.handleMultipleImagesPreview(e, 'additional-images-preview');
        });

        document.getElementById('edit-product-additional-images').addEventListener('change', (e) => {
            this.handleMultipleImagesPreview(e, 'edit-additional-images-preview');
        });

        // Export/Import removed

        // Edit modal
        const modal = document.getElementById('edit-modal');
        const closeBtn = modal.querySelector('.close');
        const closeModalBtn = modal.querySelector('.close-modal');
        
        closeBtn.onclick = () => this.closeModal();
        closeModalBtn.onclick = () => this.closeModal();
        
        window.onclick = (event) => {
            if (event.target == modal) {
                this.closeModal();
            }
        };

        // Edit form submit
        document.getElementById('edit-product-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateProduct();
        });

        // Site settings form
        const settingsForm = document.getElementById('site-settings-form');
        settingsForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                await this.saveSettings();
            } catch (error) {
                console.error('Error saving settings:', error);
                this.showNotification('Ошибка при сохранении настроек: ' + error.message, 'danger');
            }
        });
    }

    handleImagePreview(event, previewId) {
        const file = event.target.files[0];
        const preview = document.getElementById(previewId);
        
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.innerHTML = `<img src="${e.target.result}" alt="Preview" style="max-width: 200px; max-height: 150px; margin-top: 10px; border-radius: 8px;">`;
            };
            reader.readAsDataURL(file);
        } else {
            preview.innerHTML = '';
        }
    }

    handleMediaPreview(event, previewId) {
        const file = event.target.files[0];
        const preview = document.getElementById(previewId);
        
        if (file) {
            if (file.type.startsWith('video/')) {
                // Handle video preview
                const url = URL.createObjectURL(file);
                preview.innerHTML = `
                    <video controls style="max-width: 300px; max-height: 200px; margin-top: 10px; border-radius: 8px;">
                        <source src="${url}" type="${file.type}">
                        Your browser does not support the video tag.
                    </video>
                    <p style="margin-top: 5px; font-size: 0.85rem; color: var(--text-secondary);">${file.name}</p>
                `;
            } else if (file.type.startsWith('image/')) {
                // Handle image preview
                const reader = new FileReader();
                reader.onload = (e) => {
                    preview.innerHTML = `<img src="${e.target.result}" alt="Preview" style="max-width: 200px; max-height: 150px; margin-top: 10px; border-radius: 8px;">`;
                };
                reader.readAsDataURL(file);
            }
        } else {
            preview.innerHTML = '';
        }
    }

    handleVideoPreview(event, previewId) {
        const file = event.target.files[0];
        const preview = document.getElementById(previewId);
        
        if (file) {
            const url = URL.createObjectURL(file);
            preview.innerHTML = `
                <video controls style="max-width: 300px; max-height: 200px; margin-top: 10px; border-radius: 8px;">
                    <source src="${url}" type="${file.type}">
                    Your browser does not support the video tag.
                </video>
                <p style="margin-top: 5px; font-size: 0.85rem; color: var(--text-secondary);">${file.name}</p>
            `;
        } else {
            preview.innerHTML = '';
        }
    }

    handleMultipleImagesPreview(event, previewId) {
        const files = Array.from(event.target.files).slice(0, 4); // Maximum 4 files
        const preview = document.getElementById(previewId);
        
        if (files.length > 0) {
            preview.innerHTML = '';
            const container = document.createElement('div');
            container.style.cssText = 'display: flex; gap: 10px; flex-wrap: wrap; margin-top: 10px;';
            
            files.forEach((file, index) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const imgWrapper = document.createElement('div');
                    imgWrapper.style.cssText = 'position: relative;';
                    imgWrapper.innerHTML = `
                        <img src="${e.target.result}" alt="Preview ${index + 1}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 8px;">
                        <span style="position: absolute; top: 5px; right: 5px; background: rgba(0,0,0,0.7); color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 0.75rem;">${index + 1}</span>
                    `;
                    container.appendChild(imgWrapper);
                };
                reader.readAsDataURL(file);
            });
            
            preview.appendChild(container);
            
            if (files.length === 4) {
                preview.innerHTML += '<p style="margin-top: 5px; color: var(--success); font-size: 0.85rem;">Максимум достигнут (4 фото)</p>';
            }
        } else {
            preview.innerHTML = '';
        }
    }

    async fileToBase64(file, maxWidth = 800) {
        return new Promise((resolve, reject) => {
            // Check file size (limit to 500KB for images)
            if (file.type.startsWith('image/') && file.size > 500 * 1024) {
                // Compress image if too large
                this.compressImage(file, maxWidth).then(compressedFile => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(reader.result);
                    reader.onerror = error => reject(error);
                    reader.readAsDataURL(compressedFile);
                }).catch(reject);
            } else if (file.type.startsWith('video/') && file.size > 100 * 1024 * 1024) {
                // Video files larger than 100MB are rejected
                reject(new Error('Видео файл слишком большой (максимум 100MB)'));
            } else {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = error => reject(error);
                reader.readAsDataURL(file);
            }
        });
    }

    async compressImage(file, maxWidth) {
        return new Promise((resolve) => {
            const img = new Image();
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            img.onload = () => {
                let width = img.width;
                let height = img.height;
                
                // Calculate new dimensions
                if (width > maxWidth) {
                    height = (maxWidth / width) * height;
                    width = maxWidth;
                }
                
                canvas.width = width;
                canvas.height = height;
                
                // Draw and compress
                ctx.drawImage(img, 0, 0, width, height);
                
                canvas.toBlob((blob) => {
                    resolve(new File([blob], file.name, {
                        type: 'image/jpeg',
                        lastModified: Date.now()
                    }));
                }, 'image/jpeg', 0.7); // 70% quality
            };
            
            img.src = URL.createObjectURL(file);
        });
    }

    async loadProducts() {
        try {
            if (this.useServer) {
                // Load from server
                this.products = await this.api.getProducts();
                console.log('Loaded products from server:', this.products.length);
                
                // Also save to local storage as backup
                await this.saveToLocalStorage();
            } else {
                // Load from local storage
                // First, try to migrate from localStorage if needed
                await this.db.migrateFromLocalStorage();
                // Load products from IndexedDB
                this.products = await this.db.getAllProducts();
                return this.products;
            }
        } catch (error) {
            console.error('Failed to load products:', error);
            // Fallback to localStorage if IndexedDB fails
            const stored = localStorage.getItem('products');
            if (stored) {
                try {
                    this.products = JSON.parse(stored);
                    return this.products;
                } catch (e) {
                    console.error('Failed to parse products:', e);
                    this.products = [];
                    return [];
                }
            }
            this.products = [];
            return [];
        }
    }

    async saveProducts() {
        if (this.useServer) {
            try {
                // Save to server
                await this.api.saveAllProducts(this.products);
                console.log('Products saved to server');
                
                // Also save to local storage as backup
                await this.saveToLocalStorage();
                
                // Trigger update event
                window.dispatchEvent(new Event('productsUpdated'));
            } catch (error) {
                console.error('Failed to save to server:', error);
                throw new Error('Не удалось сохранить на сервер: ' + error.message);
            }
        } else {
            // Save to local storage only
            await this.saveToLocalStorage();
        }
    }
    
    async saveToLocalStorage() {
        let savedToLocalStorage = false;
        let savedToIndexedDB = false;
        
        // First, always try to save to localStorage for cross-browser compatibility
        try {
            localStorage.setItem('products', JSON.stringify(this.products));
            savedToLocalStorage = true;
            console.log('Saved to localStorage successfully');
        } catch (localError) {
            console.warn('Could not save to localStorage:', localError);
            // Continue to try IndexedDB even if localStorage fails
        }
        
        // Then save to IndexedDB for large file support
        try {
            // Ensure database is initialized
            if (!this.db.db) {
                await this.db.init();
            }
            
            // Save to IndexedDB
            await this.db.saveAllProducts(this.products);
            savedToIndexedDB = true;
            console.log('Saved to IndexedDB successfully');
        } catch (error) {
            console.error('Failed to save to IndexedDB:', error);
        }
        
        // If at least one save succeeded, trigger update event
        if (savedToLocalStorage || savedToIndexedDB) {
            window.dispatchEvent(new Event('productsUpdated'));
        } else {
            // Both failed - throw error
            throw new Error('Failed to save data to any storage');
        }
    }

    async addProduct() {
        const form = document.getElementById('product-form');
        const formData = new FormData(form);
        
        // Validate required fields
        const name = formData.get('name');
        const description = formData.get('description');
        const category = formData.get('category');
        
        if (!name || !name.trim()) {
            this.showNotification('Пожалуйста, введите название продукта', 'danger');
            return;
        }
        
        if (!description || !description.trim()) {
            this.showNotification('Пожалуйста, введите описание продукта', 'danger');
            return;
        }
        
        if (!category || category === '') {
            this.showNotification('Пожалуйста, выберите категорию', 'danger');
            return;
        }
        
        const imageFile = document.getElementById('product-image').files[0];
        const videoFile = document.getElementById('product-video').files[0];
        const additionalImagesFiles = Array.from(document.getElementById('product-additional-images').files).slice(0, 4);
        
        let imageBase64 = '';
        if (imageFile) {
            try {
                imageBase64 = await this.fileToBase64(imageFile, 600); // Compress cover to 600px width
            } catch (error) {
                this.showNotification('Ошибка при загрузке обложки: ' + error.message, 'danger');
                return;
            }
        }
        
        let videoBase64 = '';
        if (videoFile) {
            try {
                videoBase64 = await this.fileToBase64(videoFile);
            } catch (error) {
                this.showNotification('Ошибка при загрузке видео: ' + error.message, 'danger');
                return;
            }
        }
        
        let additionalImages = [];
        for (const file of additionalImagesFiles) {
            try {
                const base64 = await this.fileToBase64(file, 400); // Compress additional images to 400px width
                additionalImages.push(base64);
            } catch (error) {
                this.showNotification('Ошибка при загрузке дополнительных фото: ' + error.message, 'danger');
                return;
            }
        }
        
        const product = {
            id: Date.now(),
            name: name.trim(),
            description: description.trim(),
            category: category,
            tag: formData.get('tag') || 'PRODUCT',
            link: '',
            image: imageBase64,
            video: videoBase64,
            additionalImages: additionalImages
        };

        this.products.push(product);
        
        try {
            await this.saveProducts();
        } catch (error) {
            // Remove the product if save failed
            this.products.pop();
            
            console.error('Save error details:', error);
            
            if (error.message === 'QuotaExceededError') {
                // This means even IndexedDB failed, which is very rare
                this.showNotification('Превышен лимит хранилища браузера. Попробуйте очистить старые продукты или использовать другой браузер.', 'danger');
            } else if (error.message && error.message.includes('Failed to save data')) {
                this.showNotification('Ошибка при сохранении данных. Проверьте консоль для деталей.', 'danger');
            } else {
                this.showNotification('Ошибка при сохранении: ' + (error.message || 'Неизвестная ошибка'), 'danger');
            }
            return;
        }
        
        this.renderProducts();
        form.reset();
        document.getElementById('image-preview').innerHTML = '';
        document.getElementById('video-preview').innerHTML = '';
        document.getElementById('additional-images-preview').innerHTML = '';
        this.showNotification('Продукт успешно добавлен!', 'success');
    }

    async updateProduct() {
        const id = parseInt(document.getElementById('edit-product-id').value);
        const productIndex = this.products.findIndex(p => p.id === id);
        
        if (productIndex !== -1) {
            const imageFile = document.getElementById('edit-product-image').files[0];
            const videoFile = document.getElementById('edit-product-video').files[0];
            const additionalImagesFiles = Array.from(document.getElementById('edit-product-additional-images').files).slice(0, 4);
            
            let imageBase64 = this.products[productIndex].image; // Keep existing image if no new one
            let videoBase64 = this.products[productIndex].video || ''; // Keep existing video if no new one
            let additionalImages = this.products[productIndex].additionalImages || []; // Keep existing if no new ones
            
            if (imageFile) {
                imageBase64 = await this.fileToBase64(imageFile);
            }
            
            if (videoFile) {
                videoBase64 = await this.fileToBase64(videoFile);
            }
            
            if (additionalImagesFiles.length > 0) {
                additionalImages = [];
                for (const file of additionalImagesFiles) {
                    const base64 = await this.fileToBase64(file);
                    additionalImages.push(base64);
                }
            }
            
            this.products[productIndex] = {
                id: id,
                name: document.getElementById('edit-product-name').value,
                description: document.getElementById('edit-product-description').value,
                category: document.getElementById('edit-product-category').value,
                tag: document.getElementById('edit-product-tag').value || 'PRODUCT',
                link: this.products[productIndex].link || '',
                image: imageBase64,
                video: videoBase64,
                additionalImages: additionalImages
            };
            
            await this.saveProducts();
            this.renderProducts();
            this.closeModal();
            this.showNotification('Продукт успешно обновлен!', 'success');
        }
    }

    async deleteProduct(id) {
        if (confirm('Вы уверены, что хотите удалить этот продукт?')) {
            this.products = this.products.filter(p => p.id !== id);
            await this.saveProducts();
            this.renderProducts();
            this.showNotification('Продукт удален', 'danger');
        }
    }

    editProduct(id) {
        const product = this.products.find(p => p.id === id);
        if (product) {
            document.getElementById('edit-product-id').value = product.id;
            document.getElementById('edit-product-name').value = product.name;
            document.getElementById('edit-product-description').value = product.description;
            document.getElementById('edit-product-category').value = product.category;
            document.getElementById('edit-product-tag').value = product.tag;
            
            // Show existing image preview
            const preview = document.getElementById('edit-image-preview');
            if (product.image) {
                preview.innerHTML = `<img src="${product.image}" alt="Preview" style="max-width: 200px; max-height: 150px; margin-top: 10px; border-radius: 8px;">`;
            } else {
                preview.innerHTML = '';
            }
            
            // Show existing video preview
            const videoPreview = document.getElementById('edit-video-preview');
            if (product.video) {
                const blob = this.base64ToBlob(product.video);
                const url = URL.createObjectURL(blob);
                videoPreview.innerHTML = `
                    <video controls style="max-width: 300px; max-height: 200px; margin-top: 10px; border-radius: 8px;">
                        <source src="${url}" type="video/mp4">
                        Your browser does not support the video tag.
                    </video>
                `;
            } else {
                videoPreview.innerHTML = '';
            }
            
            // Show existing additional images preview
            const additionalPreview = document.getElementById('edit-additional-images-preview');
            if (product.additionalImages && product.additionalImages.length > 0) {
                additionalPreview.innerHTML = '';
                const container = document.createElement('div');
                container.style.cssText = 'display: flex; gap: 10px; flex-wrap: wrap; margin-top: 10px;';
                
                product.additionalImages.forEach((img, index) => {
                    const imgWrapper = document.createElement('div');
                    imgWrapper.style.cssText = 'position: relative;';
                    imgWrapper.innerHTML = `
                        <img src="${img}" alt="Preview ${index + 1}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 8px;">
                        <span style="position: absolute; top: 5px; right: 5px; background: rgba(0,0,0,0.7); color: white; border-radius: 50%; width: 20px; height: 20px; display: flex; align-items: center; justify-content: center; font-size: 0.75rem;">${index + 1}</span>
                    `;
                    container.appendChild(imgWrapper);
                });
                
                additionalPreview.appendChild(container);
            } else {
                additionalPreview.innerHTML = '';
            }
            
            document.getElementById('edit-modal').classList.add('active');
        }
    }

    base64ToBlob(base64) {
        const byteCharacters = atob(base64.split(',')[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const mimeType = base64.match(/^data:(.+);base64,/)[1];
        return new Blob([byteArray], { type: mimeType });
    }

    closeModal() {
        document.getElementById('edit-modal').classList.remove('active');
        document.getElementById('edit-image-preview').innerHTML = '';
        document.getElementById('edit-video-preview').innerHTML = '';
        document.getElementById('edit-additional-images-preview').innerHTML = '';
    }

    renderProducts() {
        const container = document.getElementById('products-list');
        
        if (this.products.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">Нет продуктов</p>';
            return;
        }

        container.innerHTML = this.products.map(product => `
            <div class="product-item">
                <div class="product-header">
                    <div class="product-info">
                        <h3>${product.name}</h3>
                        <span class="product-category">${product.category}</span>
                        <p class="product-description">${product.description}</p>
                    </div>
                    <div class="product-actions">
                        <button class="btn btn-edit" onclick="productManager.editProduct(${product.id})">
                            Изменить
                        </button>
                        <button class="btn btn-danger" onclick="productManager.deleteProduct(${product.id})">
                            Удалить
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    // Export/Import functions removed

    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: ${type === 'success' ? 'var(--success)' : 'var(--danger)'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            animation: slideInRight 0.3s ease;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// Add animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize - make globally accessible for onclick handlers
window.productManager = new ProductManager();
