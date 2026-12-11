export const TextureService = {
    load: (url) => {
        console.log(`[TextureService] Loading: ${url}`);
        return new Promise((resolve) => setTimeout(resolve, 100));
    }
};
