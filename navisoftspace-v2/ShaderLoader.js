export class ShaderLoader {
    static async load(vertPath, fragPath) {
        const [vertexShader, fragmentShader] = await Promise.all([
            fetch(vertPath).then(res => res.text()),
            fetch(fragPath).then(res => res.text())
        ]);
        return { vertexShader, fragmentShader };
    }
}
