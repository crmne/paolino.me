document.addEventListener('DOMContentLoaded', function() {
  'use strict';

  var topNav = document.querySelector('.top-nav');
  var menuOpenIcon = document.querySelector('.nav__icon-menu');
  var menuCloseIcon = document.querySelector('.nav__icon-close');
  var searchOpenIcon = document.querySelector('.nav__icon-search');
  var searchCloseIcon = document.querySelector('.search__close');
  var searchBox = document.querySelector('.search');
  var searchFocusTimer;

  function toggleClass(element, className, enabled) {
    if (element) element.classList.toggle(className, enabled);
  }

  function syncScrollLock() {
    var hasOverlay = (topNav && topNav.classList.contains('is-visible')) ||
      (searchBox && searchBox.classList.contains('is-visible'));
    document.body.classList.toggle('is-locked', Boolean(hasOverlay));
  }

  function menuOpen() {
    toggleClass(searchBox, 'is-visible', false);
    toggleClass(topNav, 'is-visible', true);
    syncScrollLock();
  }

  function menuClose() {
    toggleClass(topNav, 'is-visible', false);
    syncScrollLock();
  }

  function focusSearchInput() {
    var input = document.getElementById('js-search-input');
    if (!input) return;

    try {
      input.focus({ preventScroll: true });
    } catch (error) {
      input.focus();
    }

    searchFocusTimer = window.setTimeout(function() {
      if (searchBox && searchBox.classList.contains('is-visible')) input.focus();
    }, 150);
  }

  function searchOpen() {
    toggleClass(topNav, 'is-visible', false);
    toggleClass(searchBox, 'is-visible', true);
    syncScrollLock();
    if (window.initializeSiteSearch) window.initializeSiteSearch();
    focusSearchInput();
  }

  function searchClose() {
    window.clearTimeout(searchFocusTimer);
    toggleClass(searchBox, 'is-visible', false);
    syncScrollLock();
  }

  function clearSearch() {
    var input = document.getElementById('js-search-input');
    if (!input) return;
    input.value = '';
    input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Backspace' }));
  }

  if (menuOpenIcon) menuOpenIcon.addEventListener('click', menuOpen);
  if (menuCloseIcon) menuCloseIcon.addEventListener('click', menuClose);
  if (searchOpenIcon) searchOpenIcon.addEventListener('click', searchOpen);
  if (searchCloseIcon) {
    searchCloseIcon.addEventListener('click', function() {
      clearSearch();
      searchClose();
    });
  }
  if (searchBox) {
    searchBox.addEventListener('click', function(event) {
      if (!event.target.closest('.search__box')) searchClose();
    });
  }
  document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape' && searchBox && searchBox.classList.contains('is-visible')) {
      event.preventDefault();
      searchClose();
    }
  });

  var initialScroll = window.scrollY;
  var scrollTicking = false;
  var header = document.querySelector('.header');
  var topButton = document.querySelector('.top');

  function updateScrollUI() {
    var scroll = window.scrollY;
    toggleClass(header, 'is-hide', scroll > initialScroll && initialScroll > 70);
    toggleClass(topButton, 'is-active', scroll > window.innerHeight);
    initialScroll = scroll;
    scrollTicking = false;
  }

  window.addEventListener('scroll', function() {
    if (!scrollTicking) {
      window.requestAnimationFrame(updateScrollUI);
      scrollTicking = true;
    }
  }, { passive: true });

  if (topButton) {
    topButton.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  var grid = document.querySelector('.grid');
  var masonry = null;
  if (grid && window.Masonry) {
    masonry = new Masonry(grid, {
      itemSelector: '.grid__post',
      percentPosition: true
    });
    if (window.imagesLoaded) {
      imagesLoaded(grid).on('progress', function() { masonry.layout(); });
    }
    if (document.fonts) {
      // Web fonts can change card heights after the initial layout.
      document.fonts.ready.then(function() { masonry.layout(); });
    }
  }

  var loadButton = document.querySelector('.load-more-posts');
  var loadMoreSection = document.querySelector('.load-more-section');

  function paginationPagePath(pageNumber) {
    return pagination_page_path_template.replace('__page__', pageNumber);
  }

  function resetLoadMoreButton() {
    if (!loadButton) return;
    loadButton.classList.remove('is-disabled');
    loadButton.setAttribute('aria-disabled', 'false');
    loadButton.href = pagination_next_url;
    loadButton.innerHTML = 'Load Posts <ion-icon name="arrow-down-outline"></ion-icon>';
  }

  if (loadButton) {
    loadButton.addEventListener('click', function(event) {
      event.preventDefault();
      var requestUrl = pagination_next_url || paginationPagePath(pagination_next_page_number);

      if (!requestUrl || !pagination_next_page_number) {
        toggleClass(loadMoreSection, 'hide', true);
        return;
      }

      loadButton.classList.add('is-disabled');
      loadButton.setAttribute('aria-disabled', 'true');
      loadButton.textContent = 'Loading...';

      fetch(requestUrl, { credentials: 'same-origin' })
        .then(function(response) {
          if (!response.ok) throw new Error('Could not load more posts');
          return response.text();
        })
        .then(function(html) {
          var page = new DOMParser().parseFromString(html, 'text/html');
          var posts = Array.from(page.querySelectorAll('.grid__post'));
          if (!posts.length) {
            toggleClass(loadMoreSection, 'hide', true);
            return;
          }

          posts.forEach(function(post) { grid.appendChild(post); });
          if (masonry) {
            masonry.appended(posts);
            if (window.imagesLoaded) {
              imagesLoaded(posts).on('progress', function() { masonry.layout(); });
            }
          }

          pagination_next_page_number += 1;
          pagination_next_url = paginationPagePath(pagination_next_page_number);
          if (pagination_next_page_number > pagination_available_pages_number) {
            toggleClass(loadMoreSection, 'hide', true);
          } else {
            resetLoadMoreButton();
          }
        })
        .catch(resetLoadMoreButton)
        .finally(function() {
          loadButton.classList.remove('is-disabled');
          loadButton.setAttribute('aria-disabled', 'false');
        });
    });
  }

  // Theme toggle: flips between light and dark and remembers the choice.
  // With no saved choice, the page follows the system setting.
  var themeToggle = document.querySelector('.nav__icon-theme');
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function currentTheme() {
    var explicit = document.documentElement.getAttribute('data-theme');
    if (explicit === 'light' || explicit === 'dark') return explicit;
    return darkQuery && darkQuery.matches ? 'dark' : 'light';
  }

  function syncThemeControls() {
    var theme = currentTheme();
    if (themeToggle) {
      var next = theme === 'dark' ? 'light' : 'dark';
      themeToggle.setAttribute('aria-label', 'Switch to ' + next + ' theme');
      themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    }
    document.querySelectorAll('meta[name="theme-color"]').forEach(function(meta) {
      meta.setAttribute('content', theme === 'dark' ? '#121110' : '#f4f0e6');
    });
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function() {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      function apply() {
        document.documentElement.setAttribute('data-theme', next);
        try { window.localStorage.setItem('theme', next); } catch (error) {}
        syncThemeControls();
      }

      // The new theme spreads out in a circle from the switch, where the
      // browser can and the visitor hasn't asked for less motion.
      var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!document.startViewTransition || still) {
        apply();
        return;
      }
      var box = themeToggle.getBoundingClientRect();
      var x = box.left + box.width / 2;
      var y = box.top + box.height / 2;
      var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      var root = document.documentElement;
      root.classList.add('theme-switching');
      var transition = document.startViewTransition(apply);
      transition.finished.finally(function() { root.classList.remove('theme-switching'); });
      transition.ready.then(function() {
        document.documentElement.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 550, easing: 'cubic-bezier(.22, 1, .36, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function() {});
    });
  }

  if (darkQuery && darkQuery.addEventListener) {
    darkQuery.addEventListener('change', syncThemeControls);
  }
  syncThemeControls();

  var home = document.querySelector('.home');
  if (home && !home.querySelector('section.author')) {
    var inner = home.querySelector('.container__inner');
    if (inner) inner.classList.add('without-author');
  }

  document.querySelectorAll('.post__content .highlighter-rouge .highlight, .page__content .highlighter-rouge .highlight').forEach(function(block) {
    if (block.querySelector('.code-copy-button')) return;
    var pre = block.querySelector('pre');
    if (!pre) return;

    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy-button';
    button.setAttribute('aria-label', 'Copy code to clipboard');
    button.textContent = 'Copy';

    button.addEventListener('click', function() {
      copyTextToClipboard(pre.textContent.replace(/\n$/, ''))
        .then(function() { setCopiedState(button); })
        .catch(function() {
          button.textContent = 'Failed';
          button.disabled = true;
        });
    });
    block.appendChild(button);
  });

  function setCopiedState(button) {
    button.classList.add('is-copied');
    button.textContent = 'Copied';
    window.clearTimeout(button.copyTimeoutId);
    button.copyTimeoutId = window.setTimeout(function() {
      button.classList.remove('is-copied');
      button.textContent = 'Copy';
    }, 1600);
  }

  function copyTextToClipboard(value) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value);
    }

    return new Promise(function(resolve, reject) {
      var textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      document.body.appendChild(textarea);
      textarea.select();

      try {
        var copied = document.execCommand('copy');
        document.body.removeChild(textarea);
        copied ? resolve() : reject(new Error('Copy command failed'));
      } catch (error) {
        document.body.removeChild(textarea);
        reject(error);
      }
    });
  }
});
