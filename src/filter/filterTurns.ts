export interface FilterCriteria {
  query: string;
  bookmarkedOnly: boolean;
}

export interface FilterInput {
  id: string;
  /** Combined searchable text for this turn (prompt + answer + bookmark label). */
  text: string;
  bookmarked: boolean;
}

export function matchingIds(inputs: FilterInput[], criteria: FilterCriteria): Set<string> {
  const query = criteria.query.trim().toLowerCase();
  const result = new Set<string>();
  for (const input of inputs) {
    if (criteria.bookmarkedOnly && !input.bookmarked) continue;
    if (query.length > 0 && !input.text.toLowerCase().includes(query)) continue;
    result.add(input.id);
  }
  return result;
}
