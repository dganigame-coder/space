#version 450 core
precision highp float;

in VS_OUT {
    vec3 worldPos;
    float pointSize;
    vec3 baseColor;
    float seed;
} fsIn;

layout(std140, binding = 0) uniform Camera {
    mat4 uView;
    mat4 uProj;
    vec3 uCamPos;
    float uTime;
};

out vec4 FragColor;

void main() {
    vec2 uv = (gl_PointCoord - vec2(0.5)) * 2.0;
    float shape = exp(-dot(uv, uv) * 4.0);
    if (shape < 0.001) discard;
    
    float hueShift = 0.02 * sin(uTime * (0.3 + 0.7 * fsIn.seed));
    vec3 tint = mix(vec3(1.0, 0.9, 0.8), vec3(0.8, 0.9, 1.0), hueShift + 0.5);
    float intensityFlicker = 0.7 + 0.3 * sin(uTime * (2.1 + 3.3 * fsIn.seed));
    
    float distance = length(uCamPos - fsIn.worldPos);
    float fade = smoothstep(1500.0, 2500.0, distance);
    
    FragColor = vec4(fsIn.baseColor * tint * intensityFlicker * (1.0 - fade), shape * 0.9);
}
