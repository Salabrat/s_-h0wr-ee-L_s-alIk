// Product Manager for displaying products
class ProductDisplay {
    constructor() {
        this.products = [];
        this.db = window.productDB;
        this.api = window.productAPI;
        this.useServer = true;
        // Carousel state
        this.carouselTrack = null;
        this.carouselAnimId = null;
        this.carouselOffset = 0;
        this.carouselLastTs = 0;
        this.carouselSpeed = 40; // px per second
        this.carouselGap = 10;   // must match CSS gap
        this.initAsync();
    }

    async initAsync() {
        try {
            // Check if server is available
            const serverAvailable = await this.api.checkHealth();
            this.useServer = serverAvailable;
            
            if (!serverAvailable) {
                // Ensure database is initialized for local storage
                await this.db.init();
            }
            
            await this.loadProducts();
            await this.loadSettings(); // Load site settings
        } catch (error) {
            console.error('Failed to initialize:', error);
            this.useServer = false;
            // Fallback to localStorage
            await this.loadProductsFromLocalStorage();
        }
        
        this.renderProducts();
        this.renderCarousel();
        
        // Listen for updates from admin panel
        window.addEventListener('productsUpdated', async () => {
            await this.loadProducts();
            this.renderProducts();
            this.renderCarousel();
        });
        
        // Also listen for storage events from other tabs
        window.addEventListener('storage', async (e) => {
            if (e.key === 'products') {
                await this.loadProducts();
                this.renderProducts();
                this.renderCarousel();
            }
        });
        
        // Poll server for updates every 5 seconds if using server
        if (this.useServer) {
            setInterval(async () => {
                const previousCount = this.products.length;
                const previousData = JSON.stringify(this.products);
                await this.loadProducts();
                const currentData = JSON.stringify(this.products);
                
                // Only re-render if data actually changed
                if (previousData !== currentData) {
                    console.log('Products updated from server');
                    this.renderProducts();
                    this.renderCarousel();
                }
            }, 5000);
        }
    }

    init() {
        // Keep for compatibility
    }

    async loadProducts() {
        try {
            if (this.useServer) {
                // Load from server
                this.products = await this.api.getProducts();
                console.log('Loaded products from server:', this.products.length);
                return this.products;
            } else {
                // Load from local storage
                // First, always try localStorage (for cross-browser compatibility)
                const localProducts = this.loadProductsFromLocalStorage();
                
                if (localProducts && localProducts.length > 0) {
                    this.products = localProducts;
                    return this.products;
                }
                
                // If localStorage is empty, try IndexedDB
                try {
                    // Ensure database is initialized
                    if (!this.db.db) {
                        await this.db.init();
                    }
                    // Try to load from IndexedDB
                    const dbProducts = await this.db.getAllProducts();
                    if (dbProducts && dbProducts.length > 0) {
                        this.products = dbProducts;
                        // Sync to localStorage for other browsers
                        try {
                            localStorage.setItem('products', JSON.stringify(dbProducts));
                        } catch (e) {
                            console.warn('Could not sync to localStorage:', e);
                        }
                        return this.products;
                    }
                } catch (error) {
                    console.error('Failed to load from IndexedDB:', error);
                }
                
                // Return empty array if both are empty
                this.products = [];
                return this.products;
            }
        } catch (error) {
            console.error('Failed to load products:', error);
            // Fallback to local storage
            return this.loadProductsFromLocalStorage() || [];
        }
    }
    
    loadProductsFromLocalStorage() {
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

    renderProducts() {
        const container = document.querySelector('.projects-grid');
        if (!container) return;

        console.log('Rendering products:', this.products.length, 'products found');
        console.log('Using server:', this.useServer);

        container.innerHTML = this.products.map(product => {
            const gradients = [
                'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
                'linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)',
                'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
            ];

            const rawId = typeof product.id === 'number' ? product.id : (product.name ? product.name.length : 0);
            const gradientIndex = Math.abs(rawId) % gradients.length;
            const defaultGradient = gradients[gradientIndex];

            const hasMedia = product.image && product.image.length;
            const isVideo = hasMedia && (
                product.image.startsWith('data:video/') || 
                product.image.toLowerCase().includes('.mp4') || 
                product.image.toLowerCase().includes('.webm') || 
                product.image.toLowerCase().includes('.ogg') ||
                product.image.toLowerCase().includes('.mov') ||
                product.image.toLowerCase().includes('.avi')
            );
            
            // Debug logging for video detection
            if (hasMedia) {
                console.log(`Product ${product.name}: hasMedia=${hasMedia}, isVideo=${isVideo}, imageType=${product.image.substring(0, 50)}...`);
                if (isVideo) {
                    console.log(`Video detected for ${product.name}, data length: ${product.image.length}`);
                }
            }
            
            let previewContent = '';
            let previewStyle = '';
            
            if (hasMedia) {
                if (isVideo) {
                    // For video covers - use video element with proper error handling
                    const videoId = `video-${product.id || Math.random().toString(36).substr(2, 9)}`;
                    previewContent = `
                        <video 
                            id="${videoId}"
                            autoplay 
                            muted 
                            loop 
                            playsinline 
                            preload="metadata"
                            style="width: 100%; height: 100%; object-fit: cover; position: absolute; top: 0; left: 0; z-index: 2;"
                            onloadstart="console.log('Video ${videoId} loading started')"
                            oncanplay="console.log('Video ${videoId} can play'); this.style.opacity='1';"
                            onloadeddata="console.log('Video ${videoId} data loaded'); this.play().catch(e => console.log('Autoplay failed:', e));"
                            onerror="console.error('Video ${videoId} error:', this.error); this.style.display='none';"
                        >
                            <source src="${product.image}" type="video/mp4">
                            <source src="${product.image}" type="video/webm">
                            Your browser does not support the video tag.
                        </video>
                        <div class="video-fallback" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: ${defaultGradient}; z-index: 1;"></div>
                    `;
                    previewStyle = 'position: relative; overflow: hidden; background: ' + defaultGradient + ';';
                } else {
                    // For image covers
                    previewStyle = `background-image: url(${product.image}); background-size: cover; background-position: center; background-repeat: no-repeat;`;
                }
            } else {
                // No media, use gradient
                previewStyle = `background: ${defaultGradient};`;
            }
            
            const contentClass = hasMedia ? 'preview-content with-image' : 'preview-content';
            const displayClass = hasMedia ? 'product-display image-overlay' : 'product-display';

            const productTag = product.tag || 'PROJECT';
            const description = product.description || '';
            const shortDescription = description.length > 70 ? `${description.substring(0, 67)}...` : description;

            return `
                <div class="project-card" data-category="${product.category || ''}" data-product-id="${product.id}">
                    <div class="project-tag">${productTag}</div>
                    <div class="project-preview" style="${previewStyle}">
                        ${previewContent}
                        <div class="${contentClass}">
                            <div class="${displayClass}">
                                <h3 class="product-title">${product.name || ''}</h3>
                                <p class="product-description">${description}</p>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        this.animateCardsIntoView(container);
        // Re-initialize animations for new elements
        this.initializeAnimations();
    }

    // ===== Carousel rendering and animation =====
    renderCarousel() {
        const section = document.querySelector('.product-carousel');
        const track = document.querySelector('.product-carousel .carousel-track');
        const viewport = document.querySelector('.product-carousel .carousel-viewport');
        if (!section || !track || !viewport) return;

        // Prepare images
        const images = this.prepareCarouselImages();

        if (!images.length) {
            // Hide section if nothing to show
            section.style.display = 'none';
            this.destroyCarouselAnimation();
            return;
        }

        section.style.display = '';

        // Stop current animation before rebuilding
        this.destroyCarouselAnimation();

        // Build items
        track.innerHTML = '';
        const shuffled = this.shuffleArray(images);

        // Fill at least 2x viewport width for smooth loop
        let i = 0;
        const maxItems = Math.max(12, Math.min(80, shuffled.length * 3));
        while (track.scrollWidth < viewport.offsetWidth * 2 && i < maxItems) {
            const src = shuffled[i % shuffled.length];
            const item = document.createElement('div');
            item.className = 'carousel-item';
            item.style.backgroundImage = `url(${src})`;
            track.appendChild(item);
            i++;
        }

        // Keep reference and reset transform
        this.carouselTrack = track;
        this.carouselOffset = 0;
        this.carouselLastTs = 0;
        track.style.transform = 'translate3d(0, 0, 0)';

        // Start animation
        this.startCarouselAnimation();

        // Handle resize: rebuild quickly (debounced)
        clearTimeout(this._carouselResizeTO);
        const prevHandler = this._carouselResizeHandler;
        this._carouselResizeHandler = () => {
            clearTimeout(this._carouselResizeTO);
            this._carouselResizeTO = setTimeout(() => this.renderCarousel(), 200);
        };
        if (prevHandler) {
            window.removeEventListener('resize', prevHandler);
        }
        window.addEventListener('resize', this._carouselResizeHandler, { passive: true });
    }

    prepareCarouselImages() {
        const imgs = [];
        const isVideo = (src) => typeof src === 'string' && (
            src.startsWith('data:video/') ||
            src.toLowerCase().includes('.mp4') ||
            src.toLowerCase().includes('.webm') ||
            src.toLowerCase().includes('.ogg') ||
            src.toLowerCase().includes('.mov') ||
            src.toLowerCase().includes('.avi')
        );
        const isImage = (src) => typeof src === 'string' && (
            src.startsWith('data:image/') ||
            /\.(png|jpe?g|gif|webp|svg)$/i.test(src)
        );

        this.products.forEach(p => {
            if (p.image && isImage(p.image) && !isVideo(p.image)) {
                imgs.push(p.image);
            }
            if (Array.isArray(p.additionalImages)) {
                p.additionalImages.forEach(ai => {
                    if (isImage(ai) && !isVideo(ai)) imgs.push(ai);
                });
            }
        });

        // Deduplicate while keeping order
        const seen = new Set();
        const unique = imgs.filter(src => {
            if (seen.has(src)) return false;
            seen.add(src);
            return true;
        });

        // Randomize
        return this.shuffleArray(unique).slice(0, 60);
    }

    shuffleArray(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    startCarouselAnimation() {
        if (!this.carouselTrack) return;
        const step = (ts) => {
            if (!this.carouselTrack) return; // destroyed
            if (!this.carouselLastTs) this.carouselLastTs = ts;
            const dt = (ts - this.carouselLastTs) / 1000; // seconds
            this.carouselLastTs = ts;
            // advance offset
            this.carouselOffset += this.carouselSpeed * dt;

            // If first item is fully out of view, move it to the end and adjust offset
            let first = this.carouselTrack.firstElementChild;
            while (first) {
                const firstWidth = first.getBoundingClientRect().width;
                if (this.carouselOffset >= firstWidth + this.carouselGap) {
                    this.carouselOffset -= (firstWidth + this.carouselGap);
                    this.carouselTrack.appendChild(first);
                    first = this.carouselTrack.firstElementChild;
                    continue;
                }
                break;
            }

            this.carouselTrack.style.transform = `translate3d(${-this.carouselOffset}px, 0, 0)`;
            this.carouselAnimId = requestAnimationFrame(step);
        };
        this.carouselAnimId = requestAnimationFrame(step);
    }

    destroyCarouselAnimation() {
        if (this.carouselAnimId) {
            cancelAnimationFrame(this.carouselAnimId);
            this.carouselAnimId = null;
        }
        if (this.carouselTrack) {
            this.carouselTrack.style.transform = '';
        }
        this.carouselTrack = null;
        this.carouselLastTs = 0;
        this.carouselOffset = 0;
    }

    animateCardsIntoView(container) {
        // Skip animation - will be handled by loading screen
        return;
    }

    initializeAnimations() {
        // Simplified intersection observer for better performance
        const observerOptions = {
            root: null,
            rootMargin: '50px',
            threshold: 0.1
        };

        const zoomObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const preview = entry.target.querySelector('.project-preview');
                const video = preview ? preview.querySelector('video') : null;
                
                if (entry.isIntersecting) {
                    // Simplified zoom effect
                    if (video) {
                        video.style.transform = 'scale3d(1.05, 1.05, 1)';
                        video.style.transition = 'transform 0.4s ease-out';
                    } else if (preview && preview.style.backgroundImage) {
                        preview.style.backgroundSize = '105%';
                        preview.style.transition = 'background-size 0.4s ease-out';
                    }
                } else {
                    // Reset to default zoom
                    if (video) {
                        video.style.transform = 'scale3d(1.1, 1.1, 1)';
                        video.style.transition = 'transform 0.4s ease-out';
                    } else if (preview && preview.style.backgroundImage) {
                        preview.style.backgroundSize = '110%';
                        preview.style.transition = 'background-size 0.4s ease-out';
                    }
                }
            });
        }, observerOptions);

        // Re-apply hover effects
        document.querySelectorAll('.project-card').forEach(card => {
            const preview = card.querySelector('.project-preview');
            
            // Observe card for zoom animation
            zoomObserver.observe(card);
            
            // Add click handler for navigation
            card.addEventListener('click', (e) => {
                e.preventDefault();
                const productId = card.dataset.productId;
                if (productId) {
                    window.location.href = `product.html?id=${productId}`;
                }
            });
            
            // Simplified hover effect with throttling
            let hoverTimeout;
            card.addEventListener('mousemove', (e) => {
                if (hoverTimeout) return;
                
                hoverTimeout = setTimeout(() => {
                    const rect = card.getBoundingClientRect();
                    const x = e.clientX - rect.left;
                    const y = e.clientY - rect.top;
                    
                    const centerX = rect.width / 2;
                    const centerY = rect.height / 2;
                    
                    const rotateX = (y - centerY) / 80; // Reduced intensity
                    const rotateY = (centerX - x) / 80;
                    
                    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(0, -5px, 0)`;
                    
                    // Simplified background position effect
                    if (preview && preview.style.backgroundImage) {
                        const xPercent = (x / rect.width) * 100;
                        const yPercent = (y / rect.height) * 100;
                        
                        const bgX = 50 + (50 - xPercent) * 0.1; // Reduced movement
                        const bgY = 50 + (50 - yPercent) * 0.1;
                        
                        preview.style.backgroundPosition = `${bgX}% ${bgY}%`;
                    }
                    
                    hoverTimeout = null;
                }, 16); // ~60fps throttling
            });
            
            card.addEventListener('mouseleave', () => {
                card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translate3d(0, 0, 0)';
                card.style.transition = 'transform 0.3s ease';
                
                if (preview && preview.style.backgroundImage) {
                    preview.style.backgroundPosition = 'center';
                    preview.style.transition = 'background-position 0.3s ease';
                }
                
                if (hoverTimeout) {
                    clearTimeout(hoverTimeout);
                    hoverTimeout = null;
                }
            });
            
            // Initialize with subtle zoom
            const video = preview ? preview.querySelector('video') : null;
            if (video) {
                video.style.transform = 'scale3d(1.1, 1.1, 1)';
                video.style.willChange = 'transform';
            } else if (preview && preview.style.backgroundImage) {
                preview.style.backgroundSize = '110%';
            }
        });
    }

    async loadSettings() {
        if (!this.useServer) return; // Settings are server-only
        try {
            const settings = await this.api.getSettings();
            const telegramLink = document.getElementById('telegram-contact-link');
            if (settings && settings.telegramUrl && telegramLink) {
                telegramLink.href = settings.telegramUrl;
            }
        } catch (error) {
            console.error('Failed to load site settings:', error);
            // Don't show a disruptive error on the main page
        }
    }
}

// Initialize product display
let productDisplay;
document.addEventListener('DOMContentLoaded', () => {
    productDisplay = new ProductDisplay();
});

// Debug function to force reload products
window.debugReloadProducts = async function() {
    console.log('=== DEBUG: Force reloading products ===');
    if (productDisplay) {
        await productDisplay.loadProducts();
        productDisplay.renderProducts();
        console.log('Products reloaded and rendered');
    }
};

// Debug function to check video elements
window.debugCheckVideos = function() {
    console.log('=== DEBUG: Checking video elements ===');
    const videos = document.querySelectorAll('video');
    console.log(`Found ${videos.length} video elements`);
    videos.forEach((video, index) => {
        console.log(`Video ${index}:`, {
            id: video.id,
            src: video.src ? video.src.substring(0, 50) + '...' : 'No src',
            readyState: video.readyState,
            error: video.error,
            style: video.style.cssText
        });
    });
};

// Loading Screen Animation
function initLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');
    const smileFillWrapper = document.querySelector('.smile-fill-wrapper');
    
    if (!loadingScreen) {
        console.log('No loading screen found');
        animateProjectCards();
        return;
    }
    
    let progress = 0;
    const duration = 2000; // 2 секунды для анимации загрузки
    const interval = 20; // Обновление каждые 20мс
    const increment = 100 / (duration / interval);
    
    // Анимация заполнения
    const loadingInterval = setInterval(() => {
        progress += increment;
        
        if (progress >= 100) {
            progress = 100;
            clearInterval(loadingInterval);
            
            // Скрываем загрузочный экран после завершения (уходит вверх)
            setTimeout(() => {
                loadingScreen.classList.add('hide');
                
                // Trigger slide-up animation when loading screen is halfway up
                // Loading screen animation takes 800ms, so at 400ms it's halfway
                setTimeout(() => {
                    animateProjectCards();
                }, 400); // Start when loading screen is halfway up
                
                setTimeout(() => {
                    loadingScreen.style.display = 'none';
                }, 800);
            }, 300);
        }
        
        // Обновляем заполнение изображения (снизу вверх)
        if (smileFillWrapper) {
            const clipValue = 100 - progress;
            smileFillWrapper.style.clipPath = `inset(${clipValue}% 0 0 0)`;
        }
    }, interval);
}

// Функция анимации карточек
function animateProjectCards() {
    const projectCards = document.querySelectorAll('.project-card');
    const appearElements = document.querySelectorAll('.appear-on-load');
    console.log('Animating', projectCards.length, 'project cards');
    
    projectCards.forEach((card, index) => {
        // Remove any conflicting classes first
        card.classList.remove('is-visible');
        card.classList.remove('slide-up');
        
        // Force initial state with GPU acceleration
        card.style.opacity = '0';
        card.style.transform = 'translate3d(0, 60px, 0)';
        card.style.willChange = 'opacity, transform';
        
        setTimeout(() => {
            card.classList.add('slide-up');
            card.style.opacity = '';
            card.style.transform = '';
            // Remove will-change after animation
            setTimeout(() => {
                card.style.willChange = 'auto';
            }, 600);
        }, index * 60); // Reduced stagger delay for smoother feel
    });

    appearElements.forEach((element, index) => {
        element.classList.remove('is-visible');
        const datasetDelay = element.dataset.appearDelay;
        const fallbackDelay = index * 0.12;
        const parsedDelay = datasetDelay !== undefined ? parseFloat(datasetDelay) : NaN;
        const delay = Number.isFinite(parsedDelay) ? parsedDelay : fallbackDelay;
        element.style.setProperty('--appear-delay', `${delay}s`);
        setTimeout(() => {
            element.classList.add('is-visible');
        }, delay * 1000);
    });
}

// Запускаем загрузочный экран при загрузке страницы
window.addEventListener('DOMContentLoaded', () => {
    // Ensure cards are hidden initially with GPU acceleration
    const projectCards = document.querySelectorAll('.project-card');
    const appearElements = document.querySelectorAll('.appear-on-load');
    
    projectCards.forEach(card => {
        card.classList.remove('slide-up', 'is-visible');
        // Force initial state with hardware acceleration
        card.style.opacity = '0';
        card.style.transform = 'translate3d(0, 60px, 0)';
        card.style.willChange = 'opacity, transform';
    });

    appearElements.forEach(element => {
        element.classList.remove('is-visible');
    });
    
    // Запускаем загрузочный экран
    setTimeout(() => {
        if (document.getElementById('loading-screen')) {
            initLoadingScreen();
        } else {
            console.warn('Loading screen not found, animating cards directly');
            // Если нет загрузочного экрана, сразу показываем карточки
            animateProjectCards();
        }
    }, 100);
});

// Optimized test animation function
window.testAnimation = function() {
    const projectCards = document.querySelectorAll('.project-card');
    
    projectCards.forEach(card => {
        card.classList.remove('slide-up');
        card.style.opacity = '0';
        card.style.transform = 'translate3d(0, 60px, 0)';
        card.style.willChange = 'opacity, transform';
        card.style.transition = 'none';
    });
    
    requestAnimationFrame(() => {
        projectCards.forEach((card, index) => {
            setTimeout(() => {
                card.style.transition = '';
                card.classList.add('slide-up');
                setTimeout(() => {
                    card.style.willChange = 'auto';
                }, 600);
            }, index * 60);
        });
    });
};

// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Parallax effect for hero section
let hero = document.querySelector('.hero');
let heroTitle = document.querySelector('.hero-title');
let heroSubtitle = document.querySelector('.hero-subtitle');

// Optimized scroll handler with throttling
let scrollTimeout;
let lastScrollPosition = 0;

window.addEventListener('scroll', () => {
    if (scrollTimeout) return;
    
    scrollTimeout = setTimeout(() => {
        const scrolled = window.pageYOffset;
        const parallax = scrolled * 0.3; // Reduced parallax intensity
        
        if (hero) {
            hero.style.transform = `translate3d(0, ${parallax}px, 0)`;
        }
        
        // Fade out hero content on scroll
        if (heroTitle && heroSubtitle) {
            const opacity = Math.max(0, 1 - (scrolled / 600));
            heroTitle.style.opacity = opacity;
            heroSubtitle.style.opacity = opacity;
        }
        
        scrollTimeout = null;
    }, 16); // ~60fps throttling
});

// Optimized Service Text Animation System
class ServiceTextAnimator {
    constructor() {
        this.lastScrollY = window.scrollY;
        this.scrollDirection = 'down';
        this.elementStates = new WeakMap();
        this.scrollTimeout = null;
        this.init();
    }
    
    init() {
        this.setupScrollTracking();
        this.setupIntersectionObserver();
    }
    
    setupScrollTracking() {
        const updateScrollDirection = () => {
            const currentScrollY = window.scrollY;
            if (Math.abs(currentScrollY - this.lastScrollY) > 10) {
                this.scrollDirection = currentScrollY > this.lastScrollY ? 'down' : 'up';
                this.lastScrollY = currentScrollY;
            }
        };
        
        window.addEventListener('scroll', () => {
            if (this.scrollTimeout) return;
            
            this.scrollTimeout = setTimeout(() => {
                updateScrollDirection();
                this.scrollTimeout = null;
            }, 16);
        }, { passive: true });
    }
    
    splitTextIntoChars(element) {
        const text = element.querySelector('span');
        if (!text || text.querySelector('.char-wrapper')) return; // Already split
        
        const originalText = text.textContent;
        text.innerHTML = '';
        
        // Create masked container
        const maskedContainer = document.createElement('div');
        maskedContainer.className = 'masked-text-container';
        
        // Split text into characters
        [...originalText].forEach((char, index) => {
            const charWrapper = document.createElement('span');
            charWrapper.className = 'char-wrapper';
            
            const charSpan = document.createElement('span');
            charSpan.className = 'char';
            charSpan.textContent = char === ' ' ? '\u00A0' : char;
            charSpan.style.setProperty('--char-index', index);
            
            charWrapper.appendChild(charSpan);
            maskedContainer.appendChild(charWrapper);
        });
        
        text.appendChild(maskedContainer);
    }
    
    animateElement(element, action) {
        const chars = element.querySelectorAll('.char');
        
        // Clear all animation classes first
        element.classList.remove('text-entering-up', 'text-entering-down', 'text-exiting-up', 'text-exiting-down');
        
        if (action === 'enter-up') {
            // Entering from bottom when scrolling up
            element.classList.add('text-entering-up');
            chars.forEach(char => {
                char.classList.remove('char-hidden', 'char-visible');
                void char.offsetWidth; // Force reflow
                char.classList.add('char-entering-up');
            });
        } else if (action === 'enter-down') {
            // Entering from top when scrolling down
            element.classList.add('text-entering-down');
            chars.forEach(char => {
                char.classList.remove('char-hidden', 'char-visible');
                void char.offsetWidth; // Force reflow
                char.classList.add('char-entering-down');
            });
        } else if (action === 'exit-up') {
            // Exiting upward (scrolled past)
            element.classList.add('text-exiting-up');
            chars.forEach(char => {
                char.classList.remove('char-entering-up', 'char-entering-down');
                char.classList.add('char-exiting-up');
            });
        } else if (action === 'exit-down') {
            // Exiting downward
            element.classList.add('text-exiting-down');
            chars.forEach(char => {
                char.classList.remove('char-entering-up', 'char-entering-down');
                char.classList.add('char-exiting-down');
            });
        }
        
        // Update state
        this.elementStates.set(element, action);
    }
    
    setupIntersectionObserver() {
        const options = {
            threshold: [0, 0.1, 0.5, 0.9],
            rootMargin: '0px 0px 0px 0px'
        };
        
        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                const element = entry.target;
                const currentState = this.elementStates.get(element);
                const rect = entry.boundingClientRect;
                
                if (entry.isIntersecting && entry.intersectionRatio > 0.1) {
                    // Element is visible
                    if (!currentState || currentState.includes('exit')) {
                        // Determine entry direction based on previous state and scroll
                        if (this.scrollDirection === 'up' && rect.top > 0) {
                            this.animateElement(element, 'enter-up');
                        } else {
                            this.animateElement(element, 'enter-down');
                        }
                    }
                } else if (!entry.isIntersecting) {
                    // Element is not visible
                    if (rect.top < 0) {
                        // Above viewport
                        this.animateElement(element, 'exit-up');
                    } else if (rect.bottom > window.innerHeight) {
                        // Below viewport
                        this.animateElement(element, 'exit-down');
                    }
                }
            });
        }, options);
    }
    
    observe(element) {
        this.splitTextIntoChars(element);
        this.observer.observe(element);
        
        // Set initial state
        const rect = element.getBoundingClientRect();
        if (rect.top > window.innerHeight) {
            this.animateElement(element, 'exit-down');
        } else if (rect.bottom < 0) {
            this.animateElement(element, 'exit-up');
        } else {
            // Initially visible - stagger animation
            const index = Array.from(element.parentElement.children).indexOf(element);
            setTimeout(() => {
                this.animateElement(element, 'enter-down');
            }, index * 150);
        }
    }
}

// Initialize the animator
let serviceTextAnimator;

// Project cards observer (keep original behavior)
const projectObserverOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const projectObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            projectObserver.unobserve(entry.target);
        }
    });
}, projectObserverOptions);

// Initialize observers
document.addEventListener('DOMContentLoaded', () => {
    // Initialize service text animator
    serviceTextAnimator = new ServiceTextAnimator();
    
    // Service items with character-based animation
    setTimeout(() => {
        document.querySelectorAll('.service-item').forEach((el) => {
            // Remove any server-rendered classes
            el.className = 'service-item';
            serviceTextAnimator.observe(el);
        });
    }, 100);
    
    // Project cards will be animated by loading screen
    // Don't set initial styles here as they conflict with slide-up animation
});

// Add advanced character animation styles
const style = document.createElement('style');
style.textContent = `
    .visible {
        opacity: 1 !important;
        transform: translateY(0) !important;
    }
    
    /* Service item base styles */
    .service-item {
        position: relative;
        overflow: hidden;
    }
    
    /* Masked text container for clip effect */
    .masked-text-container {
        display: inline-flex;
        position: relative;
        overflow: hidden;
        align-items: flex-end;
        white-space: nowrap;
        gap: 0;
    }
    
    /* Character wrapper for masking */
    .char-wrapper {
        display: inline-flex;
        overflow: hidden;
        align-items: flex-end;
    }
    
    /* Individual character styling */
    .char {
        display: inline-block;
        transition: all 0.6s cubic-bezier(0.4, 0, 0.2, 1);
        transition-delay: calc(var(--char-index, 0) * 0.02s);
        will-change: transform, opacity;
    }
    
    /* Character entering from bottom (scrolling up) */
    .char.char-entering-up {
        animation: charEnterUp 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        animation-delay: calc(var(--char-index, 0) * 0.02s);
        transform-origin: right center;
    }
    
    /* Character entering from top (scrolling down) */
    .char.char-entering-down {
        animation: charEnterDown 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        animation-delay: calc(var(--char-index, 0) * 0.02s);
    }
    
    /* Character exiting up */
    .char.char-exiting-up {
        opacity: 0;
        transform: translateY(-20px) rotate(-10deg);
        transition-timing-function: ease-out;
    }
    
    /* Character exiting down */
    .char.char-exiting-down {
        opacity: 0;
        transform: translateY(20px) rotate(-10deg);
        transition-timing-function: ease-out;
    }
    
    /* Keyframe animations */
    @keyframes charEnterUp {
        0% {
            opacity: 0;
            transform: translateY(20px) rotate(10deg);
            filter: blur(2px);
        }
        50% {
            filter: blur(0px);
        }
        100% {
            opacity: 1;
            transform: translateY(0) rotate(0deg);
            filter: blur(0px);
        }
    }
    
    @keyframes charEnterDown {
        0% {
            opacity: 0;
            transform: translateY(20px) rotate(-5deg);
            filter: blur(2px);
        }
        50% {
            filter: blur(0px);
        }
        100% {
            opacity: 1;
            transform: translateY(0) rotate(0deg);
            filter: blur(0px);
        }
    }
    
    /* Container states */
    .service-item.text-entering-up .char-wrapper {
        animation: maskReveal 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards;
    }
    
    .service-item.text-entering-down .char-wrapper {
        animation: maskReveal 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards;
    }
    
    @keyframes maskReveal {
        0% {
            clip-path: inset(100% 0 0 0);
        }
        100% {
            clip-path: inset(0 0 0 0);
        }
    }
    
    /* Initial hidden state */
    .service-item.text-exiting-down .char,
    .service-item.text-exiting-up .char {
        opacity: 0;
    }
`;
document.head.appendChild(style);

// Mouse move effect for project cards
document.querySelectorAll('.project-card').forEach(card => {
    const preview = card.querySelector('.project-preview');
    
    card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        const rotateX = (y - centerY) / 50;
        const rotateY = (centerX - x) / 50;
        
        card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;
        
        // Image zoom and follow cursor effect
        if (preview && preview.style.backgroundImage) {
            // Calculate mouse position as percentage
            const xPercent = (x / rect.width) * 100;
            const yPercent = (y / rect.height) * 100;
            
            // Invert the percentages for opposite movement (follow effect)
            const bgX = 50 + (50 - xPercent) * 0.2;
            const bgY = 50 + (50 - yPercent) * 0.2;
            
            // Apply zoom and position
            preview.style.backgroundSize = '120%';
            preview.style.backgroundPosition = `${bgX}% ${bgY}%`;
            preview.style.transition = 'background-size 0.3s ease, background-position 0.1s ease';
        }
    });
    
    card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateY(0)';
        
        // Reset image zoom and position
        if (preview && preview.style.backgroundImage) {
            preview.style.backgroundSize = 'cover';
            preview.style.backgroundPosition = 'center';
            preview.style.transition = 'background-size 0.3s ease, background-position 0.3s ease';
        }
    });
    
    // Initialize scale data attribute
    if (preview) {
        preview.dataset.currentScale = '1';
    }
});

// Typing effect for hero title span
function initHeroTypewriter() {
    const nameSpan = document.querySelector('.name-first');

    if (!nameSpan) {
        return;
    }

    const originalText = nameSpan.dataset.text || nameSpan.textContent;
    nameSpan.dataset.text = originalText;
    nameSpan.textContent = '';

    let index = 0;

    function typeNext() {
        if (index < originalText.length) {
            nameSpan.textContent += originalText.charAt(index);
            index += 1;
            setTimeout(typeNext, 80);
        }
    }

    typeNext();
}

document.addEventListener('DOMContentLoaded', initHeroTypewriter);

// Assemble hero subtitle characters with 3D entrance
function initSubtitleAssemble() {
    const subtitles = document.querySelectorAll('.subtitle-main');

    if (!subtitles.length) {
        return;
    }

    subtitles.forEach(subtitle => {
        const rawText = subtitle.dataset.text || subtitle.textContent;
        subtitle.dataset.text = rawText;
        subtitle.textContent = '';

        [...rawText].forEach((char, index) => {
            const span = document.createElement('span');
            span.className = 'subtitle-char';
            span.style.animationDelay = `${index * 0.05}s`;
            span.textContent = char === ' ' ? '\u00A0' : char;
            subtitle.appendChild(span);
        });
    });
}

document.addEventListener('DOMContentLoaded', initSubtitleAssemble);

// Swap logo text on hover
function initLogoHover() {
    const logoText = document.querySelector('.logo-text');

    if (!logoText) {
        return;
    }

    const originalText = logoText.textContent;
    logoText.dataset.originalText = originalText;

    logoText.addEventListener('mouseenter', () => {
        logoText.textContent = '$Up_₿P0';
    });

    logoText.addEventListener('mouseleave', () => {
        logoText.textContent = logoText.dataset.originalText || originalText;
    });
}

document.addEventListener('DOMContentLoaded', initLogoHover);

// Keep menu button label stable on hover (preserve [] and width)
function initMenuHover() {
    const menuBtn = document.querySelector('.menu-btn');

    if (!menuBtn) {
        return;
    }

    // Preserve original label with brackets
    const originalText = menuBtn.dataset.originalText || menuBtn.textContent;
    menuBtn.dataset.originalText = originalText;
    menuBtn.textContent = originalText;

    // Lock current width to prevent hover-induced width jitter
    requestAnimationFrame(() => {
        const w = menuBtn.getBoundingClientRect().width;
        // Allow grow on click (e.g., to "[ ЗАКРЫТЬ ]"), but prevent shrink on hover
        menuBtn.style.minWidth = w + 'px';
    });

    // No hover text swaps
}

document.addEventListener('DOMContentLoaded', initMenuHover);

// Magnetic button effect
document.querySelectorAll('.cta-button, .mockup-btn').forEach(button => {
    button.addEventListener('mousemove', (e) => {
        const rect = button.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        
        button.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
    });
    
    button.addEventListener('mouseleave', () => {
        button.style.transform = 'translate(0, 0)';
    });
});

// Navigation hide/show on scroll
let lastScrollTop = 0;
const navbar = document.querySelector('.navbar');

// Only attach scroll behavior if a navbar exists on the page
if (navbar) {
    window.addEventListener('scroll', () => {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        
        if (scrollTop > lastScrollTop && scrollTop > 100) {
            navbar.style.transform = 'translateY(-100%)';
        } else {
            navbar.style.transform = 'translateY(0)';
        }
        
        lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
    });

    // Smooth transition for navigation
    navbar.style.transition = 'transform 0.3s ease-in-out';
}

// Custom cursor
const cursor = document.createElement('div');
const cursorFollower = document.createElement('div');
cursor.className = 'cursor';
cursorFollower.className = 'cursor-follower';
document.body.appendChild(cursor);
document.body.appendChild(cursorFollower);

// Add cursor styles
const cursorStyle = document.createElement('style');
cursorStyle.textContent = `
    .cursor {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: white;
        position: fixed;
        pointer-events: none;
        z-index: 9999;
        mix-blend-mode: difference;
        transition: width 0.3s, height 0.3s;
    }
    
    .cursor-follower {
        width: 30px;
        height: 30px;
        border: 1px solid rgba(255, 255, 255, 0.3);
        border-radius: 50%;
        position: fixed;
        pointer-events: none;
        z-index: 9998;
        transition: all 0.1s ease-out;
    }
    
    .cursor-hover {
        width: 40px;
        height: 40px;
        background: rgba(255, 255, 255, 0.1);
    }
    
    @media (max-width: 768px) {
        .cursor, .cursor-follower {
            display: none;
        }
    }
`;
document.head.appendChild(cursorStyle);

// Update cursor position
document.addEventListener('mousemove', (e) => {
    cursor.style.left = e.clientX - 4 + 'px';
    cursor.style.top = e.clientY - 4 + 'px';
    
    setTimeout(() => {
        cursorFollower.style.left = e.clientX - 15 + 'px';
        cursorFollower.style.top = e.clientY - 15 + 'px';
    }, 50);
});

// Cursor hover effect
document.querySelectorAll('a, button, .project-card').forEach(element => {
    element.addEventListener('mouseenter', () => {
        cursor.classList.add('cursor-hover');
    });
    
    element.addEventListener('mouseleave', () => {
        cursor.classList.remove('cursor-hover');
    });
});

// Number counter animation for stats
function animateNumbers() {
    const counters = document.querySelectorAll('.stat-number');
    
    counters.forEach(counter => {
        const target = parseInt(counter.innerText);
        counter.innerText = '0';
        
        const updateCounter = () => {
            const current = parseInt(counter.innerText);
            const increment = target / 100;
            
            if (current < target) {
                counter.innerText = Math.ceil(current + increment);
                setTimeout(updateCounter, 20);
            } else {
                counter.innerText = target + '+';
            }
        };
        
        // Start animation when in viewport
        const observerCallback = (entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    updateCounter();
                    numberObserver.unobserve(entry.target);
                }
            });
        };
        
        const numberObserver = new IntersectionObserver(observerCallback, {
            threshold: 0.5
        });
        
        numberObserver.observe(counter);
    });
}

animateNumbers();

// Menu overlay toggle
const menuBtn = document.querySelector('.menu-btn');
const menuOverlay = document.getElementById('menu-overlay');
const menuCloseBtn = menuOverlay ? menuOverlay.querySelector('.menu-close') : null;
let isMenuOpen = false;

function openMenu() {
    if (!menuOverlay) return;
    isMenuOpen = true;
    menuOverlay.classList.add('open');
    menuOverlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (menuBtn) menuBtn.textContent = '[ ЗАКРЫТЬ ]';
}

function closeMenu() {
    if (!menuOverlay) return;
    isMenuOpen = false;
    menuOverlay.classList.remove('open');
    menuOverlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (menuBtn) menuBtn.textContent = menuBtn.dataset.originalText || '[ МЕНЮ ]';
}

if (menuBtn) {
    menuBtn.addEventListener('click', () => {
        if (isMenuOpen) closeMenu(); else openMenu();
    });
}

if (menuCloseBtn) {
    menuCloseBtn.addEventListener('click', closeMenu);
}

if (menuOverlay) {
    // Close on clicking backdrop (only when clicking outside the inner content)
    menuOverlay.addEventListener('click', (e) => {
        if (e.target === menuOverlay) closeMenu();
    });
}

// ESC to close
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isMenuOpen) closeMenu();
});

// Close on link click
document.querySelectorAll('#menu-overlay .menu-link').forEach(link => {
    link.addEventListener('click', () => {
        closeMenu();
    });
});


console.log('Portfolio initialized successfully!');
