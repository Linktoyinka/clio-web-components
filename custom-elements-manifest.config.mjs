/**
 * custom-elements.json describes every tag, attribute, property, event, slot
 * and CSS part. IDEs (VS Code, RubyMine) and the docs tables read it.
 */

/** Keep Lit `state: true` properties and helper noise out of the public API. */
function dropInternalState() {
  return {
    name: 'drop-internal-state',
    packageLinkPhase({ customElementsManifest }) {
      for (const mod of customElementsManifest.modules) {
        for (const decl of mod.declarations ?? []) {
          const hidden = new Set(
            (decl.members ?? [])
              .filter((m) => m.privacy === 'private' || m.privacy === 'protected')
              .map((m) => m.name),
          );
          if (decl.attributes) {
            decl.attributes = decl.attributes.filter((a) => !hidden.has(a.fieldName ?? a.name));
          }
          if (decl.events) {
            // `new CustomEvent(type, ...)` inside a helper is picked up as an event
            // literally named "type"; the real names are documented with @fires.
            decl.events = decl.events.filter(
              (e) => e.description || e.name.includes('-') || ['input', 'change'].includes(e.name),
            );
          }
          if (decl.members) {
            decl.members = decl.members.filter((m) => !hidden.has(m.name) && !m.name.endsWith('_'));
          }
        }
      }
    },
  };
}

export default {
  globs: ['src/components/**/*.ts', 'src/core/field-element.ts'],
  exclude: ['**/*.test.ts', '**/index.ts'],
  outdir: '.',
  litelement: true,
  plugins: [dropInternalState()],
};
