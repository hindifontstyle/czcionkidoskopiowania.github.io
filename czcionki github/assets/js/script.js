/**
 * SymbolAndEmoji.com JavaScript
 * Contains functions for symbol copying, search, lightbox, video autoplay, and other interactive features
 */

// ----- Copy Control Functions -----

function resetCopyStatus() {
  const copyStatus = document.getElementById("copy-status");
  if (copyStatus) copyStatus.style.display = "none";
}

function copySymbol(element) {
  const symbol = element.textContent;
  copyToInput(symbol);
  copyDirectlyToClipboard(symbol);
  showCopyFeedback(element);
}

function copyToInput(symbol) {
  const input = document.getElementById("symbol-input");
  if (input) {
    input.value += symbol;
    showCopyStatus();
  }
}

function copyDirectlyToClipboard(symbol) {
  const textarea = document.createElement("textarea");
  document.body.appendChild(textarea);
  textarea.value = symbol;
  textarea.select();
  try {
    document.execCommand("copy");
  } catch (err) {
    console.error("Failed to copy directly: ", err);
  }
  document.body.removeChild(textarea);
}

function copyToClipboard() {
  const input = document.getElementById("symbol-input");
  if (input) {
    input.select();
    try {
      document.execCommand("copy");
      alert("Symbole skopiowane do schowka!");
    } catch (err) {
      console.error("Failed to copy from input: ", err);
      alert("Nie udało się skopiować. Spróbuj wybrać ręcznie.");
    }
  }
}

function removeInput() {
  const input = document.getElementById("symbol-input");
  if (input) input.value = "";
  resetCopyStatus();
}

function showCopyStatus() {
  const copyStatus = document.getElementById("copy-status");
  if (copyStatus) {
    copyStatus.style.display = "inline-block";
    setTimeout(() => {
      copyStatus.style.display = "none";
    }, 1500); // Slightly longer visibility
  }
}

// ----- Tooltip and Copy Feedback -----

function showCopyTooltip(element) {
  const tooltip = document.createElement("div");
  tooltip.className = "copy-tooltip";
  tooltip.textContent = "Kliknij, aby skopiować!";
  element.appendChild(tooltip);
}

function showCopyFeedback(element) {
  element.classList.add("copy-success");
  setTimeout(() => {
    element.classList.remove("copy-success");
  }, 300);
}

// ----- Search Functionality -----

const symbolMap = new Map();

function initializeSymbolMap() {
  document.querySelectorAll(".gallery b").forEach((symbol) => {
    const name = symbol.getAttribute("data-name");
    const value = symbol.textContent.trim();
    const galleryType = symbol.closest(".gallery")?.id || "unknown"; // Add null check
    if (name && value) {
      symbolMap.set(name.toLowerCase(), { name, value, type: galleryType });
    }
  });
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function setupSearch() {
  const searchInput = document.getElementById("symbol-search");
  const searchResults = document.getElementById("search-results");

  if (!searchInput || !searchResults) return; // Exit if elements not found

  searchInput.addEventListener(
    "input",
    debounce((e) => {
      const query = e.target.value.toLowerCase();
      if (query.length < 2) {
        searchResults.style.display = "none";
        return;
      }
      const matches = Array.from(symbolMap.entries())
        .filter(([name, data]) => {
          return (
            name.includes(query) || data.value.toLowerCase().includes(query)
          );
        })
        .slice(0, 10);

      if (matches.length > 0) {
        searchResults.innerHTML = matches
          .map(
            ([_, symbol]) => `
            <div class="search-result-item" onclick="handleSearchResult('${
              symbol.value
            }')">
              <span class="search-result-symbol">${symbol.value}</span>
              <span class="search-result-name">${symbol.name}</span>
              <span class="search-result-category">${getGalleryName(
                symbol.type
              )}</span>
            </div>`
          )
          .join("");
        searchResults.style.display = "block";
      } else {
        searchResults.innerHTML = `
          <div class="search-result-item">
            <span class="search-result-name">Nie znaleziono wyników</span>
          </div>`;
        searchResults.style.display = "block";
      }
    }, 300)
  );

  // Hide results when clicking outside
  document.addEventListener("click", function (event) {
    if (!searchResults.contains(event.target) && event.target !== searchInput) {
      searchResults.style.display = "none";
    }
  });
}

function handleSearchResult(symbol) {
  copyToInput(symbol);
  showCopyStatus();
  copyDirectlyToClipboard(symbol);
  const searchResults = document.getElementById("search-results");
  const searchInput = document.getElementById("symbol-search");
  if (searchResults) searchResults.style.display = "none";
  if (searchInput) searchInput.value = "";
}

function getGalleryName(galleryId) {
  if (!galleryId || typeof galleryId !== "string") return "Symbol";
  return galleryId
    .replace("-gallery", "")
    .replace("-symbols", "") // Add more replacements if needed
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function isTouchDevice() {
  return "ontouchstart" in window || navigator.maxTouchPoints > 0;
}

// ----- Lazy Loading for Galleries -----

function setupLazyLoading() {
  if ("IntersectionObserver" in window) {
    const galleryContainers = document.querySelectorAll(".gallery");

    const lazyLoadObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const gallery = entry.target;
            const symbols = gallery.querySelectorAll("b");

            // Gradually reveal symbols with a slight delay for better performance
            symbols.forEach((symbol, index) => {
              setTimeout(() => {
                symbol.classList.add("loaded");
              }, index * 5); // 5ms delay between each symbol
            });

            // Stop observing once loaded
            observer.unobserve(gallery);
          }
        });
      },
      {
        rootMargin: "100px", // Load when within 100px of viewport
        threshold: 0.1,
      }
    );

    galleryContainers.forEach((gallery) => {
      lazyLoadObserver.observe(gallery);
    });
  }
}

// ----- NEW: Simple Lightbox Functionality -----
function setupLightbox() {
  const modal = document.getElementById("lightbox-modal");
  const imgTrigger = document.getElementById("homepage-screenshot-img"); // Image trigger
  const videoTriggers = document.querySelectorAll(".video-lightbox-trigger"); // Video triggers
  const modalImg = document.getElementById("lightbox-img");
  const modalVideo = document.getElementById("lightbox-video"); // Reference the video element in modal
  const captionText = document.getElementById("lightbox-caption");
  const closeBtn = document.querySelector(".lightbox-close");

  // Check essential elements
  if (!modal || !modalImg || !modalVideo || !captionText || !closeBtn) {
    console.warn("Lightbox core elements not found. Skipping lightbox setup.");
    return;
  }

  // Function to open the modal
  const openModal = (type, src, caption) => {
    captionText.innerHTML = caption || "";
    if (type === "image") {
      modalImg.src = src;
      modalImg.style.display = "block";
      modalVideo.style.display = "none"; // Hide video element
      modalVideo.pause(); // Ensure video is paused
      modalVideo.src = ""; // Clear src to stop potential loading
    } else if (type === "video") {
      modalVideo.src = src;
      modalVideo.style.display = "block";
      modalImg.style.display = "none"; // Hide image element
      modalImg.src = ""; // Clear src
      modalVideo
        .play()
        .catch((e) => console.warn("Lightbox video play failed:", e)); // Attempt to play video
    }
    modal.style.display = "block";
  };

  // Function to close the modal
  const closeModal = function () {
    modal.style.display = "none";
    // Reset both image and video elements
    modalImg.src = "";
    modalVideo.pause();
    modalVideo.src = "";
    modalImg.style.display = "none";
    modalVideo.style.display = "none";
  };

  // Attach listener to image trigger (if exists)
  if (imgTrigger) {
    imgTrigger.onclick = function () {
      openModal("image", this.src, this.alt);
    };
  } else {
    console.warn("Image trigger #homepage-screenshot-img not found.");
  }

  // Attach listeners to video triggers (if they exist)
  if (videoTriggers.length > 0) {
    videoTriggers.forEach((trigger) => {
      trigger.onclick = function () {
        const videoSrc = this.dataset.videoSrc;
        const caption = this.dataset.caption;
        if (videoSrc) {
          openModal("video", videoSrc, caption);
        } else {
          console.warn("Video trigger clicked, but data-video-src is missing.");
        }
      };
    });
  } else {
    console.warn("Video triggers .video-lightbox-trigger not found.");
  }

  // Close when clicking the close button
  closeBtn.onclick = closeModal;

  // Close when clicking outside the content (image or video)
  modal.onclick = function (event) {
    // Check if the click target is the modal background itself, not the content within it
    if (event.target === modal) {
      closeModal();
    }
  };

  // Close with Escape key
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && modal.style.display === "block") {
      closeModal();
    }
  });
}

// Initialize on page load
document.addEventListener("DOMContentLoaded", function () {
  initializeSymbolMap();
  setupSearch();
  setupLazyLoading();
  setupLightbox(); // Setup combined lightbox for images and videos
  if (isTouchDevice()) {
    document.body.classList.add("touch-device");
  }
});

// ----- FAQ Functionality -----
document.addEventListener('DOMContentLoaded', function() {
    const faqQuestions = document.querySelectorAll('.faq-question');
    
    faqQuestions.forEach(question => {
        question.addEventListener('click', () => {
            const item = question.parentElement;
            const isActive = item.classList.contains('active');
            
            // Close all other items (accordion behavior)
            document.querySelectorAll('.faq-item').forEach(otherItem => {
                if (otherItem !== item) {
                    otherItem.classList.remove('active');
                    const otherAnswer = otherItem.querySelector('.faq-answer');
                    if (otherAnswer) otherAnswer.style.maxHeight = null;
                }
            });

            // Toggle current item
            if (!isActive) {
                item.classList.add('active');
                const answer = item.querySelector('.faq-answer');
                answer.style.maxHeight = answer.scrollHeight + "px";
            } else {
                item.classList.remove('active');
                const answer = item.querySelector('.faq-answer');
                answer.style.maxHeight = null;
            }
        });
    });
});
