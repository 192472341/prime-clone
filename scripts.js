// Open index.html in browser to run

class StreamingApp {
    constructor() {
        this.data = {};
        this.watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]');
        this.currentModal = null;
        this.searchResults = [];
        this.isSearchActive = false;
        
        this.init();
    }

    async init() {
        await this.loadData();
        this.setupEventListeners();
        this.renderContent();
        this.setupNavbarScroll();
        this.setupCarousels();
        this.setupSearch();
        this.setupKeyboardNavigation();
    }

    loadData() {
        try {
            const mockDataScript = document.getElementById('mock-data');
            this.data = JSON.parse(mockDataScript.textContent);
            console.log('Data loaded successfully');
        } catch (error) {
            console.error('Error loading mock data:', error);
            this.data = { continue: [], trending: [], recommended: [], originals: [] };
        }
    }

    setupEventListeners() {
        // Modal close events
        const modal = document.getElementById('detailsModal');
        const closeBtn = modal.querySelector('.modal-close');
        
        closeBtn.addEventListener('click', () => this.closeModal());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeModal();
        });

        // Escape key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.currentModal) {
                this.closeModal();
            }
        });

        // Watchlist button
        const watchlistBtn = document.querySelector('.watchlist-btn');
        watchlistBtn.addEventListener('click', () => this.showWatchlist());

        // Hero buttons
        const heroPlayBtn = document.querySelector('.hero-play-btn');
        const heroInfoBtn = document.querySelector('.hero-info-btn');
        
        heroPlayBtn.addEventListener('click', () => {
            alert('Play functionality would open video player');
        });
        
        heroInfoBtn.addEventListener('click', () => {
            const firstItem = this.data.trending[0] || this.data.recommended[0];
            if (firstItem) this.openModal(firstItem);
        });
    }

    setupNavbarScroll() {
        const navbar = document.querySelector('.navbar');
        let lastScrollY = window.scrollY;

        window.addEventListener('scroll', () => {
            const currentScrollY = window.scrollY;
            
            if (currentScrollY > 100) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }

            lastScrollY = currentScrollY;
        });
    }

    setupCarousels() {
        const carouselContainers = document.querySelectorAll('.carousel-container');
        
        carouselContainers.forEach(container => {
            const carousel = container.querySelector('.carousel');
            const prevBtn = container.querySelector('.carousel-nav-prev');
            const nextBtn = container.querySelector('.carousel-nav-next');
            
            if (!carousel || !prevBtn || !nextBtn) return;

            // Touch/mouse drag functionality
            let isDown = false;
            let startX;
            let scrollLeft;

            carousel.addEventListener('mousedown', (e) => {
                isDown = true;
                carousel.style.cursor = 'grabbing';
                startX = e.pageX - carousel.offsetLeft;
                scrollLeft = carousel.scrollLeft;
                e.preventDefault();
            });

            carousel.addEventListener('mouseleave', () => {
                isDown = false;
                carousel.style.cursor = 'grab';
            });

            carousel.addEventListener('mouseup', () => {
                isDown = false;
                carousel.style.cursor = 'grab';
            });

            carousel.addEventListener('mousemove', (e) => {
                if (!isDown) return;
                e.preventDefault();
                const x = e.pageX - carousel.offsetLeft;
                const walk = (x - startX) * 2;
                carousel.scrollLeft = scrollLeft - walk;
            });

            // Touch events
            carousel.addEventListener('touchstart', (e) => {
                startX = e.touches[0].pageX - carousel.offsetLeft;
                scrollLeft = carousel.scrollLeft;
            });

            carousel.addEventListener('touchmove', (e) => {
                if (!startX) return;
                const x = e.touches[0].pageX - carousel.offsetLeft;
                const walk = (x - startX) * 2;
                carousel.scrollLeft = scrollLeft - walk;
            });

            // Navigation buttons
            const cardWidth = 212; // Card width + gap
            const visibleCards = Math.floor(carousel.offsetWidth / cardWidth);
            const scrollAmount = cardWidth * Math.max(1, visibleCards);

            prevBtn.addEventListener('click', () => {
                carousel.scrollBy({
                    left: -scrollAmount,
                    behavior: 'smooth'
                });
            });

            nextBtn.addEventListener('click', () => {
                carousel.scrollBy({
                    left: scrollAmount,
                    behavior: 'smooth'
                });
            });

            // Update button visibility
            const updateButtons = () => {
                const scrollLeft = carousel.scrollLeft;
                const maxScroll = carousel.scrollWidth - carousel.offsetWidth;
                
                prevBtn.style.display = scrollLeft > 0 ? 'flex' : 'none';
                nextBtn.style.display = scrollLeft < maxScroll - 1 ? 'flex' : 'none';
            };

            carousel.addEventListener('scroll', updateButtons);
            window.addEventListener('resize', updateButtons);
            updateButtons();
        });
    }

    setupSearch() {
        const searchInput = document.querySelector('.search-input');
        const searchBtn = document.querySelector('.search-btn');
        
        if (!searchInput) return;

        let searchTimeout;

        const performSearch = (query) => {
            if (!query.trim()) {
                this.clearSearch();
                return;
            }

            this.searchResults = [];
            this.isSearchActive = true;

            // Search through all categories
            Object.values(this.data).forEach(category => {
                if (Array.isArray(category)) {
                    const matches = category.filter(item =>
                        item.title.toLowerCase().includes(query.toLowerCase()) ||
                        item.genres.some(genre => genre.toLowerCase().includes(query.toLowerCase())) ||
                        item.cast.some(actor => actor.toLowerCase().includes(query.toLowerCase()))
                    );
                    this.searchResults.push(...matches);
                }
            });

            this.renderSearchResults();
        };

        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                performSearch(e.target.value);
            }, 300);
        });

        searchBtn.addEventListener('click', () => {
            performSearch(searchInput.value);
        });

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                performSearch(searchInput.value);
            }
        });
    }

    setupKeyboardNavigation() {
        document.addEventListener('keydown', (e) => {
            // Only handle if no modal is open and not typing in search
            if (this.currentModal || document.activeElement.matches('input, textarea')) return;

            const carousels = document.querySelectorAll('.carousel');
            let currentCarousel = null;
            let currentIndex = -1;

            // Find focused card
            carousels.forEach((carousel, carouselIndex) => {
                const cards = carousel.querySelectorAll('.card');
                cards.forEach((card, cardIndex) => {
                    if (card === document.activeElement) {
                        currentCarousel = carouselIndex;
                        currentIndex = cardIndex;
                    }
                });
            });

            if (currentCarousel === null) return;

            const carousel = carousels[currentCarousel];
            const cards = carousel.querySelectorAll('.card');

            switch (e.key) {
                case 'ArrowLeft':
                    e.preventDefault();
                    if (currentIndex > 0) {
                        cards[currentIndex - 1].focus();
                    }
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    if (currentIndex < cards.length - 1) {
                        cards[currentIndex + 1].focus();
                    }
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    if (currentCarousel > 0) {
                        const prevCarousel = carousels[currentCarousel - 1];
                        const prevCards = prevCarousel.querySelectorAll('.card');
                        const targetIndex = Math.min(currentIndex, prevCards.length - 1);
                        prevCards[targetIndex].focus();
                    }
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    if (currentCarousel < carousels.length - 1) {
                        const nextCarousel = carousels[currentCarousel + 1];
                        const nextCards = nextCarousel.querySelectorAll('.card');
                        const targetIndex = Math.min(currentIndex, nextCards.length - 1);
                        nextCards[targetIndex].focus();
                    }
                    break;
                case 'Enter':
                case ' ':
                    e.preventDefault();
                    cards[currentIndex].click();
                    break;
            }
        });
    }

    renderContent() {
        Object.keys(this.data).forEach(category => {
            const carousel = document.querySelector(`[data-category="${category}"] .carousel`);
            if (carousel && this.data[category]) {
                carousel.innerHTML = this.renderCards(this.data[category]);
            }
        });
    }

    renderSearchResults() {
        const mainContent = document.querySelector('.main-content');
        
        if (!this.isSearchActive) return;

        // Hide all carousels and show search results
        const contentSections = document.querySelectorAll('.content-section');
        contentSections.forEach(section => section.style.display = 'none');

        // Remove existing search results
        const existingResults = document.querySelector('.search-results');
        if (existingResults) existingResults.remove();

        // Create search results section
        const searchSection = document.createElement('section');
        searchSection.className = 'content-section search-results';
        searchSection.innerHTML = `
            <h2 class="section-title">Search Results (${this.searchResults.length} found)</h2>
            <div class="search-grid">
                ${this.renderCards(this.searchResults, true)}
            </div>
        `;

        mainContent.insertBefore(searchSection, mainContent.firstChild);

        // Add grid styles
        const searchGrid = searchSection.querySelector('.search-grid');
        searchGrid.style.display = 'grid';
        searchGrid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(200px, 1fr))';
        searchGrid.style.gap = '20px';
    }

    clearSearch() {
        this.isSearchActive = false;
        this.searchResults = [];
        
        // Remove search results
        const searchResults = document.querySelector('.search-results');
        if (searchResults) searchResults.remove();

        // Show all carousels
        const contentSections = document.querySelectorAll('.content-section');
        contentSections.forEach(section => section.style.display = 'block');
    }

    renderCards(items, isGrid = false) {
        return items.map(item => {
            const isInWatchlist = this.watchlist.some(w => w.id === item.id);
            const progressBar = item.progress ? `<div class="progress-bar" style="width: ${item.progress}%"></div>` : '';
            
            return `
                <div class="card" tabindex="0" data-id="${item.id}" role="button" aria-label="View details for ${item.title}">
                    <img class="card-image" src="${item.poster}" alt="${item.title} poster" loading="lazy">
                    <div class="card-overlay">
                        <h3 class="card-title">${item.title}</h3>
                        <div class="card-meta">
                            <span>${item.year}</span>
                            <span>★ ${item.rating}</span>
                        </div>
                        <div class="card-actions">
                            <button class="card-action play-btn" aria-label="Play ${item.title}" title="Play">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M8,5.14V19.14L19,12.14L8,5.14Z"/>
                                </svg>
                            </button>
                            <button class="card-action info-btn" aria-label="More info about ${item.title}" title="More Info">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z"/>
                                </svg>
                            </button>
                            <button class="card-action watchlist-btn ${isInWatchlist ? 'in-watchlist' : ''}" 
                                    aria-label="${isInWatchlist ? 'Remove from' : 'Add to'} watchlist" 
                                    title="${isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="${isInWatchlist ? 'M19,13H5V11H19V13Z' : 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z'}"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    ${progressBar}
                </div>
            `;
        }).join('');
    }

    openModal(item) {
        const modal = document.getElementById('detailsModal');
        const posterImg = modal.querySelector('#modal-poster-img');
        const title = modal.querySelector('#modal-title');
        const year = modal.querySelector('.modal-year');
        const rating = modal.querySelector('.modal-rating');
        const duration = modal.querySelector('.modal-duration');
        const genres = modal.querySelector('.modal-genres');
        const description = modal.querySelector('.modal-description');
        const castList = modal.querySelector('.cast-list');
        const watchlistBtn = modal.querySelector('.modal-action-watchlist');

        // Populate modal content
        posterImg.src = item.poster;
        posterImg.alt = `${item.title} poster`;
        title.textContent = item.title;
        year.textContent = item.year;
        rating.textContent = `★ ${item.rating}`;
        duration.textContent = item.duration;
        description.textContent = item.description;

        // Render genres
        genres.innerHTML = item.genres.map(genre => 
            `<span class="genre-tag">${genre}</span>`
        ).join('');

        // Render cast
        castList.innerHTML = item.cast.map(actor =>
            `<span class="cast-member">${actor}</span>`
        ).join('');

        // Update watchlist button
        const isInWatchlist = this.watchlist.some(w => w.id === item.id);
        watchlistBtn.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="${isInWatchlist ? 'M19,13H5V11H19V13Z' : 'M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z'}"/>
            </svg>
            ${isInWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
        `;

        // Set up modal event listeners
        const playBtn = modal.querySelector('.modal-action-play');
        const posterPlayBtn = modal.querySelector('.modal-play-btn');

        playBtn.onclick = () => this.playContent(item);
        posterPlayBtn.onclick = () => this.playTrailer(item);
        watchlistBtn.onclick = () => this.toggleWatchlist(item);

        // Show modal
        modal.classList.add('active');
        modal.setAttribute('aria-hidden', 'false');
        this.currentModal = item;

        // Focus management
        const closeBtn = modal.querySelector('.modal-close');
        closeBtn.focus();

        // Trap focus in modal
        this.trapFocus(modal);
    }

    closeModal() {
        const modal = document.getElementById('detailsModal');
        modal.classList.remove('active');
        modal.setAttribute('aria-hidden', 'true');
        this.currentModal = null;

        // Hide trailer if playing
        const video = modal.querySelector('#modal-video');
        if (video) {
            video.style.display = 'none';
            video.pause();
            video.currentTime = 0;
        }

        // Return focus to the card that opened the modal
        if (this.focusedCard) {
            this.focusedCard.focus();
            this.focusedCard = null;
        }
    }

    playContent(item) {
        alert(`Playing: ${item.title}\n\nThis would launch the video player.`);
    }

    playTrailer(item) {
        const video = document.getElementById('modal-video');
        if (item.trailer) {
            video.src = item.trailer;
            video.style.display = 'block';
            video.play().catch(console.error);
        } else {
            // Use a placeholder video or show message
            alert('Trailer not available for this content.');
        }
    }

    toggleWatchlist(item) {
        const index = this.watchlist.findIndex(w => w.id === item.id);
        
        if (index > -1) {
            // Remove from watchlist
            this.watchlist.splice(index, 1);
        } else {
            // Add to watchlist
            this.watchlist.push({
                id: item.id,
                title: item.title,
                poster: item.poster,
                addedAt: new Date().toISOString()
            });
        }

        // Save to localStorage
        localStorage.setItem('watchlist', JSON.stringify(this.watchlist));

        // Update UI
        this.renderContent();
        if (this.currentModal) {
            this.openModal(item); // Refresh modal
        }

        // Show feedback
        const action = index > -1 ? 'removed from' : 'added to';
        this.showToast(`${item.title} ${action} your watchlist`);
    }

    showWatchlist() {
        if (this.watchlist.length === 0) {
            alert('Your watchlist is empty. Add some movies or shows to see them here!');
            return;
        }

        // Create a simple watchlist view
        const watchlistHtml = this.watchlist.map(item => `
            <div class="watchlist-item" style="display: flex; align-items: center; gap: 16px; padding: 12px; background: var(--secondary-bg); border-radius: 8px; margin-bottom: 12px;">
                <img src="${item.poster}" alt="${item.title}" style="width: 60px; height: 90px; object-fit: cover; border-radius: 4px;">
                <div style="flex: 1;">
                    <h4 style="margin: 0 0 4px 0; color: var(--text-primary);">${item.title}</h4>
                    <p style="margin: 0; color: var(--text-secondary); font-size: 0.9rem;">Added ${new Date(item.addedAt).toLocaleDateString()}</p>
                </div>
                <button onclick="app.removeFromWatchlist(${item.id})" style="background: var(--error-color); color: white; border: none; padding: 8px 12px; border-radius: 4px; cursor: pointer;">Remove</button>
            </div>
        `).join('');

        // Create modal-like overlay
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay active';
        overlay.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <button class="modal-close" onclick="this.parentElement.parentElement.remove()">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/>
                    </svg>
                </button>
                <div style="padding: 30px;">
                    <h2 style="margin: 0 0 20px 0; color: var(--text-primary);">My Watchlist (${this.watchlist.length} items)</h2>
                    <div class="watchlist-content">
                        ${watchlistHtml}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
    }

    removeFromWatchlist(id) {
        this.watchlist = this.watchlist.filter(item => item.id !== id);
        localStorage.setItem('watchlist', JSON.stringify(this.watchlist));
        
        // Refresh watchlist view
        const overlay = document.querySelector('.modal-overlay');
        if (overlay) overlay.remove();
        this.showWatchlist();
        
        this.renderContent();
    }

    showToast(message) {
        // Remove existing toast
        const existingToast = document.querySelector('.toast');
        if (existingToast) existingToast.remove();

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        toast.style.cssText = `
            position: fixed;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            background-color: var(--secondary-bg);
            color: var(--text-primary);
            padding: 12px 24px;
            border-radius: 8px;
            box-shadow: var(--card-shadow);
            z-index: 3000;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;

        document.body.appendChild(toast);

        // Animate in
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
        });

        // Remove after 3 seconds
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => {
                if (toast.parentNode) toast.remove();
            }, 300);
        }, 3000);
    }

    trapFocus(element) {
        const focusableElements = element.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        const handleTabKey = (e) => {
            if (e.key === 'Tab') {
                if (e.shiftKey) {
                    if (document.activeElement === firstElement) {
                        e.preventDefault();
                        lastElement.focus();
                    }
                } else {
                    if (document.activeElement === lastElement) {
                        e.preventDefault();
                        firstElement.focus();
                    }
                }
            }
        };

        element.addEventListener('keydown', handleTabKey);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new StreamingApp();
    
    // Add click event delegation for cards
    document.addEventListener('click', (e) => {
        const card = e.target.closest('.card');
        if (!card) return;

        const id = parseInt(card.dataset.id);
        
        // Find item in data
        let item = null;
        Object.values(window.app.data).forEach(category => {
            if (Array.isArray(category)) {
                const found = category.find(i => i.id === id);
                if (found) item = found;
            }
        });

        // Check if search results are active
        if (window.app.isSearchActive && !item) {
            item = window.app.searchResults.find(i => i.id === id);
        }

        if (!item) return;

        // Handle different button clicks
        if (e.target.closest('.play-btn')) {
            e.stopPropagation();
            window.app.playContent(item);
        } else if (e.target.closest('.info-btn')) {
            e.stopPropagation();
            window.app.focusedCard = card;
            window.app.openModal(item);
        } else if (e.target.closest('.watchlist-btn')) {
            e.stopPropagation();
            window.app.toggleWatchlist(item);
        } else {
            // Card click opens modal
            window.app.focusedCard = card;
            window.app.openModal(item);
        }
    });
});

// Handle window resize for responsive carousel navigation
window.addEventListener('resize', () => {
    // Debounce resize events
    clearTimeout(window.resizeTimeout);
    window.resizeTimeout = setTimeout(() => {
        if (window.app) {
            window.app.setupCarousels();
        }
    }, 250);
});