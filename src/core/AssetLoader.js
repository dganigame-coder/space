export class AssetLoader {
    constructor() { this.cache = new Map(); }
    async load(url, type = 'texture') {
        if (this.cache.has(url)) return this.cache.get(url);
        const asset = await fetch(url).then(res => res.blob());
        this.cache.set(url, asset);
        return asset;
    }
}
