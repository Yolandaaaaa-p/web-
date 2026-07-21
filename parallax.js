(function () {
    "use strict";

    const PARTICLE_COLORS = [
        "#FFB07C",
        "#FFD068",
        "#F5A691",
        "#F6C28B",
        "#EFA36F",
        "#FFC8A2"
    ];

    function createParticles() {
        const particleLayer = document.getElementById("particle-layer");
        if (!particleLayer || particleLayer.childElementCount > 0) return;

        const particleCount = 15 + Math.floor(Math.random() * 6);
        const fragment = document.createDocumentFragment();

        for (let index = 0; index < particleCount; index += 1) {
            const particle = document.createElement("span");
            const size = 10 + Math.random() * 18;
            const duration = 5 + Math.random() * 7;

            particle.className = "particle";
            particle.style.left = Math.random() * 100 + "%";
            particle.style.width = size + "px";
            particle.style.height = size * (0.65 + Math.random() * 0.35) + "px";
            particle.style.backgroundColor = PARTICLE_COLORS[
                Math.floor(Math.random() * PARTICLE_COLORS.length)
            ];
            particle.style.opacity = String(0.28 + Math.random() * 0.5);
            particle.style.animationDuration = duration + "s";
            particle.style.animationDelay = -Math.random() * duration + "s";
            fragment.appendChild(particle);
        }

        particleLayer.appendChild(fragment);
    }

    window.createParticles = createParticles;
    document.addEventListener("DOMContentLoaded", createParticles);
})();
