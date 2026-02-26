// Product Page JavaScript
class ProductPage {
    constructor() {
        this.db = window.productDB;
        this.api = window.productAPI;
        this.useServer = true;
        this.currentProduct = null;
        this.allProducts = [];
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
            
            // Find current product
            this.currentProduct = this.allProducts.find(p => String(p.id) === productId);
            
            if (!this.currentProduct) {
                window.location.href = 'index.html';
                return;
            }
            
            // Render product details
            this.renderProductInfo();
            this.renderShowcase();
            this.renderMoreWork();
            
            // Initialize scroll animation for desktop
            this.initScrollAnimation();
            
            // Hide loading overlay if exists
            const loadingOverlay = document.querySelector('.loading-overlay');
            if (loadingOverlay) {
                setTimeout(() => {
                    loadingOverlay.classList.add('hidden');
                }, 300);
            }
            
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
        // Update product title and subtitle
        const titleElement = document.querySelector('.product-title');
        if (titleElement) {
            titleElement.textContent = this.currentProduct.name || 'Untitled Project';
        }
        
        const subtitleElement = document.querySelector('.product-subtitle');
        if (subtitleElement) {
            subtitleElement.textContent = this.currentProduct.category || 'Framer Site & Identity';
        }
        
        // Update page title
        document.title = `${this.currentProduct.name || 'Product'} - Portfolio`;
        
        // Update product tag
        const tagElement = document.querySelector('.product-tag');
        if (tagElement) {
            tagElement.textContent = this.currentProduct.tag || 'NEW WEBSITE';
        }
        
        // Update details
        const detailLabel = document.querySelector('.detail-label');
        if (detailLabel) {
            detailLabel.textContent = this.currentProduct.category || 'FRAMER WEBSITE';
        }
        
        const detailValue = document.querySelector('.detail-value');
        if (detailValue) {
            const date = this.currentProduct.date ? new Date(this.currentProduct.date) : new Date();
            detailValue.textContent = date.getFullYear();
        }
        
        // Update description
        const descriptionContainer = document.querySelector('.product-description');
        if (descriptionContainer) {
            const paragraphs = descriptionContainer.querySelectorAll('p');
            if (this.currentProduct.description) {
                // Split description into paragraphs if it's long
                const descText = this.currentProduct.description.toUpperCase();
                const sentences = descText.split('. ').filter(s => s.length > 0);
                
                if (paragraphs[0]) {
                    paragraphs[0].textContent = sentences.slice(0, Math.ceil(sentences.length / 2)).join('. ') + '.';
                }
                if (paragraphs[1]) {
                    paragraphs[1].textContent = sentences.slice(Math.ceil(sentences.length / 2)).join('. ') + '.';
                }
            }
        }
    }

    renderShowcase() {
        // Update showcase content based on product
        const showcaseMain = document.querySelector('.showcase-main');
        const showcaseGrid = document.querySelector('.showcase-grid');
        
        // First card - replace with video if available
        if (showcaseMain) {
            const showcaseCard = showcaseMain.querySelector('.showcase-card');
            if (showcaseCard && this.currentProduct.video) {
                showcaseCard.innerHTML = '';
                showcaseCard.classList.remove('powered-by');
                showcaseCard.style.padding = '0';
                showcaseCard.style.overflow = 'hidden';
                
                const video = document.createElement('video');
                video.src = this.currentProduct.video;
                video.style.width = '100%';
                video.style.height = '100%';
                video.style.objectFit = 'cover';
                video.style.borderRadius = '20px';
                video.autoplay = true;
                video.muted = true;
                video.loop = true;
                video.playsInline = true;
                
                showcaseCard.appendChild(video);
            }
        }
        
        // Update showcase grid items with images
        if (showcaseGrid) {
            const showcaseItems = showcaseGrid.querySelectorAll('.showcase-item');
            
            // Second card - skip main product cover, use first additional image when available
            if (showcaseItems[0]) {
                showcaseItems[0].innerHTML = '';
                showcaseItems[0].style.padding = '0';
                showcaseItems[0].style.overflow = 'hidden';
                showcaseItems[0].style.position = 'relative';
                
                if (this.currentProduct.additionalImages && this.currentProduct.additionalImages[0]) {
                    const img = document.createElement('img');
                    img.src = this.currentProduct.additionalImages[0];
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    img.style.borderRadius = '20px';
                    
                    showcaseItems[0].appendChild(img);
                    showcaseItems[0].style.display = '';
                } else {
                    showcaseItems[0].style.display = 'none';
                }
            }
            
            // Third card - use second additional image
            if (showcaseItems[1]) {
                showcaseItems[1].innerHTML = '';
                showcaseItems[1].style.padding = '0';
                showcaseItems[1].style.overflow = 'hidden';
                showcaseItems[1].classList.remove('dark');
                
                if (this.currentProduct.additionalImages && this.currentProduct.additionalImages[1]) {
                    const img = document.createElement('img');
                    img.src = this.currentProduct.additionalImages[1];
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    img.style.borderRadius = '20px';
                    
                    showcaseItems[1].appendChild(img);
                    showcaseItems[1].style.display = '';
                } else {
                    showcaseItems[1].style.display = 'none';
                }
            }
            
            // Fourth card - use third additional image
            if (showcaseItems[2]) {
                showcaseItems[2].innerHTML = '';
                showcaseItems[2].style.padding = '0';
                showcaseItems[2].style.overflow = 'hidden';
                showcaseItems[2].classList.remove('split');
                showcaseItems[2].style.display = 'block';
                
                if (this.currentProduct.additionalImages && this.currentProduct.additionalImages[2]) {
                    const img = document.createElement('img');
                    img.src = this.currentProduct.additionalImages[2];
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    img.style.borderRadius = '20px';
                    
                    showcaseItems[2].appendChild(img);
                    showcaseItems[2].style.display = '';
                } else {
                    showcaseItems[2].style.display = 'none';
                }
            }
            
            // Add more showcase items if there are more additional images
            if (this.currentProduct.additionalImages && this.currentProduct.additionalImages.length > 3) {
                for (let i = 3; i < this.currentProduct.additionalImages.length; i++) {
                    const newItem = document.createElement('div');
                    newItem.className = 'showcase-item';
                    newItem.style.padding = '0';
                    newItem.style.overflow = 'hidden';
                    newItem.style.minHeight = '350px';
                    
                    const img = document.createElement('img');
                    img.src = this.currentProduct.additionalImages[i];
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    img.style.borderRadius = '20px';
                    
                    newItem.appendChild(img);
                    showcaseGrid.appendChild(newItem);
                }
            }
        }
    }

    initScrollAnimation() {
        // Only apply on desktop (screens wider than 1024px)
        if (window.innerWidth <= 1024) return;
        
        const productLeft = document.querySelector('.product-left');
        const productRight = document.querySelector('.product-right');
        const moreWorkSection = document.querySelector('.more-work-section');
        
        if (!productLeft || !productRight || !moreWorkSection) return;
        
        // Make the entire left column sticky without transition
        productLeft.style.position = 'sticky';
        productLeft.style.top = '120px';
        productLeft.style.height = 'fit-content';
        productLeft.style.alignSelf = 'flex-start';
        productLeft.style.transition = 'none'; // Disable transition
        
        let ticking = false;
        
        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const scrollY = window.scrollY;
                    const windowHeight = window.innerHeight;
                    
                    // Get the bottom of the product showcase section
                    const productRightRect = productRight.getBoundingClientRect();
                    const productRightBottom = productRightRect.bottom;
                    const productLeftRect = productLeft.getBoundingClientRect();
                    const productLeftHeight = productLeftRect.height;
                    
                    // When the bottom of the right column approaches the viewport
                    // Start unsticking the left column
                    const threshold = windowHeight - productLeftHeight - 120;
                    
                    if (productRightBottom < threshold) {
                        // Unpin the left column when right column is ending
                        productLeft.style.transition = 'none';
                        productLeft.style.position = 'relative';
                        productLeft.style.top = 'auto';
                        const offset = productRight.offsetHeight - productLeftHeight - 120;
                        productLeft.style.transform = `translateY(${Math.max(0, offset)}px)`;
                    } else {
                        // Keep it sticky while scrolling through photos
                        productLeft.style.transition = 'none';
                        productLeft.style.position = 'sticky';
                        productLeft.style.top = '120px';
                        productLeft.style.transform = 'translateY(0)';
                    }
                    
                    ticking = false;
                });
                
                ticking = true;
            }
        };
        
        // Add scroll listener
        window.addEventListener('scroll', handleScroll);
        
        // Handle resize
        window.addEventListener('resize', () => {
            if (window.innerWidth <= 1024) {
                // Remove sticky on mobile
                productLeft.style.position = 'relative';
                productLeft.style.top = 'auto';
                productLeft.style.transform = 'none';
                window.removeEventListener('scroll', handleScroll);
            } else {
                // Re-add sticky on desktop
                window.addEventListener('scroll', handleScroll);
                handleScroll(); // Update position
            }
        });
        
        // Initial setup
        handleScroll();
    }
    
    renderMoreWork() {
        const workGrid = document.querySelector('.work-grid');
        if (!workGrid) return;
        
        workGrid.innerHTML = '';
        
        // Filter out current product and show up to 6 others
        const otherProducts = this.allProducts
            .filter(p => p.id !== this.currentProduct.id)
            .slice(0, 6);
        
        console.log(`Rendering ${otherProducts.length} additional products`);
        
        otherProducts.forEach((product, index) => {
            const workItem = document.createElement('div');
            workItem.className = 'work-item';
            // Add a link wrapper to ensure better clickability
            const linkWrapper = document.createElement('a');
            linkWrapper.href = `product.html?id=${product.id}`;
            linkWrapper.style.display = 'block';
            linkWrapper.style.textDecoration = 'none';
            linkWrapper.style.color = 'inherit';
            linkWrapper.style.width = '100%';
            linkWrapper.style.height = '100%';
            workItem.appendChild(linkWrapper);
            
            // Add tag
            const tag = document.createElement('div');
            tag.className = 'work-item-tag';
            tag.textContent = product.tag || 'PROJECT';
            linkWrapper.appendChild(tag);
            
            // Add media container with video support
            const mediaContainer = document.createElement('div');
            mediaContainer.className = 'work-item-image';
            
            // Determine what media source to use (image or video)
            let mediaSource = '';
            let isVideo = false;
            let isImage = false;
            
            // All products should prioritize cover images over videos for thumbnails
            const shouldUseCoverImage = true;
            
            // Check if product has cover image first
            if (product.cover && product.cover.length > 0) {
                mediaSource = product.cover;
                // Detect if the cover is actually a video
                const isVideoFormat = (
                    mediaSource.startsWith('data:video/') || 
                    mediaSource.toLowerCase().includes('.mp4') || 
                    mediaSource.toLowerCase().includes('.webm') || 
                    mediaSource.toLowerCase().includes('.ogg') ||
                    mediaSource.toLowerCase().includes('.mov') ||
                    mediaSource.toLowerCase().includes('.avi')
                );
                isImage = !isVideoFormat;
                isVideo = isVideoFormat;
                console.log(`Using cover for ${product.name}. Is video format: ${isVideoFormat}`);
            }
            // Check if product has a dedicated image field for products that should use covers
            else if (shouldUseCoverImage && product.image && product.image.length > 0) {
                mediaSource = product.image;
                // Detect if the image is actually a video
                const isVideoFormat = (
                    mediaSource.startsWith('data:video/') || 
                    mediaSource.toLowerCase().includes('.mp4') || 
                    mediaSource.toLowerCase().includes('.webm') || 
                    mediaSource.toLowerCase().includes('.ogg') ||
                    mediaSource.toLowerCase().includes('.mov') ||
                    mediaSource.toLowerCase().includes('.avi')
                );
                isImage = !isVideoFormat;
                isVideo = isVideoFormat;
                console.log(`Using image as cover for product ID ${product.id} (${product.name}). Is video format: ${isVideoFormat}`);
            }
            // Check if product has a dedicated video field
            else if (product.video && product.video.length > 0 && !shouldUseCoverImage) {
                mediaSource = product.video;
                isVideo = true;
                console.log(`Using video field for ${product.name}`);  
            } 
            // Otherwise check if product has an image
            else if (product.image && product.image.length > 0) {
                mediaSource = product.image;
                
                // Check if image is actually a video and not in the special list
                isVideo = !shouldUseCoverImage && (
                    mediaSource.startsWith('data:video/') || 
                    mediaSource.toLowerCase().includes('.mp4') || 
                    mediaSource.toLowerCase().includes('.webm') || 
                    mediaSource.toLowerCase().includes('.ogg') ||
                    mediaSource.toLowerCase().includes('.mov') ||
                    mediaSource.toLowerCase().includes('.avi')
                );
                
                isImage = !isVideo && (
                    mediaSource.startsWith('data:image/') ||
                    mediaSource.match(/\.(png|jpe?g|gif|webp|avif)$/i)
                );
            }
            
            // Debug logging for video detection
            const hasMedia = mediaSource && mediaSource.length > 0;
            console.log(`Product ${index} - ${product.name}: hasMedia=${hasMedia}, isVideo=${isVideo}, isImage=${isImage}`);
            if (isVideo && mediaSource) {
                console.log(`Video detected for ${product.name}, data length: ${mediaSource.length}`);
            }
            
            // Define gradients for fallback
            const gradients = [
                'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
                'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
                'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
            ];
            const gradientIndex = Math.abs(product.id) % gradients.length;
            const defaultGradient = gradients[gradientIndex];
            
            // Set common styles for all media containers
            mediaContainer.style.position = 'relative';
            mediaContainer.style.overflow = 'hidden';
            mediaContainer.style.background = defaultGradient;
            mediaContainer.style.height = '300px'; // Increased height for better visualization
            mediaContainer.style.width = '100%';
            mediaContainer.style.borderRadius = '20px'
            
            if (isVideo && mediaSource) {
                // Create video element with autoplay and loop enabled
                const videoId = `more-work-video-${product.id}`;
                const video = document.createElement('video');
                video.id = videoId;
                video.setAttribute('muted', '');
                video.setAttribute('playsinline', '');
                video.setAttribute('preload', 'metadata');
                video.setAttribute('autoplay', '');
                video.setAttribute('loop', '');
                video.muted = true;
                video.playsInline = true;
                video.autoplay = true;
                video.loop = true;
                video.style.width = '100%';
                video.style.height = '100%';
                video.style.objectFit = 'cover';
                video.style.position = 'absolute';
                video.style.top = '0';
                video.style.left = '0';
                video.style.zIndex = '5'; // Higher z-index to ensure it's visible
                video.style.display = 'block'; // Ensure video is displayed
                
                // Add error handling
                video.onerror = function() {
                    console.error(`Video ${videoId} failed to load`);
                    this.style.display = 'none';
                };
                
                // Set up events for proper loading with autoplay and looping
                video.onloadedmetadata = function() {
                    console.log(`Video ${videoId} metadata loaded`);
                    this.play().catch(e => console.log(`Autoplay prevented for ${videoId}: ${e}`));
                };
                
                video.onloadeddata = function() {
                    console.log(`Video ${videoId} data loaded`);
                    this.play().catch(e => console.log(`Autoplay prevented on data load for ${videoId}: ${e}`));
                };
                
                // Set source after setting up events
                video.src = mediaSource;
                mediaContainer.appendChild(video);
                video.load(); // Start loading
                
                // Ensure video plays after a delay (helps with browser autoplay policies)
                setTimeout(() => {
                    if (video.paused && video.readyState >= 2) {
                        video.play().catch(e => console.log(`Delayed autoplay prevented for ${videoId}: ${e}`));
                    }
                }, 500); // Longer timeout to ensure loading
                
                // Add fallback div with much lower z-index to ensure it doesn't cover the video
                const fallback = document.createElement('div');
                fallback.style.position = 'absolute';
                fallback.style.top = '0';
                fallback.style.left = '0';
                fallback.style.width = '100%';
                fallback.style.height = '100%';
                fallback.style.background = defaultGradient;
                fallback.style.zIndex = '-1'; // Set to negative so it's behind the video
                mediaContainer.appendChild(fallback);
                
            } else if ((isImage || shouldUseCoverImage) && mediaSource) {
                if (isVideo && shouldUseCoverImage) {
                    // For videos that should be treated as cover images with autoplay
                    const videoId = `more-work-video-${product.id}`;
                    const video = document.createElement('video');
                    video.id = videoId;
                    video.setAttribute('muted', '');
                    video.setAttribute('playsinline', '');
                    video.setAttribute('preload', 'auto');
                    video.setAttribute('autoplay', '');
                    video.setAttribute('loop', '');
                    video.muted = true;
                    video.playsInline = true;
                    video.autoplay = true;
                    video.loop = true;
                    video.style.width = '100%';
                    video.style.height = '100%';
                    video.style.objectFit = 'cover';
                    video.style.position = 'absolute';
                    video.style.top = '0';
                    video.style.left = '0';
                    video.style.zIndex = '5';
                    video.style.display = 'block';
                    
                    // Error handling
                    video.onerror = function() {
                        console.error(`Video ${videoId} failed to load`);
                        this.style.display = 'none';
                    };
                    
                    // Play video as soon as metadata is loaded
                    video.onloadedmetadata = function() {
                        this.play().catch(e => console.log(`Autoplay prevented for ${videoId}: ${e}`));
                    };
                    
                    // Ensure playback on data load too
                    video.onloadeddata = function() {
                        this.play().catch(e => console.log(`Autoplay prevented on data load for ${videoId}: ${e}`));
                    };
                    
                    video.src = mediaSource;
                    mediaContainer.appendChild(video);
                    video.load();
                    
                    // Try to play again after a delay (helps with some browsers)
                    setTimeout(() => {
                        if (video.paused && video.readyState >= 2) {
                            video.play().catch(e => console.log(`Delayed autoplay prevented for ${videoId}: ${e}`));
                        }
                    }, 500);
                    
                    // Add fallback div behind the video
                    const fallback = document.createElement('div');
                    fallback.style.position = 'absolute';
                    fallback.style.top = '0';
                    fallback.style.left = '0';
                    fallback.style.width = '100%';
                    fallback.style.height = '100%';
                    fallback.style.background = defaultGradient;
                    fallback.style.zIndex = '-1';
                    mediaContainer.appendChild(fallback);
                } else {
                    // Handle regular images
                    const img = document.createElement('img');
                    img.src = mediaSource;
                    img.style.width = '100%';
                    img.style.height = '100%';
                    img.style.objectFit = 'cover';
                    img.style.position = 'absolute';
                    img.style.top = '0';
                    img.style.left = '0';
                    img.style.zIndex = '2';
                    img.style.display = 'block';
                    mediaContainer.appendChild(img);
                    
                    // Also set as background in case the image fails to load
                    mediaContainer.style.backgroundImage = `url(${mediaSource})`;
                    mediaContainer.style.backgroundSize = 'cover';
                    mediaContainer.style.backgroundPosition = 'center';
                }
            } else {
                // Use gradient if no suitable media
                mediaContainer.style.background = defaultGradient;
            }
            
            linkWrapper.appendChild(mediaContainer);
            
            // Add info
            const info = document.createElement('div');
            info.className = 'work-item-info';
            info.innerHTML = `
                <h3 class="work-item-title">${product.name || 'Untitled'}</h3>
                <p class="work-item-subtitle">${product.category || 'Design'}</p>
            `;
            linkWrapper.appendChild(info);
            
            workGrid.appendChild(workItem);
        });
        
        // Add intersection observer to ensure videos play when visible
        this.observeVideos();
    }
    
    observeVideos() {
        console.log('Setting up video autoplay support');
        
        // Create IntersectionObserver to handle video playback when visible
        const videoObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const video = entry.target;
                
                if (entry.isIntersecting) {
                    // Video is visible, play it
                    if (video.paused) {
                        video.play().catch(err => console.log(`Could not autoplay video: ${err}`));
                    }
                } else {
                    // Video is not visible, pause it to conserve resources
                    if (!video.paused) {
                        video.pause();
                    }
                }
            });
        }, { threshold: 0.2 }); // When at least 20% of the video is visible
        
        // Add all videos in the more-work section to the observer
        const moreWorkVideos = document.querySelectorAll('video[id^="more-work-video"]');
        moreWorkVideos.forEach(video => {
            videoObserver.observe(video);
            
            // Remove click handlers on videos to allow navigation
        });
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ProductPage();
});
