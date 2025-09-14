class Carousel {
    constructor(containerSelector, options = {}) {
        this.container = document.querySelector(containerSelector);
        if (!this.container) {
            console.error('Контейнер карусели не найден');
            return;
        }

        this.carousel = this.container.querySelector('.carousel');
        this.cards = Array.from(this.container.querySelectorAll('.member-card'));
        
        this.settings = {
            autoPlayDelay: 4000,
            transitionDuration: 500,
            showDots: true,
            dotsContainer: '.carousel-dots',
            dotClass: 'dot',
            activeDotClass: 'active',
            breakpoint: 992,
            ...options
        };

        this.currentIndex = 0;
        this.autoPlayInterval = null;
        this.isAutoPlaying = false;
        this.dots = [];
        this.isActive = false;
        this.cardWidth = 0;

        this.init();
        this.setupResponsive();
    }

    init() {
        if (this.cards.length === 0) {
            console.error('Карточки не найдены');
            return;
        }

        this.checkBreakpoint();
    }

    checkBreakpoint() {
        const isMobileView = window.innerWidth <= this.settings.breakpoint;
        
        if (isMobileView && !this.isActive) {
            this.activateCarousel();
        } else if (!isMobileView && this.isActive) {
            this.deactivateCarousel();
        }
    }

    activateCarousel() {
        this.isActive = true;
        this.container.classList.add('carousel-mobile-active');
        
        this.cloneCardsForSeamlessLoop();
        if (this.settings.showDots) {
            this.createDots();
        }
        this.setupEventListeners();
        this.startAutoPlay();
        this.updateCarousel();
    }

    deactivateCarousel() {
        this.isActive = false;
        this.stopAutoPlay();
        this.container.classList.remove('carousel-mobile-active');
        
        const clones = this.carousel.querySelectorAll('.carousel-clone');
        clones.forEach(clone => clone.remove());
        
        const dotsContainer = this.container.querySelector('.carousel-dots');
        if (dotsContainer) {
            dotsContainer.innerHTML = '';
        }
        
        this.carousel.style.transform = 'translateX(0)';
        this.currentIndex = 0;
        this.removeEventListeners();
    }

    setupResponsive() {
        window.addEventListener('resize', () => {
            this.checkBreakpoint();
        });
    }

    removeEventListeners() {
        const prevBtn = this.container.querySelector('[data-carousel-prev]');
        const nextBtn = this.container.querySelector('[data-carousel-next]');

        if (prevBtn) {
            prevBtn.replaceWith(prevBtn.cloneNode(true));
        }

        if (nextBtn) {
            nextBtn.replaceWith(nextBtn.cloneNode(true));
        }

        this.container.ontouchstart = null;
        this.container.ontouchmove = null;
        this.container.ontouchend = null;
        this.container.onmouseenter = null;
        this.container.onmouseleave = null;
    }

    cloneCardsForSeamlessLoop() {
        const clones = this.cards.map(card => card.cloneNode(true));
        clones.forEach(clone => {
            clone.classList.add('carousel-clone');
            this.carousel.appendChild(clone);
        });
    }

    createDots() {
        let dotsContainer;
        
        if (this.settings.dotsContainer) {
            dotsContainer = this.container.querySelector(this.settings.dotsContainer);
        }
        
        if (!dotsContainer) {
            dotsContainer = document.createElement('div');
            dotsContainer.className = 'carousel-dots';
            this.container.appendChild(dotsContainer);
        }

        dotsContainer.innerHTML = '';

        this.dots = [];
        for (let i = 0; i < this.cards.length; i++) {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = this.settings.dotClass;
            dot.setAttribute('aria-label', `Перейти к слайду ${i + 1}`);
            dot.setAttribute('data-slide', i);
            
            dot.addEventListener('click', () => {
                this.goToSlide(i);
            });

            dotsContainer.appendChild(dot);
            this.dots.push(dot);
        }

        this.updateDots();
    }

    updateDots() {
        if (!this.settings.showDots || !this.isActive) return;

        this.dots.forEach((dot, index) => {
            const isActive = index === this.currentIndex % this.cards.length;
            dot.classList.toggle(this.settings.activeDotClass, isActive);
            dot.setAttribute('aria-current', isActive ? 'true' : 'false');
        });
    }

    setupEventListeners() {
        const prevBtn = this.container.querySelector('[data-carousel-prev]');
        const nextBtn = this.container.querySelector('[data-carousel-next]');

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                this.prevSlide();
                this.resetAutoPlay();
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.nextSlide();
                this.resetAutoPlay();
            });
        }

        this.container.addEventListener('mouseenter', () => {
            this.stopAutoPlay();
        });

        this.container.addEventListener('mouseleave', () => {
            if (this.isAutoPlaying) {
                this.startAutoPlay();
            }
        });

        this.setupTouchEvents();

        document.addEventListener('keydown', (e) => {
            if (this.container.contains(document.activeElement)) {
                if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    this.prevSlide();
                    this.resetAutoPlay();
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    this.nextSlide();
                    this.resetAutoPlay();
                }
            }
        });
    }

    setupTouchEvents() {
        let startX = 0;
        let startY = 0;
        let isScrolling = false;

        this.container.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            isScrolling = false;
            this.stopAutoPlay();
        }, { passive: true });

        this.container.addEventListener('touchmove', (e) => {
            if (!isScrolling) {
                const moveX = e.touches[0].clientX;
                const moveY = e.touches[0].clientY;
                
                if (Math.abs(moveY - startY) > Math.abs(moveX - startX)) {
                    isScrolling = true;
                }
            }
        }, { passive: true });

        this.container.addEventListener('touchend', (e) => {
            if (isScrolling) {
                this.startAutoPlay();
                return;
            }

            const endX = e.changedTouches[0].clientX;
            const diff = startX - endX;

            if (Math.abs(diff) > 50) {
                if (diff > 0) {
                    this.nextSlide();
                } else {
                    this.prevSlide();
                }
            }
            
            this.startAutoPlay();
        }, { passive: true });
    }

    updateCarousel() {
        if (!this.isActive) return;

        this.cardWidth = this.cards[0].offsetWidth + 
                        parseInt(getComputedStyle(this.cards[0]).marginRight) + 
                        parseInt(getComputedStyle(this.cards[0]).marginLeft);
        
        const offset = -this.currentIndex * this.cardWidth;
        this.carousel.style.transform = `translateX(${offset}px)`;

        this.updateDots();
        this.handleSeamlessLoop();
    }

    handleSeamlessLoop() {
        if (!this.isActive) return;

        const totalOriginalCards = this.cards.length;
        
        if (this.currentIndex >= totalOriginalCards) {
            setTimeout(() => {
                this.carousel.style.transition = 'none';
                this.currentIndex = 0;
                this.updateCarousel();
                
                setTimeout(() => {
                    this.carousel.style.transition = `transform ${this.settings.transitionDuration}ms ease-in-out`;
                }, 50);
            }, this.settings.transitionDuration);
        } else if (this.currentIndex < 0) {
            setTimeout(() => {
                this.carousel.style.transition = 'none';
                this.currentIndex = totalOriginalCards - 1;
                this.updateCarousel();
                
                setTimeout(() => {
                    this.carousel.style.transition = `transform ${this.settings.transitionDuration}ms ease-in-out`;
                }, 50);
            }, this.settings.transitionDuration);
        }
    }

    nextSlide() {
        if (!this.isActive) return;
        this.currentIndex++;
        this.updateCarousel();
    }

    prevSlide() {
        if (!this.isActive) return;
        this.currentIndex--;
        this.updateCarousel();
    }

    goToSlide(index) {
        if (!this.isActive) return;
        if (index >= 0 && index < this.cards.length) {
            this.currentIndex = index;
            this.updateCarousel();
            this.resetAutoPlay();
        }
    }

    startAutoPlay() {
        if (!this.isActive) return;
        
        this.stopAutoPlay();
        this.isAutoPlaying = true;
        
        this.autoPlayInterval = setInterval(() => {
            this.nextSlide();
        }, this.settings.autoPlayDelay);
    }

    stopAutoPlay() {
        if (this.autoPlayInterval) {
            clearInterval(this.autoPlayInterval);
            this.autoPlayInterval = null;
        }
        this.isAutoPlaying = false;
    }

    resetAutoPlay() {
        if (!this.isActive) return;
        this.stopAutoPlay();
        this.startAutoPlay();
    }

    play() {
        if (!this.isActive) return;
        this.startAutoPlay();
    }

    pause() {
        if (!this.isActive) return;
        this.stopAutoPlay();
    }

    next() {
        if (!this.isActive) return;
        this.nextSlide();
        this.resetAutoPlay();
    }

    prev() {
        if (!this.isActive) return;
        this.prevSlide();
        this.resetAutoPlay();
    }

    goTo(index) {
        if (!this.isActive) return;
        this.goToSlide(index);
    }

    destroy() {
        this.stopAutoPlay();
        this.deactivateCarousel();
        window.removeEventListener('resize', this.checkBreakpoint);
    }
}

class StagesCarousel {
    constructor(containerSelector) {
        this.container = document.querySelector(containerSelector);
        if (!this.container) {
            console.error('Контейнер карусели этапов не найден');
            return;
        }

        this.carousel = this.container.querySelector('.stages-carousel');
        this.cards = Array.from(this.container.querySelectorAll('.stage-card'));
        
        this.prevBtns = document.querySelectorAll('[data-stages-prev]');
        this.nextBtns = document.querySelectorAll('[data-stages-next]');
        
        this.counter = this.container.querySelector('.stages-counter');
        this.allCounters = document.querySelectorAll('.stages-counter');
        
        this.currentIndex = 0;
        this.cardsPerView = this.getCardsPerView();
        this.totalSlides = Math.ceil(this.cards.length / this.cardsPerView);
        
        this.init();
        this.setupEventListeners();
        this.setupResponsive();
    }

    init() {
        if (this.cards.length === 0) {
            console.error('Карточки этапов не найдены');
            return;
        }

        this.updateCarousel();
    }

    getCardsPerView() {
        if (window.innerWidth <= 767) return 1;
        if (window.innerWidth <= 991) return 2;
        return 3;
    }

    updateCardsPerView() {
        const oldCardsPerView = this.cardsPerView;
        this.cardsPerView = this.getCardsPerView();
        
        if (oldCardsPerView !== this.cardsPerView) {
            this.totalSlides = Math.ceil(this.cards.length / this.cardsPerView);
            
            if (this.currentIndex >= this.totalSlides) {
                this.currentIndex = this.totalSlides - 1;
            }
            
            this.updateCarousel();
        }
    }

    setupResponsive() {
        window.addEventListener('resize', () => {
            this.updateCardsPerView();
        });
    }

    setupEventListeners() {
        this.prevBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.prevSlide();
            });
        });

        this.nextBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                this.nextSlide();
            });
        });
    }

    updateCarousel() {
        const cardWidth = 100 / this.cardsPerView;
        const offset = -this.currentIndex * this.cardsPerView * cardWidth;
        this.carousel.style.transform = `translateX(${offset}%)`;
        
        if (this.allCounters.length > 0) {
            const startIndex = this.currentIndex * this.cardsPerView;
            const endIndex = Math.min(startIndex + this.cardsPerView, this.cards.length);
            const counterText = `<b>${endIndex}/</b>${this.cards.length}`;
            
            this.allCounters.forEach(counter => {
                counter.innerHTML = counterText;
            });
        }
        
        this.toggleNavigationButtons();
    }

    toggleNavigationButtons() {
        const isFirstSlide = this.currentIndex === 0;
        const isLastSlide = this.currentIndex === this.totalSlides - 1;
        
        this.prevBtns.forEach(btn => {
            btn.disabled = isFirstSlide;
        });
        
        this.nextBtns.forEach(btn => {
            btn.disabled = isLastSlide;
        });
    }

    nextSlide() {
        if (this.currentIndex < this.totalSlides - 1) {
            this.currentIndex++;
            this.updateCarousel();
        }
    }

    prevSlide() {
        if (this.currentIndex > 0) {
            this.currentIndex--;
            this.updateCarousel();
        }
    }

    goToSlide(index) {
        if (index >= 0 && index < this.totalSlides) {
            this.currentIndex = index;
            this.updateCarousel();
        }
    }

    destroy() {
        this.prevBtns.forEach(btn => {
            btn.replaceWith(btn.cloneNode(true));
        });
        
        this.nextBtns.forEach(btn => {
            btn.replaceWith(btn.cloneNode(true));
        });
        
        window.removeEventListener('resize', this.updateCardsPerView);
    }
}

document.addEventListener('DOMContentLoaded', function() {
    const carousel = new Carousel('.carousel-container', {
        autoPlayDelay: 4000,
        transitionDuration: 500,
        showDots: true,
        dotsContainer: '.carousel-dots',
        dotClass: 'dot',
        activeDotClass: 'active',
        breakpoint: 991
    });

    const stagesCarousel = new StagesCarousel('.stages-container');

    window.carousel = carousel;
    window.stagesCarousel = stagesCarousel;
});