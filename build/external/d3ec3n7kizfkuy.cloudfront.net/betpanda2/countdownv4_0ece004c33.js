// Function to check if we're on any root page (including locales)
function isOnRootPage() {
  const currentPath = window.location.pathname;
  
  // Remove trailing slash if present
  const cleanPath = currentPath.replace(/\/$/, '');
  
  // Split path into segments
  const pathSegments = cleanPath.split('/').filter(segment => segment.length > 0);
  
  // Root page conditions:
  // 1. Empty path (just domain) - "/"
  // 2. Single segment that looks like a locale (2-5 letters, common language codes)
  // 3. Single segment that's exactly "index.html" or similar
  
  if (pathSegments.length === 0) {
    return true; // Just domain: example.com/
  }
  
  if (pathSegments.length === 1) {
    const firstSegment = pathSegments[0].toLowerCase();
    
    // Check if it's a locale (common language codes)
    const localePatterns = [
      'en', 'es', 'fr', 'de', 'it', 'pt', 'ru', 'ja', 'ko', 'zh',
      'ar', 'hi', 'nl', 'pl', 'tr', 'vi', 'th', 'sv', 'da', 'no',
      'fi', 'el', 'cs', 'hu', 'ro', 'uk', 'he', 'id', 'ms', 'fil'
    ];
    
    // Also check for country-specific locales like en-us, es-mx
    const isLocale = localePatterns.includes(firstSegment) || 
                     /^[a-z]{2}(-[a-z]{2})?$/.test(firstSegment);
    
    if (isLocale) {
      return true; // example.com/en or example.com/es
    }
    
    // Check for index files
    if (firstSegment === 'index.html' || firstSegment === 'index.htm' || firstSegment === 'default.html') {
      return true;
    }
  }
  
  return false;
}

// Clear all intervals to prevent duplicates
function clearAllIntervals() {
  if (window.countdownInterval) {
    clearInterval(window.countdownInterval);
    window.countdownInterval = null;
  }
  if (window.cryptoInterval) {
    clearInterval(window.cryptoInterval);
    window.cryptoInterval = null;
  }
}

// Your original countdown function
function countdown() {
  const countdownElement = document.getElementById("countdown");
  const timerDisplay = document.getElementById("timer");

  if (countdownElement != null) {
    // Clear existing interval if any
    if (window.countdownInterval) {
      clearInterval(window.countdownInterval);
    }
    
    function getNextWednesdayAt15CEST() {
      const now = new Date();

      // Get current date in UTC and shift to CEST (UTC+2)
      const nowUtc = new Date(now.toISOString());
      let dayOfWeek = nowUtc.getUTCDay(); // Sunday is 0, Wednesday is 3

      // Calculate days to add to reach next Wednesday
      let daysUntilWednesday = (3 - dayOfWeek + 7) % 7;
      if (daysUntilWednesday === 0 && nowUtc.getUTCHours() >= 13) {
        daysUntilWednesday = 7; // If it's already past 15:00 CEST (13:00 UTC), go to next Wednesday
      }

      // Set the target date to next Wednesday at 13:00 UTC (15:00 CEST)
      const target = new Date(
        Date.UTC(
          nowUtc.getUTCFullYear(),
          nowUtc.getUTCMonth(),
          nowUtc.getUTCDate() + daysUntilWednesday,
          13,
          0,
          0 // 13:00 UTC = 15:00 CEST
        )
      );

      return target;
    }

    function formatTime(timeLeft) {
      const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

      return `
        <span>${days
          .toString()
          .padStart(2, "0")}<span class="text">DAYS</span></span>
        <span>${hours
          .toString()
          .padStart(2, "0")}<span class="text">HRS</span></span>
        <span>${minutes
          .toString()
          .padStart(2, "0")}<span class="text">MINS</span></span>
        <span>${seconds
          .toString()
          .padStart(2, "0")}<span class="text">SECS</span></span>`;
    }

    function startCountdown() {
      const target = getNextWednesdayAt15CEST();
      const now = new Date();
      const distance = target - now;

      if (distance <= 0) {
        clearInterval(window.countdownInterval);
        timerDisplay.innerHTML = "<div>Time's up!</div>";
      } else {
        timerDisplay.innerHTML = formatTime(distance);
      }
    }

    window.countdownInterval = setInterval(startCountdown, 1000);
    startCountdown(); // initial call
  }
}

// Your original fetchCrypto function
function fetchCrypto() {
  const marquee = document.getElementById("crypto-marquee");
  if (!marquee) return;
  
  // API URL for CoinGecko
  const dontYouDareToSteal = "CG-iKf337SUJLuxDieSj2KV3mUm";

  const apiUrl =
    "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false";

  // Clear existing interval
  if (window.cryptoInterval) {
    clearInterval(window.cryptoInterval);
  }

  async function fetchCryptoData() {
    try {
      const response = await fetch(apiUrl, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${dontYouDareToSteal}`,
        },
      });
      const data = await response.json();
      if (data && Array.isArray(data)) {
        displayCryptoData(data);
      }
    } catch (error) {
      console.error("Error fetching crypto data:", error);
    }
  }

  function displayCryptoData(cryptos) {
    const marquee = document.getElementById("crypto-marquee");
    if (!marquee) return;
    
    // Clear previous data (if any)
    marquee.innerHTML = "";

    cryptos.forEach((crypto) => {
      const card = document.createElement("div");
      card.classList.add("crypto-card");

      // Extract relevant data
      const { name, current_price, price_change_percentage_24h, image } = crypto;

      // Format price change percentage
      const changeClass =
        price_change_percentage_24h >= 0
          ? "change-positive"
          : "change-negative";
      const formattedChange = price_change_percentage_24h.toFixed(2);

      let formattedPrice = current_price;

      // Check if the price is smaller than a certain threshold
      if (current_price < 0.0001) {
        formattedPrice = current_price.toFixed(8);
      } else {
        formattedPrice = current_price.toFixed(2);
      }

      card.innerHTML = `
        <div class="icon-price-wrap">
          <img src="${image}" alt="${name}" width="20" height="20" style="vertical-align:middle; margin-right:5px;">
          <span class="price">$${formattedPrice}</span>
        </div>
        <span class="${changeClass}">${formattedChange}%</span>
      `;

      marquee.appendChild(card);
    });
  }

  // Fetch and display data
  fetchCryptoData();
  
  // Fetch every 60 seconds
  window.cryptoInterval = setInterval(fetchCryptoData, 60000);
}

// Track previous URL to detect navigation to root
let previousUrl = window.location.href;

// Main function to run scripts only on root pages (including locales)
function runScriptsOnRootPage() {
  const isRoot = isOnRootPage();
  const currentUrl = window.location.href;
  
  console.log("Checking page:", window.location.pathname, "Is root:", isRoot, "Previous URL:", previousUrl);
  
  if (isRoot) {
    console.log("On root page - running scripts");
    // Check if elements exist before running
    if (document.getElementById("countdown") || document.getElementById("crypto-marquee")) {
      clearAllIntervals(); // Clear any existing intervals first
      countdown();
      fetchCrypto();
    }
  } else {
    console.log("Not on root page - clearing scripts");
    // Clear intervals when leaving root page to save resources
    clearAllIntervals();
  }
  
  // Update previous URL for next check
  previousUrl = currentUrl;
}

// ===== IMPROVED EVENT LISTENERS =====

// 1. Initial page load
setTimeout(() => {
  runScriptsOnRootPage();
}, 2000);

// 2. When page becomes visible (user returns to tab)
document.addEventListener('visibilitychange', function() {
  if (!document.hidden) {
    console.log("Tab became visible, checking page");
    setTimeout(() => {
      runScriptsOnRootPage();
    }, 100);
  }
});

// 3. For traditional navigation (back/forward buttons)
window.addEventListener('popstate', function() {
  console.log("Popstate detected (back/forward button)");
  setTimeout(() => {
    runScriptsOnRootPage();
  }, 100);
});

// 4. For pageshow event (handles bfcache)
window.addEventListener('pageshow', function(event) {
  console.log("Pageshow event");
  setTimeout(() => {
    runScriptsOnRootPage();
  }, 100);
});

// 5. CRITICAL FIX: More aggressive URL change detection
// This will catch navigation from /en/info to /
let lastUrl = window.location.href;
const urlCheckInterval = setInterval(() => {
  const currentUrl = window.location.href;
  if (currentUrl !== lastUrl) {
    console.log("URL changed from", lastUrl, "to", currentUrl);
    lastUrl = currentUrl;
    // Wait for DOM to update - increased delay for slower SPAs
    setTimeout(() => {
      runScriptsOnRootPage();
    }, 500);
  }
}, 200); // Check more frequently (every 200ms instead of 500ms)

// 6. NEW: Listen for click events on links (for SPA navigation)
// This helps detect navigation before the URL actually changes
document.addEventListener('click', function(event) {
  // Find if a link was clicked
  let link = event.target.closest('a');
  if (link && link.href) {
    // Store the destination URL
    const destinationUrl = link.href;
    // Check if we're navigating to a root page
    setTimeout(() => {
      // Small delay to allow navigation to happen
      setTimeout(() => {
        if (window.location.href !== lastUrl) {
          lastUrl = window.location.href;
          runScriptsOnRootPage();
        }
      }, 300);
    }, 50);
  }
});

// 7. NEW: Use Navigation API if available (modern browsers)
if (window.navigation) {
  window.navigation.addEventListener('navigate', (event) => {
    console.log("Navigation API detected navigation to:", event.destination.url);
    setTimeout(() => {
      runScriptsOnRootPage();
    }, 300);
  });
}

// Clean up interval when page unloads
window.addEventListener('beforeunload', function() {
  if (urlCheckInterval) {
    clearInterval(urlCheckInterval);
  }
  clearAllIntervals();
});

// 8. EXTRA: Run scripts when DOM is fully loaded (in case initial load was too fast)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
      runScriptsOnRootPage();
    }, 1000);
  });
} else {
  // DOM already loaded
  setTimeout(() => {
    runScriptsOnRootPage();
  }, 1000);
}