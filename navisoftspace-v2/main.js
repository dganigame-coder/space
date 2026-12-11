/**
 * Navisoft Space - Main Entry
 * Refactored for efficient DOM-aware resizing
 */

const canvas = document.querySelector('canvas');

// Initialize ResizeObserver to handle canvas responsiveness
const resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
        const { width, height } = entry.contentRect;
        
        // Update canvas internal resolution to match display size
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            
            // Trigger internal update logic if defined
            if (typeof updateResolution === 'function') {
                updateResolution(width, height);
            }
        }
    }
});

// Start observing the canvas element
if (canvas) {
    resizeObserver.observe(canvas);
}

// Existing application logic follows...
// ...
