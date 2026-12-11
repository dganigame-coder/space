export class ShaderPipeline {
    constructor(composer) { this.composer = composer; this.passes = []; }
    addPass(pass) { this.passes.push(pass); this.composer.addPass(pass); }
    update(dt) { this.passes.forEach(p => {
        if (p.uniforms && p.uniforms.time) p.uniforms.time.value += dt;
    }); }
}
