type Params = { [key: string]: string | Params };

/** Builds the nested hash Rack makes from names like matter[client_name]. */
export function nestParams(data: FormData): Params {
  const out: Params = {};
  for (const [name, value] of data) {
    const keys = name.replace(/\]/g, '').split('[');
    let node = out;
    keys.forEach((key, i) => {
      if (i === keys.length - 1) {
        node[key] = typeof value === 'string' ? value : value.name;
      } else {
        const next = node[key];
        node = typeof next === 'object' ? next : (node[key] = {});
      }
    });
  }
  return out;
}

/** Formats params the way Ruby 3.4 inspects a Hash, filtering the CSRF token like Rails logs do. */
export function toRailsParams(data: FormData): string {
  const render = (value: string | Params, depth: number): string => {
    if (typeof value === 'string') return JSON.stringify(value);
    const pad = '  '.repeat(depth + 1);
    const entries = Object.entries(value).map(
      ([k, v]) =>
        `${pad}${JSON.stringify(k)} => ${k === 'authenticity_token' ? '"[FILTERED]"' : render(v, depth + 1)}`,
    );
    return `{\n${entries.join(',\n')}\n${'  '.repeat(depth)}}`;
  };
  return render(nestParams(data), 0);
}
