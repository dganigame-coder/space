```javascript
class StarfieldRenderer {
    constructor(gl) {
        this.gl = gl;
        this.program = null;
        this.vbo = null;
        this.numStars = 10000;
    }

    async init() {
        const vert = await fetch('../assets/shaders/starfield.vert').then(r => r.text());
        const frag = await fetch('../assets/shaders/starfield.frag').then(r => r.text());
        this.program = this.createProgram(vert, frag);
        this.initBuffers();
    }

    createProgram(vsSource, fsSource) {
        const gl = this.gl;
        const vs = this.loadShader(gl.VERTEX_SHADER, vsSource);
        const fs = this.loadShader(gl.FRAGMENT_SHADER, fsSource);
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        return prog;
    }

    initBuffers() {
        const data = new Float32Array(this.numStars * 4);
        for(let i=0; i<this.numStars*4; i++) data[i] = (Math.random() - 0.5) * 2000;
        this.vbo = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.vbo);
        this.gl.bufferData(this.gl.ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
    }

    draw(cameraMatrix) {
        const gl = this.gl;
        gl.useProgram(this.program);
        const uMatrix = gl.getUniformLocation(this.program, 'uMatrix');
        gl.uniformMatrix4fv(uMatrix, false, cameraMatrix);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
        const aPos = gl.getAttribLocation(this.program, 'aPosition');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 16, 0);
        gl.drawArrays(gl.POINTS, 0, this.numStars);
    }

    loadShader(type, source) {
        const s = this.gl.createShader(type);
        this.gl.shaderSource(s, source);
        this.gl.compileShader(s);
        return s;
    }
}
```
