import type {
  MatchedSynonymCluster,
  SearchExpansionResult,
  SynonymGroup,
} from "./types";

const IAST_MAP: Record<string, string> = {
  ā: "a",
  ī: "i",
  ū: "u",
  ṛ: "r",
  ṝ: "r",
  ḷ: "l",
  ḹ: "l",
  ṅ: "n",
  ñ: "n",
  ṭ: "t",
  ḍ: "d",
  ṇ: "n",
  ś: "s",
  ṣ: "s",
  ṁ: "m",
  ḥ: "h",
  Ā: "a",
  Ī: "i",
  Ū: "u",
  Ṛ: "r",
  Ṝ: "r",
  Ḷ: "l",
  Ḹ: "l",
  Ṅ: "n",
  Ñ: "n",
  Ṭ: "t",
  Ḍ: "d",
  Ṇ: "n",
  Ś: "s",
  Ṣ: "s",
  Ṁ: "m",
  Ḥ: "h",
};

/**
 * Normalizes IAST diacritics and common Sanskrit-English spelling variants
 * so "brahmacharya" matches "brahmacarya" / "brahmacārī", and "Kṛṣṇa" matches "krsna" / "krishna".
 */
export function normalizeForSearch(input: string): string {
  const replaced = input.replace(
    /[āīūṛṝḷḹṅñṭḍṇśṣṁḥĀĪŪṚṜḶḸṄÑṬḌṆŚṢṀḤ]/g,
    (ch) => IAST_MAP[ch] ?? ch
  );

  return replaced
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Built-in Prabhupāda / Gauḍīya Vaiṣṇava synonym lexicon.
 * Merged at runtime with any custom `synonym_groups` stored in Supabase.
 */
export const DEFAULT_SYNONYM_GROUPS: SynonymGroup[] = [
  {
    canonical_term: "brahmacharya",
    description:
      "Student life of spiritual discipline, celibacy, and sense control.",
    synonyms: [
      "brahmacharya",
      "brahmacarya",
      "brahmacari",
      "brahmachari",
      "celibacy",
      "celibate",
      "sense control",
      "self-control",
      "self control",
      "controlling the senses",
      "restraining the senses",
      "continence",
      "abstinence",
      "student life",
      "sex life",
      "illicit sex",
    ],
  },
  {
    canonical_term: "bhakti",
    description: "Pure devotional service rendered unto the Supreme Lord.",
    synonyms: [
      "bhakti",
      "bhakti-yoga",
      "bhakti yoga",
      "devotional service",
      "devotion",
      "loving service",
      "pure devotion",
      "unalloyed devotion",
      "devotee",
      "bhakta",
    ],
  },
  {
    canonical_term: "krishna",
    description:
      "The Supreme Personality of Godhead and His principal names and forms.",
    synonyms: [
      "krishna",
      "krsna",
      "god",
      "supreme personality of godhead",
      "supreme lord",
      "govinda",
      "bhagavan",
      "vasudeva",
      "syamasundara",
      "hari",
      "madhava",
      "mukunda",
      "acyuta",
      "radha-krishna",
    ],
  },
  {
    canonical_term: "maya",
    description: "The illusory external energy causing forgetfulness of Kṛṣṇa.",
    synonyms: [
      "maya",
      "illusion",
      "material energy",
      "illusory energy",
      "external energy",
      "delusion",
      "forgetfulness",
      "material bondage",
      "bewilderment",
    ],
  },
  {
    canonical_term: "atma",
    description: "The eternal spirit soul, distinct from the material body.",
    synonyms: [
      "atma",
      "atman",
      "soul",
      "spirit soul",
      "jiva",
      "living entity",
      "eternal soul",
      "self-realization",
      "self realization",
      "consciousness",
    ],
  },
  {
    canonical_term: "karma",
    description: "Fruitive material activity and its binding reactions.",
    synonyms: [
      "karma",
      "fruitive activity",
      "fruitive activities",
      "fruitive work",
      "action and reaction",
      "material work",
      "pious and impious",
      "karmic",
    ],
  },
  {
    canonical_term: "jnana",
    description: "Transcendental wisdom versus empiric philosophical speculation.",
    synonyms: [
      "jnana",
      "gyana",
      "knowledge",
      "transcendental knowledge",
      "spiritual knowledge",
      "wisdom",
      "philosophical speculation",
      "mental speculation",
    ],
  },
  {
    canonical_term: "tapasya",
    description: "Voluntary austerity and self-discipline for spiritual purification.",
    synonyms: [
      "tapasya",
      "tapas",
      "austerity",
      "austerities",
      "penance",
      "voluntary restraint",
      "self-discipline",
      "self discipline",
      "purification",
    ],
  },
  {
    canonical_term: "sannyasa",
    description: "The renounced order of life and detachment from sense gratification.",
    synonyms: [
      "sannyasa",
      "sannyasi",
      "renunciation",
      "renounced order",
      "detachment",
      "renounced",
    ],
  },
  {
    canonical_term: "guru",
    description: "The bona fide spiritual master in disciplic succession.",
    synonyms: [
      "guru",
      "spiritual master",
      "acarya",
      "acharya",
      "preceptor",
      "bona fide spiritual master",
      "gurudeva",
      "instructor",
    ],
  },
  {
    canonical_term: "kirtana",
    description: "Congregational chanting and glorification of the holy names.",
    synonyms: [
      "kirtana",
      "kirtan",
      "sankirtana",
      "sankirtan",
      "chanting",
      "japa",
      "holy name",
      "holy names",
      "hare krishna",
      "hare krsna",
      "harinama",
      "glorification",
    ],
  },
  {
    canonical_term: "prasada",
    description: "Food sanctified by offering to the Lord; the Lord's mercy.",
    synonyms: [
      "prasada",
      "prasadam",
      "prasad",
      "sanctified food",
      "offered food",
      "spiritual food",
      "mercy",
      "remnants",
    ],
  },
  {
    canonical_term: "dharma",
    description: "Eternal constitutional duty of the living entity.",
    synonyms: [
      "dharma",
      "sanatana-dharma",
      "sanatana dharma",
      "religion",
      "eternal duty",
      "occupational duty",
      "constitutional position",
      "religious principles",
    ],
  },
  {
    canonical_term: "parampara",
    description: "Unbroken disciplic succession preserving Vedic truth intact.",
    synonyms: [
      "parampara",
      "disciplic succession",
      "unbroken chain",
      "sampradaya",
      "guru-parampara",
      "authorized",
    ],
  },
  {
    canonical_term: "sadhana",
    description: "Regulated spiritual practice and the four regulative principles.",
    synonyms: [
      "sadhana",
      "regulative principles",
      "regulated life",
      "spiritual practice",
      "morning program",
      "discipline",
      "sadhaka",
    ],
  },
  {
    canonical_term: "vaikuntha",
    description: "The anxiety-free spiritual world, kingdom of God.",
    synonyms: [
      "vaikuntha",
      "spiritual world",
      "spiritual sky",
      "kingdom of god",
      "goloka",
      "vrindavan",
      "vrndavana",
      "eternal abode",
    ],
  },
  {
    canonical_term: "ahimsa",
    description: "Nonviolence, compassion, and vegetarianism.",
    synonyms: [
      "ahimsa",
      "nonviolence",
      "non-violence",
      "harmlessness",
      "compassion",
      "vegetarian",
      "animal slaughter",
    ],
  },
  {
    canonical_term: "varnasrama",
    description: "Vedic social-spiritual division of four orders and four castes by quality.",
    synonyms: [
      "varnasrama",
      "varnashrama",
      "brahmana",
      "ksatriya",
      "vaisya",
      "sudra",
      "grhastha",
      "grihastha",
      "vanaprastha",
      "social order",
    ],
  },
];

export function mergeSynonymGroups(
  dbGroups: SynonymGroup[] = []
): SynonymGroup[] {
  const byCanonical = new Map<string, SynonymGroup>();

  for (const group of DEFAULT_SYNONYM_GROUPS) {
    byCanonical.set(normalizeForSearch(group.canonical_term), {
      ...group,
      synonyms: [...group.synonyms],
    });
  }

  for (const dbGroup of dbGroups) {
    const key = normalizeForSearch(dbGroup.canonical_term);
    const existing = byCanonical.get(key);
    if (existing) {
      const merged = new Set([
        ...existing.synonyms,
        ...dbGroup.synonyms,
        dbGroup.canonical_term,
      ]);
      byCanonical.set(key, {
        ...existing,
        id: dbGroup.id,
        description: dbGroup.description ?? existing.description,
        synonyms: Array.from(merged),
      });
    } else {
      byCanonical.set(key, {
        ...dbGroup,
        synonyms: Array.from(
          new Set([dbGroup.canonical_term, ...dbGroup.synonyms])
        ),
      });
    }
  }

  return Array.from(byCanonical.values());
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsWholePhrase(haystack: string, phrase: string): boolean {
  if (!phrase) return false;
  const pattern = new RegExp(
    `(?:^|[^a-z0-9])${escapeRegExp(phrase)}(?:$|[^a-z0-9])`
  );
  return pattern.test(haystack);
}

/**
 * Expands a search query using matching synonym clusters.
 * Example: "brahmacharya" -> ["brahmacharya", "brahmacarya", "celibacy", "sense control", ...]
 */
export function expandSearchQuery(
  rawQuery: string,
  groups: SynonymGroup[] = DEFAULT_SYNONYM_GROUPS
): SearchExpansionResult {
  const trimmed = rawQuery.trim();
  const normalizedQuery = normalizeForSearch(trimmed);

  if (!normalizedQuery) {
    return {
      rawQuery,
      normalizedQuery: "",
      expandedTerms: [],
      clusters: [],
    };
  }

  const expandedSet = new Set<string>([normalizedQuery]);
  const clusters: MatchedSynonymCluster[] = [];

  // Tokenize query into individual meaningful tokens
  const queryTokens = normalizedQuery
    .split(/\s+/)
    .filter((token) => token.length >= 2);

  for (const group of groups) {
    const normalizedSynonyms = group.synonyms.map((s) => ({
      raw: s,
      norm: normalizeForSearch(s),
    }));
    const canonicalNorm = normalizeForSearch(group.canonical_term);

    let matchedInput: string | null = null;

    if (
      canonicalNorm === normalizedQuery ||
      normalizedSynonyms.some((s) => s.norm === normalizedQuery)
    ) {
      matchedInput = trimmed;
    } else {
      for (const token of queryTokens) {
        if (token.length < 3) continue;
        const hit = normalizedSynonyms.find(
          (s) =>
            s.norm === token ||
            (token.length >= 5 && s.norm.startsWith(token)) ||
            (s.norm.length >= 5 && token.startsWith(s.norm))
        );
        if (hit) {
          matchedInput = token;
          break;
        }
      }
      if (!matchedInput && normalizedQuery.length >= 4) {
        const phraseHit = normalizedSynonyms.find(
          (s) =>
            containsWholePhrase(normalizedQuery, s.norm) ||
            (containsWholePhrase(s.norm, normalizedQuery) &&
              normalizedQuery.length >= 5)
        );
        if (phraseHit) {
          matchedInput = phraseHit.raw;
        }
      }
    }

    if (matchedInput) {
      const clusterTerms: string[] = [];
      for (const syn of group.synonyms) {
        const normSyn = normalizeForSearch(syn);
        expandedSet.add(normSyn);
        clusterTerms.push(syn);
      }
      expandedSet.add(canonicalNorm);

      clusters.push({
        canonicalTerm: group.canonical_term,
        description: group.description,
        matchedInput,
        expandedTerms: Array.from(new Set(clusterTerms)),
      });
    }
  }

  return {
    rawQuery,
    normalizedQuery,
    expandedTerms: Array.from(expandedSet),
    clusters,
  };
}
