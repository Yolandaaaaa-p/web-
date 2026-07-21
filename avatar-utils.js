(function () {
    "use strict";

    const avatarColors = [
        "#FFB07C",
        "#FFD068",
        "#F5A691",
        "#90D7C4",
        "#A0C4FF",
        "#CDB4DB"
    ];

    function escapeXml(value) {
        return value
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&apos;");
    }

    function generateAvatar(name) {
        const normalizedName = String(name || "").trim();
        const firstCharacter = escapeXml(Array.from(normalizedName)[0] || "邻");
        const backgroundColor = avatarColors[
            Math.floor(Math.random() * avatarColors.length)
        ];
        const svg = [
            '<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" viewBox="0 0 150 150">',
            '<rect width="150" height="150" rx="75" fill="', backgroundColor, '"/>',
            '<text x="75" y="78" dominant-baseline="middle" text-anchor="middle" ',
            'font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="68" ',
            'font-weight="700" fill="#FFFFFF">', firstCharacter, '</text>',
            '</svg>'
        ].join("");

        return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
    }

    window.avatarColors = avatarColors;
    window.generateAvatar = generateAvatar;
})();
