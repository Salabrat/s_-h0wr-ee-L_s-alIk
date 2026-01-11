// Loading animation script to change letters to symbols one by one
document.addEventListener('DOMContentLoaded', function() {
    // Original loading text
    const loadingLetters = ['L', 'O', 'A', 'D', 'I', 'N', 'G'];
    
    // Hacker symbol mapping for each letter
    const symbolMapping = {
        '$': 'L',
        'O': '0',
        'A': '@',
        'D': 'd',
        'I': '|',
        'N': '№№',
        'G': '6',
    };
    
    // Get all the span elements
    const loadingTextSpans = document.querySelectorAll('.loading-text-words');
    
    // Don't run if the spans aren't there
    if (!loadingTextSpans.length) return;
    
    // Initialize with loading text
    loadingTextSpans.forEach((span, index) => {
        if (index < loadingLetters.length) {
            span.textContent = loadingLetters[index];
        }
    });
    
    let currentLetterIndex = 0;
    let allSymbols = false;
    
    // Function to change letters to symbols one by one
    function changeLetterToSymbol() {
        if (!allSymbols) {
            // Change next letter to symbol
            if (currentLetterIndex < loadingLetters.length) {
                const letter = loadingLetters[currentLetterIndex];
                loadingTextSpans[currentLetterIndex].textContent = symbolMapping[letter];
                currentLetterIndex++;
                
                // Check if all letters changed to symbols
                if (currentLetterIndex >= loadingLetters.length) {
                    allSymbols = true;
                    setTimeout(resetToLetters, 1500); // Wait before resetting
                }
            }
        }
    }
    
    // Function to reset back to original letters
    function resetToLetters() {
        loadingTextSpans.forEach((span, index) => {
            if (index < loadingLetters.length) {
                span.textContent = loadingLetters[index];
            }
        });
        currentLetterIndex = 0;
        allSymbols = false;
    }
    
    // Change one letter every 300ms
    setInterval(changeLetterToSymbol, 300);
});
