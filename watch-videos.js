const fs = require('fs');
const path = require('path');

const videosDir = path.join(__dirname, 'Galeria', 'videos');
const htmlFile = path.join(__dirname, 'code.html');

let debounceTimeout = null;

function updatePlaylist() {
    try {
        const files = fs.readdirSync(videosDir);
        const videos = files.filter(f => f.toLowerCase().endsWith('.mp4') || f.toLowerCase().endsWith('.webm'));
        
        let htmlContent = fs.readFileSync(htmlFile, 'utf8');
        
        const startMarker = '<!-- DYNAMIC_PLAYLIST_START -->';
        const endMarker = '<!-- DYNAMIC_PLAYLIST_END -->';
        
        const startIndex = htmlContent.indexOf(startMarker);
        const endIndex = htmlContent.indexOf(endMarker);
        
        if (startIndex !== -1 && endIndex !== -1) {
            let buttonsHtml = '\n';
            videos.forEach((video, index) => {
                const videoPath = `./Galeria/videos/${video}`;
                const title = video.replace('.mp4', '').replace('.webm', '').substring(0, 15);
                buttonsHtml += `            <button onclick="changeVideo('${videoPath}')" class="flex-shrink-0 w-32 h-20 bg-surface-variant rounded border-2 border-primary/50 hover:border-primary overflow-hidden relative group transition-all">\n`;
                buttonsHtml += `                <div class="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-primary/20 transition-all">\n`;
                buttonsHtml += `                    <span class="material-symbols-outlined text-white drop-shadow-md">play_arrow</span>\n`;
                buttonsHtml += `                </div>\n`;
                buttonsHtml += `                <span class="absolute bottom-1.5 left-1.5 text-[10px] text-white font-bold bg-black/80 px-1.5 py-0.5 rounded tracking-widest uppercase font-headline" title="${video}">${title}</span>\n`;
                buttonsHtml += `            </button>\n`;
            });
            
            const newHtmlContent = htmlContent.substring(0, startIndex + startMarker.length) + buttonsHtml + '            ' + htmlContent.substring(endIndex);
            
            fs.writeFileSync(htmlFile, newHtmlContent, 'utf8');
            console.log(`[${new Date().toLocaleTimeString()}] Playlist updated with ${videos.length} videos.`);
        } else {
            console.error('Could not find DYNAMIC_PLAYLIST markers in code.html');
        }
    } catch (error) {
        console.error('Error updating playlist:', error);
    }
}

// Initial run
updatePlaylist();

// Watch for changes
console.log(`Watching for changes in ${videosDir}...`);
fs.watch(videosDir, (eventType, filename) => {
    if (debounceTimeout) clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
        updatePlaylist();
    }, 500); // 500ms debounce
});
