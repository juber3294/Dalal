const productDictionary = {
    ONION: { displayName: "Onion", canonicalName: "Dungri", terms: ["dungri", "dungali", "dungli", "ડુંગળી", "ડુંગરી", "onion"] },
    POTATO: { displayName: "Potato", canonicalName: "Bateta", terms: ["bateta", "bataka", "બટેટા", "બટાકા", "potato"] },
    CHILLI: { displayName: "Chilli", canonicalName: "Marcha", terms: ["marcha", "marchu", "mirchi", "મરચા", "મરચું", "chilli", "chili"] },
    TOMATO: { displayName: "Tomato", canonicalName: "Tameta", terms: ["tameta", "tamatar", "ટમેટા", "ટમેટું", "tomato"] },
    CABBAGE: { displayName: "Cabbage", canonicalName: "Kobi", terms: ["kobi", "kobij", "કોબી", "કોબીજ", "cabbage"] },
    CAULIFLOWER: { displayName: "Cauliflower", canonicalName: "Flower", terms: ["flower", "phulkophi", "phool", "ફૂલ", "cauliflower"] },
    GARLIC: { displayName: "Garlic", canonicalName: "Lasan", terms: ["lasan", "lassun", "lasun", "લસણ", "garlic"] },
    GINGER: { displayName: "Ginger", canonicalName: "Adhu", terms: ["adhu", "adrak", "આદુ", "ginger"] }
};
const unitDictionary = {
    // kothla/jabla/dhado are Saurashtra-regional synonyms for a filled sack/bag.
    BAG: ["katta", "kattu", "કટ્ટા", "કટ્ટું", "bag", "bags", "bori", "બોરી", "kothla", "kothala", "કોથળા", "jabla", "જબલા", "dhado", "dhadha", "ધડો"],
    KG: ["kilo", "kilogram", "kg", "કિલો", "કિગ્રા"],
    CRATE: ["crate", "crates", "peti", "પેટી"],
    MANN: ["mann", "man", "mana", "મણ"]
};
const qualityDictionary = {
    GRADE_A: ["moto", "motku", "ઊંચો", "pehli", "first"],
    GRADE_B: ["vachlo", "vadlo", "vachalo", "medium", "second"],
    GRADE_C: ["jhadu", "zaru", "jharu", "ઝાડું", "chotha", "nanu", "nanku"]
};
export const gujaratiParser = {
    normalize(input) {
        return input.trim().replace(/\s+/g, " ");
    },
    tokens(input) {
        return this.normalize(input).toLowerCase().split(/\s+/).filter(Boolean);
    },
    findProduct(input) {
        const normalized = this.normalize(input).toLowerCase();
        for (const [key, entry] of Object.entries(productDictionary)) {
            const exact = entry.terms.find((term) => normalized.includes(term));
            if (exact)
                return { key, displayName: entry.displayName, canonicalName: entry.canonicalName, confidence: 0.96 };
            const fuzzy = entry.terms.find((term) => normalized.split(/\s+/).some((token) => distance(token, term) <= 1));
            if (fuzzy)
                return { key, displayName: entry.displayName, canonicalName: entry.canonicalName, confidence: 0.82 };
        }
        return undefined;
    },
    findUnit(tokens) {
        for (const [unit, terms] of Object.entries(unitDictionary)) {
            if (tokens.some((token) => terms.includes(token) || terms.some((term) => distance(token, term) <= 1)))
                return unit;
        }
        return undefined;
    },
    findQuantity(tokens) {
        const token = tokens.find((part) => /^\d+(\.\d+)?$/.test(part));
        return token ? Number(token) : undefined;
    },
    findQuality(tokens) {
        for (const [grade, terms] of Object.entries(qualityDictionary)) {
            if (tokens.some((token) => terms.includes(token) || terms.some((term) => distance(token, term) <= 1))) {
                return { grade, confidence: 0.85 };
            }
        }
        return undefined;
    }
};
function distance(a, b) {
    if (Math.abs(a.length - b.length) > 2)
        return 3;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_2, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= a.length; i += 1) {
        for (let j = 1; j <= b.length; j += 1) {
            dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
    }
    return dp[a.length][b.length];
}
