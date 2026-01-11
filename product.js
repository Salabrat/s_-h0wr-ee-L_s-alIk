// Product Page JavaScript
class ProductPage {
    constructor() {
        this.db = window.productDB;
        this.api = window.productAPI;
        this.useServer = true;
        this.currentProduct = null;
        this.allProducts = [];
        this.currentGalleryIndex = 0;
        this.galleryItems = [];
        this.isScrolling = false;
        this.init();
    }

    async init() {
        try {
            // Check if server is available
            const serverAvailable = await this.api.checkHealth();
            this.useServer = serverAvailable;
            
            if (!serverAvailable) {
                await this.db.init();
            }
            
            // Get product ID from URL
            const urlParams = new URLSearchParams(window.location.search);
            const productId = urlParams.get('id');
            
            if (!productId) {
                window.location.href = 'index.html';
                return;
            }
            
            // Load all products
            await this.loadProducts();
            
            // Find current product (convert productId to number if needed)
            this.currentProduct = this.allProducts.find(p => String(p.id) === productId);
            
            if (!this.currentProduct) {
                window.location.href = 'index.html';
                return;
            }
            
            // Render product details
            this.renderProductInfo();
            this.setupGallery();
            this.renderOtherProducts();
            
            // Hide loading overlay
            setTimeout(() => {
                document.querySelector('.loading-overlay').classList.add('hidden');
            }, 300);
            
        } catch (error) {
            console.error('Failed to initialize product page:', error);
            window.location.href = 'index.html';
        }
    }

    async loadProducts() {
        try {
            if (this.useServer) {
                this.allProducts = await this.api.getProducts();
            } else {
                // Try localStorage first
                const localProducts = localStorage.getItem('products');
                if (localProducts) {
                    this.allProducts = JSON.parse(localProducts);
                } else {
                    // Try IndexedDB
                    this.allProducts = await this.db.getAllProducts();
                }
            }
        } catch (error) {
            console.error('Failed to load products:', error);
            this.allProducts = [];
        }
    }

    renderProductInfo() {
        // Update title
        document.querySelector('.product-title').textContent = this.currentProduct.name || 'Untitled Project';
        document.title = `${this.currentProduct.name || 'Product'} - Portfolio`;
        
        // Update meta
        const category = document.querySelector('.product-category');
        category.textContent = this.currentProduct.category || 'Design';
        
        const year = document.querySelector('.product-year');
        const date = this.currentProduct.date ? new Date(this.currentProduct.date) : new Date();
        year.textContent = date.getFullYear();
        
        // Update description
        const description = document.querySelector('.product-description p');
        description.textContent = this.currentProduct.description || 'No description available.';
        
        // Update role
        const role = document.querySelector('.product-role');
        role.textContent = this.currentProduct.role || 'Designer & Developer';
        
        // Update technologies
        const techContainer = document.querySelector('.tech-tags');
        techContainer.innerHTML = '';
        
        if (this.currentProduct.technologies) {
            const techs = this.currentProduct.technologies.split(',').map(t => t.trim());
            techs.forEach(tech => {
                const tag = document.createElement('span');
                tag.className = 'tech-tag';
                tag.textContent = tech;
                techContainer.appendChild(tag);
            });
        }
        
        // Update links
        const linksContainer = document.querySelector('.product-links');
        linksContainer.innerHTML = '';
        
        if (this.currentProduct.link) {
            const link = document.createElement('a');
            link.href = this.currentProduct.link;
            link.className = 'product-link';
            link.target = '_blank';
            link.innerHTML = `
                <span>View Live Site</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M7 17L17 7M17 7H7M17 7V17"/>
                </svg>
            `;
            linksContainer.appendChild(link);
        }
    }

    setupGallery() {
        const galleryTrack = document.querySelector('.gallery-track');
        
        // Clear existing content
        galleryTrack.innerHTML = '';
        this.galleryItems = [];
        
        // Add video first if it exists
        if (this.currentProduct.video) {
            this.addGalleryItem(this.currentProduct.video, 'video');
        }
        
        // Add main image
        if (this.currentProduct.image) {
            this.addGalleryItem(this.currentProduct.image, 'main');
        }
        
        // Add additional images
        if (this.currentProduct.additionalImages) {
            this.currentProduct.additionalImages.forEach((img, index) => {
                this.addGalleryItem(img, `additional-${index}`);
            });
        }
        
        // Setup scroll handling
        this.setupScrollHandling();
    }

    addGalleryItem(mediaData, id) {
        const galleryTrack = document.querySelector('.gallery-track');
        const item = document.createElement('div');
        item.className = 'gallery-item';
        item.dataset.index = this.galleryItems.length;
        
        // Check if it's a video
        const isVideo = mediaData.startsWith('data:video/') || 
                       mediaData.includes('.mp4') || 
                       mediaData.includes('.webm');
        
        if (isVideo) {
            const video = document.createElement('video');
            video.src = mediaData;
            video.controls = true;
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            item.appendChild(video);
        } else {
            const img = document.createElement('img');
            img.src = mediaData;
            img.alt = this.currentProduct.name || 'Product image';
            item.appendChild(img);
        }
        
        galleryTrack.appendChild(item);
        this.galleryItems.push(item);
    }

    setupScrollHandling() {
        const galleryContainer = document.querySelector('.gallery-container');
        const galleryPanel = document.querySelector('.product-gallery-panel');
        let lastScrollTime = 0;
        const scrollDelay = 800;
        let isAtLastImage = false;
        
        // Make gallery scrollable naturally
        galleryContainer.style.overflow = 'auto';
        galleryContainer.style.height = 'auto';
        
        // Stack images vertically
        const galleryTrack = document.querySelector('.gallery-track');
        galleryTrack.style.display = 'block';
        galleryTrack.style.transform = 'none';
        
        // Handle scroll to detect when at last image
        window.addEventListener('scroll', () => {
            const galleryItems = document.querySelectorAll('.gallery-item');
            if (galleryItems.length === 0) return;
            
            const lastItem = galleryItems[galleryItems.length - 1];
            const lastItemRect = lastItem.getBoundingClientRect();
            const windowHeight = window.innerHeight;
            
            // Check if we've scrolled past all gallery images
            if (lastItemRect.bottom <= windowHeight) {
                isAtLastImage = true;
                // Allow natural scroll to continue to other products section
            } else {
                isAtLastImage = false;
            }
        });
    }

    // Remove unused navigation methods since we're using natural scroll

    renderOtherProducts() {
        const grid = document.querySelector('.other-products-grid');
        grid.innerHTML = '';
        
        // Filter out current product and show up to 6 others
        const otherProducts = this.allProducts
            .filter(p => p.id !== this.currentProduct.id)
            .slice(0, 6);
        
        otherProducts.forEach(product => {
            const card = document.createElement('div');
            card.className = 'other-product-card';
            card.onclick = () => {
                window.location.href = `product.html?id=${product.id}`;
            };
            
            // Check if it's a video
            const isVideo = product.image && (
                product.image.startsWith('data:video/') || 
                product.image.includes('.mp4') || 
                product.image.includes('.webm')
            );
            
            if (isVideo) {
                const video = document.createElement('video');
                video.src = product.image;
                video.className = 'other-product-image';
                video.muted = true;
                video.loop = true;
                video.playsInline = true;
                
                // Play on hover
                card.addEventListener('mouseenter', () => video.play());
                card.addEventListener('mouseleave', () => {
                    video.pause();
                    video.currentTime = 0;
                });
                
                card.appendChild(video);
            } else {
                const img = document.createElement('img');
                img.src = product.image || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23333" width="400" height="300"/%3E%3C/svg%3E';
                img.alt = product.name || 'Product';
                img.className = 'other-product-image';
                card.appendChild(img);
            }
            
            const overlay = document.createElement('div');
            overlay.className = 'other-product-overlay';
            overlay.innerHTML = `
                <h3 class="other-product-title">${product.name || 'Untitled'}</h3>
                <p class="other-product-category">${product.category || 'Design'}</p>
            `;
            card.appendChild(overlay);
            
            grid.appendChild(card);
        });
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ProductPage();
});
