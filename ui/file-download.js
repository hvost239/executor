export class FileDownloader {
    constructor() {
        this.downloadURL = null;
        // Keep the URL alive until the browser has consumed the download, then release it.
        window.addEventListener('pagehide', () => this.release());
    }

    release() {
        if (this.downloadURL) URL.revokeObjectURL(this.downloadURL);
        this.downloadURL = null;
    }

    download(file, filename) {
        this.release();
        this.downloadURL = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = this.downloadURL;
        link.download = filename;
        document.body.appendChild(link);
        try {
            link.click();
        } finally {
            link.remove();
        }
    }
}
