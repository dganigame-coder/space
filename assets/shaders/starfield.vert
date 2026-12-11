#version 450 core
layout(location = 0) in vec3 aPos;
layout(location = 1) in float aScale;
layout(location = 2) in vec3 aColor;
layout(location = 3) in float aSeed;

layout(std140, binding = 0) uniform Camera {
    mat4 uView;
    mat4 uProj;
    vec3 uCamPos;
    float uTime;
};

out VS_OUT {
    vec3 worldPos;
    float pointSize;
    vec3 baseColor;
    float seed;
} vsOut;

void main() {
    vec4 viewPos = uView * vec4(aPos, 1.0);
    gl_Position = uProj * viewPos;
    float distance = length(viewPos.xyz);
    float sizeScreen = clamp((aScale / distance) * 500.0, 1.0, 12.0);
    float flicker = 0.5 + 0.5 * sin(uTime * (0.8 + 1.2 * aSeed));
    gl_PointSize = sizeScreen * mix(0.9, 1.1, flicker);
    vsOut.worldPos = aPos;
    vsOut.pointSize = gl_PointSize;
    vsOut.baseColor = aColor;
    vsOut.seed = aSeed;
}
