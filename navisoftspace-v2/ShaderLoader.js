export class ShaderLoader {
    static async load(vertPath, fragPath) {
        const fetchShader = async (path) => {
            const res = await fetch(path);
            if (!res.ok) throw new Error(`Failed to load shader at ${path}: ${res.statusText}`);
            return res.text();
        };

        const [vertexShader, fragmentShader] = await Promise.all([
            fetchShader(vertPath),
            fetchShader(fragPath)
        ]);
        return { vertexShader, fragmentShader };
    }
}
